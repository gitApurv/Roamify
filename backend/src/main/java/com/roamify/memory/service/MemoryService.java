package com.roamify.memory.service;

import com.roamify.media.dto.ExifData;
import com.roamify.media.dto.StorageUploadResult;
import com.roamify.media.service.ExifExtractionService;
import com.roamify.media.service.StorageService;
import com.roamify.memory.dto.CreateMemoryRequest;
import com.roamify.memory.dto.MemoryResponse;
import com.roamify.memory.dto.UpdateMemoryRequest;
import com.roamify.memory.entity.Memory;
import com.roamify.memory.entity.MemoryPhoto;
import com.roamify.memory.repository.MemoryPhotoRepository;
import com.roamify.memory.repository.MemoryRepository;
import com.roamify.trip.repository.TripRepository;
import java.io.InputStream;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class MemoryService {

    private static final Logger log = LoggerFactory.getLogger(MemoryService.class);

    private final MemoryRepository memoryRepository;
    private final MemoryPhotoRepository photoRepository;
    private final TripRepository tripRepository;
    private final StorageService storageService;
    private final ExifExtractionService exifService;

    public MemoryService(
            MemoryRepository memoryRepository,
            MemoryPhotoRepository photoRepository,
            TripRepository tripRepository,
            StorageService storageService,
            ExifExtractionService exifService) {
        this.memoryRepository = memoryRepository;
        this.photoRepository = photoRepository;
        this.tripRepository = tripRepository;
        this.storageService = storageService;
        this.exifService = exifService;
    }

    @Transactional
    public MemoryResponse createMemory(UUID userId, CreateMemoryRequest request, MultipartFile photo) {
        UUID tripId = request.tripId();
        if (tripId != null) {
            boolean tripExists = tripRepository.existsByIdAndUserId(tripId, userId);
            if (!tripExists) {
                throw new IllegalArgumentException("Trip not found or does not belong to user");
            }
        }

        Double lat = request.latitude();
        Double lng = request.longitude();
        Instant visitedAt = request.visitedAt();

        if (photo != null && !photo.isEmpty() && (lat == null || lng == null || visitedAt == null)) {
            try (InputStream is = photo.getInputStream()) {
                Optional<ExifData> exifOpt = exifService.extract(is);
                if (exifOpt.isPresent()) {
                    ExifData exif = exifOpt.get();
                    if (lat == null && exif.latitude() != null) {
                        lat = exif.latitude();
                    }
                    if (lng == null && exif.longitude() != null) {
                        lng = exif.longitude();
                    }
                    if (visitedAt == null && exif.capturedAt() != null) {
                        visitedAt = exif.capturedAt();
                    }
                }
            } catch (Exception e) {
                log.warn("Failed to extract EXIF metadata from uploaded photo: {}", e.getMessage());
            }
        }

        if (lat == null || lng == null) {
            throw new IllegalArgumentException(
                    "Coordinates are required. Either provide latitude/longitude or upload a photo with GPS EXIF metadata.");
        }

        if (lat < -90.0 || lat > 90.0) {
            throw new IllegalArgumentException("Latitude must be between -90 and 90");
        }
        if (lng < -180.0 || lng > 180.0) {
            throw new IllegalArgumentException("Longitude must be between -180 and 180");
        }

        if (visitedAt == null) {
            visitedAt = Instant.now();
        }

        int sequenceOrder = 0;
        if (request.sequenceOrder() != null) {
            sequenceOrder = request.sequenceOrder();
        } else if (tripId != null) {
            List<Memory> existingTripMemories =
                    memoryRepository.findAllByUserIdAndTripIdOrderBySequenceOrderAscVisitedAtAsc(userId, tripId);
            sequenceOrder = existingTripMemories.size();
        }

        Memory memory = new Memory(
                null,
                userId,
                tripId,
                request.title().trim(),
                request.story() != null ? request.story().trim() : null,
                visitedAt,
                lat,
                lng,
                request.locationName() != null ? request.locationName().trim() : null,
                request.country() != null ? request.country().trim() : null,
                request.transportMode() != null ? request.transportMode().trim() : null,
                sequenceOrder,
                Instant.now());

        Memory savedMemory = memoryRepository.save(memory);
        List<MemoryPhoto> photos = new ArrayList<>();

        if (photo != null && !photo.isEmpty()) {
            StorageUploadResult uploadResult = storageService.uploadPhoto(userId, savedMemory.getId(), photo);
            MemoryPhoto memoryPhoto = new MemoryPhoto(
                    null,
                    savedMemory.getId(),
                    uploadResult.storagePath(),
                    uploadResult.publicUrl(),
                    null,
                    Instant.now());
            photos.add(photoRepository.save(memoryPhoto));
        }

        return MemoryResponse.fromEntity(savedMemory, photos);
    }

    @Transactional(readOnly = true)
    public List<MemoryResponse> listMemories(UUID userId, UUID tripId, Boolean standalone) {
        List<Memory> memories;
        if (tripId != null) {
            if (!tripRepository.existsByIdAndUserId(tripId, userId)) {
                return List.of();
            }
            memories = memoryRepository.findAllByUserIdAndTripIdOrderBySequenceOrderAscVisitedAtAsc(userId, tripId);
        } else if (Boolean.TRUE.equals(standalone)) {
            memories = memoryRepository.findAllByUserIdAndTripIdIsNullOrderByVisitedAtAsc(userId);
        } else {
            memories = memoryRepository.findAllByUserIdOrderByVisitedAtAsc(userId);
        }

        return memories.stream()
                .map(m -> {
                    List<MemoryPhoto> photos = photoRepository.findAllByMemoryIdOrderByCreatedAtAsc(m.getId());
                    return MemoryResponse.fromEntity(m, photos);
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public Optional<MemoryResponse> getMemoryById(UUID userId, UUID memoryId) {
        return memoryRepository.findByIdAndUserId(memoryId, userId).map(m -> {
            List<MemoryPhoto> photos = photoRepository.findAllByMemoryIdOrderByCreatedAtAsc(m.getId());
            return MemoryResponse.fromEntity(m, photos);
        });
    }

    @Transactional
    public Optional<MemoryResponse> updateMemory(UUID userId, UUID memoryId, UpdateMemoryRequest request) {
        Optional<Memory> existingOpt = memoryRepository.findByIdAndUserId(memoryId, userId);
        if (existingOpt.isEmpty()) {
            return Optional.empty();
        }

        Memory existing = existingOpt.get();

        if (request.tripId() != null && !request.tripId().equals(existing.getTripId())) {
            boolean tripExists = tripRepository.existsByIdAndUserId(request.tripId(), userId);
            if (!tripExists) {
                throw new IllegalArgumentException("Trip not found or does not belong to user");
            }
            existing.setTripId(request.tripId());
        }

        if (request.title() != null) {
            existing.setTitle(request.title().trim());
        }
        if (request.story() != null) {
            existing.setStory(request.story().trim());
        }
        if (request.visitedAt() != null) {
            existing.setVisitedAt(request.visitedAt());
        }
        if (request.latitude() != null) {
            existing.setLatitude(request.latitude());
        }
        if (request.longitude() != null) {
            existing.setLongitude(request.longitude());
        }
        if (request.locationName() != null) {
            existing.setLocationName(request.locationName().trim());
        }
        if (request.country() != null) {
            existing.setCountry(request.country().trim());
        }
        if (request.transportMode() != null) {
            existing.setTransportMode(request.transportMode().trim());
        }
        if (request.sequenceOrder() != null) {
            existing.setSequenceOrder(request.sequenceOrder());
        }

        Memory updated = memoryRepository.save(existing);
        List<MemoryPhoto> photos = photoRepository.findAllByMemoryIdOrderByCreatedAtAsc(memoryId);
        return Optional.of(MemoryResponse.fromEntity(updated, photos));
    }

    @Transactional
    public boolean deleteMemory(UUID userId, UUID memoryId) {
        Optional<Memory> memoryOpt = memoryRepository.findByIdAndUserId(memoryId, userId);
        if (memoryOpt.isEmpty()) {
            return false;
        }

        List<MemoryPhoto> photos = photoRepository.findAllByMemoryIdOrderByCreatedAtAsc(memoryId);
        for (MemoryPhoto photo : photos) {
            try {
                storageService.deletePhoto(photo.getStoragePath());
            } catch (Exception e) {
                log.warn("Failed to delete photo {} from storage: {}", photo.getStoragePath(), e.getMessage());
            }
        }

        memoryRepository.deleteByIdAndUserId(memoryId, userId);
        return true;
    }
}

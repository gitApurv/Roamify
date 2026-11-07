package com.roamify.memory.dto;

import com.roamify.memory.entity.Memory;
import com.roamify.memory.entity.MemoryPhoto;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record MemoryResponse(
        UUID id,
        UUID userId,
        UUID tripId,
        String title,
        String story,
        Instant visitedAt,
        Double latitude,
        Double longitude,
        String locationName,
        String country,
        String transportMode,
        Integer sequenceOrder,
        List<MemoryPhotoResponse> photos,
        Instant createdAt
) {
    public static MemoryResponse fromEntity(Memory memory, List<MemoryPhoto> photos) {
        List<MemoryPhotoResponse> photoResponses = photos != null
                ? photos.stream().map(MemoryPhotoResponse::fromEntity).toList()
                : List.of();

        return new MemoryResponse(
                memory.getId(),
                memory.getUserId(),
                memory.getTripId(),
                memory.getTitle(),
                memory.getStory(),
                memory.getVisitedAt(),
                memory.getLatitude(),
                memory.getLongitude(),
                memory.getLocationName(),
                memory.getCountry(),
                memory.getTransportMode(),
                memory.getSequenceOrder(),
                photoResponses,
                memory.getCreatedAt()
        );
    }
}

package com.roamify.trip.service;

import com.roamify.trip.dto.TripRequest;
import com.roamify.trip.entity.Trip;
import com.roamify.trip.repository.TripRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TripService {

    private final TripRepository tripRepository;

    public TripService(TripRepository tripRepository) {
        this.tripRepository = tripRepository;
    }

    @Transactional
    public Trip createTrip(UUID userId, TripRequest request) {
        if (request.title() == null || request.title().trim().isEmpty()) {
            throw new IllegalArgumentException("Trip title cannot be blank");
        }
        Trip trip = new Trip(
                null,
                userId,
                request.title().trim(),
                request.description() != null ? request.description().trim() : null,
                request.startDate(),
                request.endDate(),
                request.coverImageUrl() != null ? request.coverImageUrl().trim() : null,
                Instant.now()
        );
        return tripRepository.save(trip);
    }

    @Transactional(readOnly = true)
    public List<Trip> getTripsForUser(UUID userId) {
        return tripRepository.findAllByUserIdOrderByStartDateDescCreatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public Optional<Trip> getTripById(UUID userId, UUID tripId) {
        return tripRepository.findByIdAndUserId(tripId, userId);
    }

    @Transactional
    public boolean deleteTrip(UUID userId, UUID tripId) {
        if (tripRepository.existsByIdAndUserId(tripId, userId)) {
            tripRepository.deleteByIdAndUserId(tripId, userId);
            return true;
        }
        return false;
    }
}

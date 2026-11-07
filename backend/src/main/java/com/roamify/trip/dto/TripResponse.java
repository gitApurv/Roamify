package com.roamify.trip.dto;

import com.roamify.trip.entity.Trip;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record TripResponse(
        UUID id,
        UUID userId,
        String title,
        String description,
        LocalDate startDate,
        LocalDate endDate,
        String coverImageUrl,
        Instant createdAt
) {
    public static TripResponse fromEntity(Trip trip) {
        return new TripResponse(
                trip.getId(),
                trip.getUserId(),
                trip.getTitle(),
                trip.getDescription(),
                trip.getStartDate(),
                trip.getEndDate(),
                trip.getCoverImageUrl(),
                trip.getCreatedAt()
        );
    }
}

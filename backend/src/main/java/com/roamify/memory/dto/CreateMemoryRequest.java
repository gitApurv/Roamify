package com.roamify.memory.dto;

import java.time.Instant;
import java.util.UUID;

public record CreateMemoryRequest(
        String title,
        String story,
        Double latitude,
        Double longitude,
        Instant visitedAt,
        UUID tripId,
        String locationName,
        String country,
        String transportMode,
        Integer sequenceOrder
) {
}

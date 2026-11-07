package com.roamify.trip.dto;

import java.time.LocalDate;

public record TripRequest(
        String title,
        String description,
        LocalDate startDate,
        LocalDate endDate,
        String coverImageUrl
) {
}

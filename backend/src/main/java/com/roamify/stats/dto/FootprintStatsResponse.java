package com.roamify.stats.dto;

import java.util.List;

public record FootprintStatsResponse(
        int totalMemories,
        int totalTrips,
        int countriesCount,
        List<String> distinctCountries,
        double totalDistanceKm,
        double totalDistanceMiles) {}

package com.roamify.stats.dto;

import java.util.List;

public record FootprintStatsResponse(
        int totalMemories,
        int totalTrips,
        int countriesCount,
        int countriesVisitedCount,
        List<String> distinctCountries,
        List<String> countries,
        double totalDistanceKm,
        double totalDistanceMiles) {

    public FootprintStatsResponse(
            int totalMemories,
            int totalTrips,
            int countriesCount,
            List<String> distinctCountries,
            double totalDistanceKm,
            double totalDistanceMiles) {
        this(
                totalMemories,
                totalTrips,
                countriesCount,
                countriesCount,
                distinctCountries,
                distinctCountries,
                totalDistanceKm,
                totalDistanceMiles);
    }
}

package com.roamify.stats.service;

import com.roamify.memory.entity.Memory;
import com.roamify.memory.repository.MemoryRepository;
import com.roamify.stats.dto.FootprintStatsResponse;
import com.roamify.trip.repository.TripRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StatsService {

    private static final double EARTH_RADIUS_KM = 6371.0;
    private static final double KM_TO_MILES = 0.621371;

    private final MemoryRepository memoryRepository;
    private final TripRepository tripRepository;

    public StatsService(MemoryRepository memoryRepository, TripRepository tripRepository) {
        this.memoryRepository = memoryRepository;
        this.tripRepository = tripRepository;
    }

    @Transactional(readOnly = true)
    public FootprintStatsResponse getFootprint(UUID userId) {
        List<Memory> memories = memoryRepository.findAllByUserIdOrderByVisitedAtAsc(userId);
        long totalTrips = tripRepository.countByUserId(userId);

        int totalMemories = memories.size();

        List<String> distinctCountries = new ArrayList<>(memories.stream()
                .map(Memory::getCountry)
                .filter(country -> country != null && !country.isBlank())
                .map(String::trim)
                .collect(Collectors.toCollection(() -> new TreeSet<>(String.CASE_INSENSITIVE_ORDER))));

        int countriesCount = distinctCountries.size();

        // Calculate travel distance across ordered stops of each trip
        Map<UUID, List<Memory>> tripMemoriesMap = memories.stream()
                .filter(m -> m.getTripId() != null)
                .sorted(Comparator.comparing(
                                Memory::getSequenceOrder, Comparator.nullsFirst(Comparator.naturalOrder()))
                        .thenComparing(Memory::getVisitedAt, Comparator.nullsFirst(Comparator.naturalOrder())))
                .collect(Collectors.groupingBy(Memory::getTripId));

        double totalDistanceKm = 0.0;
        for (List<Memory> stops : tripMemoriesMap.values()) {
            if (stops.size() < 2) {
                continue;
            }
            for (int i = 0; i < stops.size() - 1; i++) {
                Memory stopA = stops.get(i);
                Memory stopB = stops.get(i + 1);
                if (stopA.getLatitude() != null
                        && stopA.getLongitude() != null
                        && stopB.getLatitude() != null
                        && stopB.getLongitude() != null) {
                    totalDistanceKm += calculateHaversineDistanceKm(
                            stopA.getLatitude(),
                            stopA.getLongitude(),
                            stopB.getLatitude(),
                            stopB.getLongitude());
                }
            }
        }

        double totalDistanceMiles = totalDistanceKm * KM_TO_MILES;

        double roundedKm = BigDecimal.valueOf(totalDistanceKm)
                .setScale(2, RoundingMode.HALF_UP)
                .doubleValue();
        double roundedMiles = BigDecimal.valueOf(totalDistanceMiles)
                .setScale(2, RoundingMode.HALF_UP)
                .doubleValue();

        return new FootprintStatsResponse(
                totalMemories,
                (int) totalTrips,
                countriesCount,
                distinctCountries,
                roundedKm,
                roundedMiles);
    }

    public double calculateHaversineDistanceKm(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);

        double rLat1 = Math.toRadians(lat1);
        double rLat2 = Math.toRadians(lat2);

        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(rLat1) * Math.cos(rLat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

        double aClamped = Math.min(1.0, Math.max(0.0, a));
        double c = 2 * Math.atan2(Math.sqrt(aClamped), Math.sqrt(1 - aClamped));

        return EARTH_RADIUS_KM * c;
    }
}

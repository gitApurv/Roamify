package com.roamify.stats.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.roamify.memory.entity.Memory;
import com.roamify.memory.repository.MemoryRepository;
import com.roamify.stats.dto.FootprintStatsResponse;
import com.roamify.trip.entity.Trip;
import com.roamify.trip.repository.TripRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class StatsControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TripRepository tripRepository;

    @Autowired
    private MemoryRepository memoryRepository;

    @Test
    void unauthenticated_returns401() throws Exception {
        mockMvc.perform(get("/api/stats/footprint")).andExpect(status().isUnauthorized());
    }

    @Test
    void getFootprint_emptyUser_returnsZeroStats() throws Exception {
        UUID userId = UUID.randomUUID();

        mockMvc.perform(get("/api/stats/footprint")
                        .with(jwt().jwt(b -> b.claim("sub", userId.toString()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalMemories").value(0))
                .andExpect(jsonPath("$.totalTrips").value(0))
                .andExpect(jsonPath("$.countriesCount").value(0))
                .andExpect(jsonPath("$.distinctCountries", hasSize(0)))
                .andExpect(jsonPath("$.totalDistanceKm").value(0.0))
                .andExpect(jsonPath("$.totalDistanceMiles").value(0.0));
    }

    @Test
    void getFootprint_withMemoriesAndTrips_calculatesAccurately() throws Exception {
        UUID userId = UUID.randomUUID();

        Trip trip = tripRepository.save(new Trip(
                null,
                userId,
                "Japan Express",
                "Bullet train journey",
                LocalDate.of(2025, 4, 1),
                LocalDate.of(2025, 4, 10),
                null,
                Instant.now()));

        // Stop 1: Tokyo (35.6762, 139.6503)
        memoryRepository.save(new Memory(
                null,
                userId,
                trip.getId(),
                "Tokyo Station",
                "Departing Tokyo",
                Instant.parse("2025-04-01T10:00:00Z"),
                35.6762,
                139.6503,
                "Tokyo",
                "Japan",
                "TRAIN",
                1,
                Instant.now()));

        // Stop 2: Kyoto (34.9858, 135.7588) (~361.24 km from Tokyo)
        memoryRepository.save(new Memory(
                null,
                userId,
                trip.getId(),
                "Kyoto Station",
                "Arrived in Kyoto",
                Instant.parse("2025-04-01T13:00:00Z"),
                34.9858,
                135.7588,
                "Kyoto",
                "Japan",
                "TRAIN",
                2,
                Instant.now()));

        // Standalone Memory: Paris, France (48.8566, 2.3522)
        memoryRepository.save(new Memory(
                null,
                userId,
                null,
                "Eiffel Tower",
                "Weekend trip",
                Instant.parse("2025-05-01T15:00:00Z"),
                48.8566,
                2.3522,
                "Paris",
                "France",
                null,
                0,
                Instant.now()));

        String responseJson = mockMvc.perform(get("/api/stats/footprint")
                        .with(jwt().jwt(b -> b.claim("sub", userId.toString()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalMemories").value(3))
                .andExpect(jsonPath("$.totalTrips").value(1))
                .andExpect(jsonPath("$.countriesCount").value(2))
                .andExpect(jsonPath("$.distinctCountries", hasSize(2)))
                .andExpect(jsonPath("$.distinctCountries[0]").value("France"))
                .andExpect(jsonPath("$.distinctCountries[1]").value("Japan"))
                .andReturn()
                .getResponse()
                .getContentAsString();

        FootprintStatsResponse stats = objectMapper.readValue(responseJson, FootprintStatsResponse.class);
        // Tokyo Station to Kyoto Station is approx 361.24 km
        assertThat(stats.totalDistanceKm()).isCloseTo(361.24, within(1.0));
        assertThat(stats.totalDistanceMiles()).isCloseTo(224.47, within(1.0));
    }

    @Test
    void getFootprint_multiTenantIsolation() throws Exception {
        UUID userA = UUID.randomUUID();
        UUID userB = UUID.randomUUID();

        memoryRepository.save(new Memory(
                null,
                userA,
                null,
                "User A Memory",
                null,
                Instant.now(),
                51.5074,
                -0.1278,
                "London",
                "United Kingdom",
                null,
                0,
                Instant.now()));

        // User B sees 0 memories and 0 countries
        mockMvc.perform(get("/api/stats/footprint")
                        .with(jwt().jwt(b -> b.claim("sub", userB.toString()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalMemories").value(0))
                .andExpect(jsonPath("$.countriesCount").value(0))
                .andExpect(jsonPath("$.distinctCountries", hasSize(0)));
    }
}

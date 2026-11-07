package com.roamify.trip.controller;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TripControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void unauthenticated_returns401() throws Exception {
        mockMvc.perform(get("/api/trips"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/trips")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createTrip_validPayload_createsAndReturns201() throws Exception {
        UUID userId = UUID.randomUUID();

        Map<String, Object> payload = Map.of(
                "title", "Japan Odyssey",
                "description", "Spring cherry blossoms tour across Tokyo and Kyoto",
                "startDate", "2025-04-01",
                "endDate", "2025-04-15",
                "coverImageUrl", "https://example.com/japan.jpg"
        );

        mockMvc.perform(post("/api/trips")
                        .with(jwt().jwt(b -> b.claim("sub", userId.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.userId").value(userId.toString()))
                .andExpect(jsonPath("$.title").value("Japan Odyssey"))
                .andExpect(jsonPath("$.description").value("Spring cherry blossoms tour across Tokyo and Kyoto"))
                .andExpect(jsonPath("$.startDate").value("2025-04-01"))
                .andExpect(jsonPath("$.endDate").value("2025-04-15"))
                .andExpect(jsonPath("$.coverImageUrl").value("https://example.com/japan.jpg"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty());
    }

    @Test
    void createTrip_blankTitle_returns400() throws Exception {
        UUID userId = UUID.randomUUID();

        Map<String, Object> payload = Map.of(
                "title", "   ",
                "description", "Invalid trip"
        );

        mockMvc.perform(post("/api/trips")
                        .with(jwt().jwt(b -> b.claim("sub", userId.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void getTrips_returnsOnlyUserTrips() throws Exception {
        UUID userA = UUID.randomUUID();
        UUID userB = UUID.randomUUID();

        // Create 2 trips for User A
        mockMvc.perform(post("/api/trips")
                        .with(jwt().jwt(b -> b.claim("sub", userA.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("title", "User A Trip 1"))))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/trips")
                        .with(jwt().jwt(b -> b.claim("sub", userA.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("title", "User A Trip 2"))))
                .andExpect(status().isCreated());

        // Create 1 trip for User B
        mockMvc.perform(post("/api/trips")
                        .with(jwt().jwt(b -> b.claim("sub", userB.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("title", "User B Trip 1"))))
                .andExpect(status().isCreated());

        // Verify User A only gets their 2 trips
        mockMvc.perform(get("/api/trips")
                        .with(jwt().jwt(b -> b.claim("sub", userA.toString()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].userId").value(userA.toString()))
                .andExpect(jsonPath("$[1].userId").value(userA.toString()));

        // Verify User B only gets their 1 trip
        mockMvc.perform(get("/api/trips")
                        .with(jwt().jwt(b -> b.claim("sub", userB.toString()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].userId").value(userB.toString()))
                .andExpect(jsonPath("$[0].title").value("User B Trip 1"));
    }

    @Test
    void getTripById_isolation_cannotAccessAnotherUsersTrip() throws Exception {
        UUID userA = UUID.randomUUID();
        UUID userB = UUID.randomUUID();

        String response = mockMvc.perform(post("/api/trips")
                        .with(jwt().jwt(b -> b.claim("sub", userA.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("title", "User A Secret Trip"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        String tripId = objectMapper.readTree(response).get("id").asText();

        // User A accesses their own trip -> 200 OK
        mockMvc.perform(get("/api/trips/" + tripId)
                        .with(jwt().jwt(b -> b.claim("sub", userA.toString()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(tripId))
                .andExpect(jsonPath("$.title").value("User A Secret Trip"));

        // User B tries to access User A's trip -> 404 Not Found (no leakage of existence)
        mockMvc.perform(get("/api/trips/" + tripId)
                        .with(jwt().jwt(b -> b.claim("sub", userB.toString()))))
                .andExpect(status().isNotFound());
    }

    @Test
    void deleteTrip_isolation_deletesOwnTrip_cannotDeleteOtherUsersTrip() throws Exception {
        UUID userA = UUID.randomUUID();
        UUID userB = UUID.randomUUID();

        String response = mockMvc.perform(post("/api/trips")
                        .with(jwt().jwt(b -> b.claim("sub", userA.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("title", "User A Deletable Trip"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        String tripId = objectMapper.readTree(response).get("id").asText();

        // User B tries to delete User A's trip -> 404 Not Found
        mockMvc.perform(delete("/api/trips/" + tripId)
                        .with(jwt().jwt(b -> b.claim("sub", userB.toString()))))
                .andExpect(status().isNotFound());

        // Trip is still intact
        mockMvc.perform(get("/api/trips/" + tripId)
                        .with(jwt().jwt(b -> b.claim("sub", userA.toString()))))
                .andExpect(status().isOk());

        // User A deletes own trip -> 204 No Content
        mockMvc.perform(delete("/api/trips/" + tripId)
                        .with(jwt().jwt(b -> b.claim("sub", userA.toString()))))
                .andExpect(status().isNoContent());

        // Subsequent GET by User A returns 404 Not Found
        mockMvc.perform(get("/api/trips/" + tripId)
                        .with(jwt().jwt(b -> b.claim("sub", userA.toString()))))
                .andExpect(status().isNotFound());
    }
}

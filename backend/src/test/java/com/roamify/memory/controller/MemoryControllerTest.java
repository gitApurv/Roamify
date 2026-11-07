package com.roamify.memory.controller;

import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.roamify.media.dto.StorageUploadResult;
import com.roamify.media.service.StorageService;
import com.roamify.trip.dto.TripRequest;
import com.roamify.trip.dto.TripResponse;
import com.roamify.trip.service.TripService;
import java.io.InputStream;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MemoryControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TripService tripService;

    @MockBean
    private StorageService storageService;

    @Test
    void unauthenticated_returns401() throws Exception {
        mockMvc.perform(get("/api/memories")).andExpect(status().isUnauthorized());

        mockMvc.perform(multipart("/api/memories")).andExpect(status().isUnauthorized());
    }

    @Test
    void createMemory_standalone_withExplicitCoordinates_createsSuccessfully() throws Exception {
        UUID userId = UUID.randomUUID();
        when(storageService.uploadPhoto(eq(userId), any(), any()))
                .thenReturn(new StorageUploadResult(
                        userId + "/mem/photo1.jpg", "https://mock.supabase/photos/photo1.jpg"));

        MockMultipartFile photo =
                new MockMultipartFile("photo", "view.jpg", "image/jpeg", new byte[] {1, 2, 3});

        mockMvc.perform(
                        multipart("/api/memories")
                                .file(photo)
                                .param("title", "Tokyo Tower Sunset")
                                .param("story", "Amazing evening in Minato")
                                .param("latitude", "35.6586")
                                .param("longitude", "139.7454")
                                .param("locationName", "Minato, Tokyo")
                                .param("country", "Japan")
                                .param("visitedAt", "2025-05-01T17:00:00Z")
                                .with(jwt().jwt(b -> b.claim("sub", userId.toString()))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.title").value("Tokyo Tower Sunset"))
                .andExpect(jsonPath("$.latitude").value(35.6586))
                .andExpect(jsonPath("$.longitude").value(139.7454))
                .andExpect(jsonPath("$.tripId").isEmpty())
                .andExpect(jsonPath("$.photos", hasSize(1)))
                .andExpect(jsonPath("$.photos[0].publicUrl").value("https://mock.supabase/photos/photo1.jpg"));
    }

    @Test
    void createMemory_withGpsPhoto_autoExtractsCoordinatesWhenOmitted() throws Exception {
        UUID userId = UUID.randomUUID();
        when(storageService.uploadPhoto(eq(userId), any(), any()))
                .thenReturn(
                        new StorageUploadResult(userId + "/mem/gps.jpg", "https://mock.supabase/photos/gps.jpg"));

        InputStream sample = getClass().getResourceAsStream("/samples/sample-with-gps.jpg");
        byte[] photoBytes = sample != null ? sample.readAllBytes() : new byte[] {1, 2, 3};

        MockMultipartFile photo =
                new MockMultipartFile("photo", "sample-with-gps.jpg", "image/jpeg", photoBytes);

        mockMvc.perform(
                        multipart("/api/memories")
                                .file(photo)
                                .param("title", "Auto GPS Pin")
                                .with(jwt().jwt(b -> b.claim("sub", userId.toString()))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Auto GPS Pin"))
                .andExpect(jsonPath("$.latitude").isNumber())
                .andExpect(jsonPath("$.longitude").isNumber());
    }

    @Test
    void createMemory_noCoordinatesAndNoGpsPhoto_returns400() throws Exception {
        UUID userId = UUID.randomUUID();

        MockMultipartFile photo =
                new MockMultipartFile("photo", "plain.jpg", "image/jpeg", new byte[] {1, 2, 3});

        mockMvc.perform(
                        multipart("/api/memories")
                                .file(photo)
                                .param("title", "Missing Coordinates")
                                .with(jwt().jwt(b -> b.claim("sub", userId.toString()))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void createMemory_tripAttached_associatesCorrectly() throws Exception {
        UUID userId = UUID.randomUUID();
        TripResponse trip =
                TripResponse.fromEntity(
                        tripService.createTrip(userId, new TripRequest("Kyoto Tour", null, null, null, null)));

        mockMvc.perform(
                        multipart("/api/memories")
                                .param("title", "Fushimi Inari")
                                .param("tripId", trip.id().toString())
                                .param("latitude", "34.9671")
                                .param("longitude", "135.7727")
                                .with(jwt().jwt(b -> b.claim("sub", userId.toString()))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.tripId").value(trip.id().toString()))
                .andExpect(jsonPath("$.title").value("Fushimi Inari"));
    }

    @Test
    void createMemory_referencingOtherUsersTrip_returns400() throws Exception {
        UUID userA = UUID.randomUUID();
        UUID userB = UUID.randomUUID();

        TripResponse tripA =
                TripResponse.fromEntity(
                        tripService.createTrip(userA, new TripRequest("User A Trip", null, null, null, null)));

        mockMvc.perform(
                        multipart("/api/memories")
                                .param("title", "Illegitimate Attachment")
                                .param("tripId", tripA.id().toString())
                                .param("latitude", "35.6762")
                                .param("longitude", "139.6503")
                                .with(jwt().jwt(b -> b.claim("sub", userB.toString()))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void getMemories_filtersByTripAndStandalone() throws Exception {
        UUID userId = UUID.randomUUID();
        TripResponse trip =
                TripResponse.fromEntity(
                        tripService.createTrip(
                                userId, new TripRequest("Summer Vacation", null, null, null, null)));

        // 1 Standalone memory
        mockMvc.perform(
                        multipart("/api/memories")
                                .param("title", "Home Pin")
                                .param("latitude", "19.0760")
                                .param("longitude", "72.8777")
                                .with(jwt().jwt(b -> b.claim("sub", userId.toString()))))
                .andExpect(status().isCreated());

        // 1 Trip-attached memory
        mockMvc.perform(
                        multipart("/api/memories")
                                .param("title", "Trip Pin")
                                .param("tripId", trip.id().toString())
                                .param("latitude", "35.6895")
                                .param("longitude", "139.6917")
                                .with(jwt().jwt(b -> b.claim("sub", userId.toString()))))
                .andExpect(status().isCreated());

        // All memories -> 2
        mockMvc.perform(get("/api/memories").with(jwt().jwt(b -> b.claim("sub", userId.toString()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));

        // Standalone filter -> 1
        mockMvc.perform(
                        get("/api/memories?standalone=true")
                                .with(jwt().jwt(b -> b.claim("sub", userId.toString()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("Home Pin"));

        // Trip filter -> 1
        mockMvc.perform(
                        get("/api/memories?tripId=" + trip.id())
                                .with(jwt().jwt(b -> b.claim("sub", userId.toString()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("Trip Pin"));
    }

    @Test
    void isolation_cannotAccessOrDeleteOtherUsersMemory() throws Exception {
        UUID userA = UUID.randomUUID();
        UUID userB = UUID.randomUUID();

        when(storageService.uploadPhoto(eq(userA), any(), any()))
                .thenReturn(new StorageUploadResult(
                        userA + "/mem/usera.jpg", "https://mock.supabase/photos/usera.jpg"));

        String response =
                mockMvc.perform(
                                multipart("/api/memories")
                                        .param("title", "User A Private Pin")
                                        .param("latitude", "48.8566")
                                        .param("longitude", "2.3522")
                                        .with(jwt().jwt(b -> b.claim("sub", userA.toString()))))
                        .andExpect(status().isCreated())
                        .andReturn()
                        .getResponse()
                        .getContentAsString();

        String memoryId = objectMapper.readTree(response).get("id").asText();

        // User B cannot read User A's memory -> 404
        mockMvc.perform(
                        get("/api/memories/" + memoryId).with(jwt().jwt(b -> b.claim("sub", userB.toString()))))
                .andExpect(status().isNotFound());

        // User B cannot update User A's memory -> 404
        mockMvc.perform(
                        put("/api/memories/" + memoryId)
                                .with(jwt().jwt(b -> b.claim("sub", userB.toString())))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(Map.of("title", "Hacked"))))
                .andExpect(status().isNotFound());

        // User B cannot delete User A's memory -> 404
        mockMvc.perform(
                        delete("/api/memories/" + memoryId)
                                .with(jwt().jwt(b -> b.claim("sub", userB.toString()))))
                .andExpect(status().isNotFound());

        // User A deletes own memory -> 204
        mockMvc.perform(
                        delete("/api/memories/" + memoryId)
                                .with(jwt().jwt(b -> b.claim("sub", userA.toString()))))
                .andExpect(status().isNoContent());

        // Subsequent GET by User A returns 404
        mockMvc.perform(
                        get("/api/memories/" + memoryId).with(jwt().jwt(b -> b.claim("sub", userA.toString()))))
                .andExpect(status().isNotFound());
    }

    @Test
    void createMemory_outOfBoundCoordinates_returnsBadRequest() throws Exception {
        UUID userId = UUID.randomUUID();
        mockMvc.perform(
                        multipart("/api/memories")
                                .param("title", "Boundary Violation")
                                .param("latitude", "95.5")
                                .param("longitude", "10.0")
                                .with(jwt().jwt(b -> b.claim("sub", userId.toString()))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(
                        multipart("/api/memories")
                                .param("title", "Boundary Violation")
                                .param("latitude", "45.0")
                                .param("longitude", "185.0")
                                .with(jwt().jwt(b -> b.claim("sub", userId.toString()))))
                .andExpect(status().isBadRequest());
    }
}

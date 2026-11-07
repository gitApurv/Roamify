package com.roamify.user.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class UserProfileControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void getProfile_unauthenticated_returns401() throws Exception {
        mockMvc.perform(get("/api/users/profile"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void getProfile_firstVisit_createsDefaultEmptyProfile() throws Exception {
        UUID newUserId = UUID.randomUUID();

        mockMvc.perform(get("/api/users/profile")
                        .with(jwt().jwt(builder -> builder.claim("sub", newUserId.toString()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(newUserId.toString()))
                .andExpect(jsonPath("$.preferredUnit").value("KM"))
                .andExpect(jsonPath("$.displayName").isEmpty())
                .andExpect(jsonPath("$.bio").isEmpty())
                .andExpect(jsonPath("$.homeCountry").isEmpty())
                .andExpect(jsonPath("$.homeCity").isEmpty());
    }

    @Test
    void updateProfile_updatesFieldsSuccessfully() throws Exception {
        UUID userId = UUID.randomUUID();

        // 1. Initial get to ensure profile exists
        mockMvc.perform(get("/api/users/profile")
                        .with(jwt().jwt(builder -> builder.claim("sub", userId.toString()))))
                .andExpect(status().isOk());

        // 2. Update profile
        Map<String, Object> updateRequest = Map.of(
                "displayName", "Apurv",
                "bio", "Documenting memories across the globe",
                "homeCountry", "India",
                "homeCity", "Mumbai",
                "preferredUnit", "MILES"
        );

        mockMvc.perform(put("/api/users/profile")
                        .with(jwt().jwt(builder -> builder.claim("sub", userId.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(userId.toString()))
                .andExpect(jsonPath("$.displayName").value("Apurv"))
                .andExpect(jsonPath("$.bio").value("Documenting memories across the globe"))
                .andExpect(jsonPath("$.homeCountry").value("India"))
                .andExpect(jsonPath("$.homeCity").value("Mumbai"))
                .andExpect(jsonPath("$.preferredUnit").value("MILES"));

        // 3. Verify subsequent GET reflects the updated profile
        mockMvc.perform(get("/api/users/profile")
                        .with(jwt().jwt(builder -> builder.claim("sub", userId.toString()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayName").value("Apurv"))
                .andExpect(jsonPath("$.preferredUnit").value("MILES"));
    }
}

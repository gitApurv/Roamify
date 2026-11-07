package com.roamify.security;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(SecurityConfigTest.TestSecuredController.class)
class SecurityConfigTest {

    @Autowired
    private MockMvc mockMvc;

    @RestController
    @RequestMapping("/api/test-secured")
    static class TestSecuredController {
        @GetMapping
        public ResponseEntity<Map<String, String>> securedEndpoint() {
            UUID userId = UserContext.getCurrentUserId();
            return ResponseEntity.ok(Map.of("userId", userId.toString()));
        }
    }

    @Test
    void publicHealthEndpoint_isAccessibleWithoutAuthentication() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void protectedEndpoint_withoutToken_returns401Unauthorized() throws Exception {
        mockMvc.perform(get("/api/test-secured"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void protectedEndpoint_withValidJwt_authenticatesAndExtractsUserId() throws Exception {
        UUID expectedUserId = UUID.randomUUID();

        mockMvc.perform(get("/api/test-secured")
                .with(jwt().jwt(builder -> builder
                        .claim("sub", expectedUserId.toString())
                        .claim("email", "traveler@roamify.com")
                )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(expectedUserId.toString()));
    }
}

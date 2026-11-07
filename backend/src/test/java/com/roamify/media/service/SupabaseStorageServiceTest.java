package com.roamify.media.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.roamify.media.dto.StorageUploadResult;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

class SupabaseStorageServiceTest {

    private SupabaseStorageService storageService;
    private MockRestServiceServer mockServer;

    private final String supabaseUrl = "https://example.supabase.co";
    private final String serviceRoleKey = "secret-service-role-key";
    private final String bucketName = "photos";

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder();
        mockServer = MockRestServiceServer.bindTo(builder).build();
        storageService = new SupabaseStorageService(builder, supabaseUrl, serviceRoleKey, bucketName);
    }

    @Test
    void uploadPhoto_success_returnsPublicUrl() {
        UUID userId = UUID.randomUUID();
        UUID memoryId = UUID.randomUUID();
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "test-photo.jpg",
                "image/jpeg",
                new byte[] {1, 2, 3, 4});

        String expectedPath = userId + "/" + memoryId + "/test-photo.jpg";
        String expectedUploadUrl = supabaseUrl + "/storage/v1/object/" + bucketName + "/" + expectedPath;
        String expectedPublicUrl = supabaseUrl + "/storage/v1/object/public/" + bucketName + "/" + expectedPath;

        mockServer
                .expect(requestTo(expectedUploadUrl))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer " + serviceRoleKey))
                .andExpect(header("apikey", serviceRoleKey))
                .andExpect(header("Content-Type", "image/jpeg"))
                .andRespond(withSuccess("{\"Key\":\"" + expectedPath + "\"}", MediaType.APPLICATION_JSON));

        StorageUploadResult result = storageService.uploadPhoto(userId, memoryId, file);

        assertThat(result.publicUrl()).isEqualTo(expectedPublicUrl);
        assertThat(result.storagePath()).isEqualTo(expectedPath);
        mockServer.verify();
    }

    @Test
    void uploadPhoto_serverError_throwsException() {
        UUID userId = UUID.randomUUID();
        UUID memoryId = UUID.randomUUID();
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "fail.jpg",
                "image/jpeg",
                new byte[] {1, 2, 3});

        String expectedPath = userId + "/" + memoryId + "/fail.jpg";
        String expectedUploadUrl = supabaseUrl + "/storage/v1/object/" + bucketName + "/" + expectedPath;

        mockServer
                .expect(requestTo(expectedUploadUrl))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withServerError());

        assertThatThrownBy(() -> storageService.uploadPhoto(userId, memoryId, file))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("Failed to upload photo to Supabase Storage");

        mockServer.verify();
    }

    @Test
    void deletePhoto_success_completes() {
        String storagePath = "user-123/memory-456/photo.jpg";
        String expectedDeleteUrl = supabaseUrl + "/storage/v1/object/" + bucketName + "/" + storagePath;

        mockServer
                .expect(requestTo(expectedDeleteUrl))
                .andExpect(method(HttpMethod.DELETE))
                .andExpect(header("Authorization", "Bearer " + serviceRoleKey))
                .andExpect(header("apikey", serviceRoleKey))
                .andRespond(withSuccess());

        storageService.deletePhoto(storagePath);

        mockServer.verify();
    }
}

package com.roamify.media.service;

import com.roamify.media.dto.StorageUploadResult;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;

@Service
public class SupabaseStorageService implements StorageService {

    private static final Logger log = LoggerFactory.getLogger(SupabaseStorageService.class);

    private final RestClient restClient;
    private final String supabaseUrl;
    private final String serviceRoleKey;
    private final String bucketName;

    public SupabaseStorageService(
            RestClient.Builder restClientBuilder,
            @Value("${supabase.url}") String supabaseUrl,
            @Value("${supabase.service-role-key}") String serviceRoleKey,
            @Value("${supabase.storage-bucket:photos}") String bucketName) {
        this.supabaseUrl = supabaseUrl;
        this.serviceRoleKey = serviceRoleKey;
        this.bucketName = bucketName;
        this.restClient = restClientBuilder.build();
    }

    @Override
    public StorageUploadResult uploadPhoto(UUID userId, UUID memoryId, MultipartFile file) {
        try {
            String originalFilename = file.getOriginalFilename();
            String cleanFilename = sanitizeFilename(originalFilename);
            String storagePath = userId + "/" + memoryId + "/" + cleanFilename;

            String uploadUrl = String.format("%s/storage/v1/object/%s/%s", supabaseUrl, bucketName, storagePath);
            String contentType = file.getContentType() != null ? file.getContentType() : "application/octet-stream";

            restClient
                    .post()
                    .uri(uploadUrl)
                    .header("Authorization", "Bearer " + serviceRoleKey)
                    .header("apikey", serviceRoleKey)
                    .contentType(MediaType.parseMediaType(contentType))
                    .body(file.getBytes())
                    .retrieve()
                    .toBodilessEntity();

            String publicUrl = getPublicUrl(storagePath);
            return new StorageUploadResult(storagePath, publicUrl);
        } catch (Exception e) {
            log.error("Failed to upload photo for memory {}: {}", memoryId, e.getMessage(), e);
            throw new RuntimeException("Failed to upload photo to Supabase Storage: " + e.getMessage(), e);
        }
    }

    @Override
    public void deletePhoto(String storagePath) {
        try {
            String deleteUrl = String.format("%s/storage/v1/object/%s/%s", supabaseUrl, bucketName, storagePath);

            restClient
                    .delete()
                    .uri(deleteUrl)
                    .header("Authorization", "Bearer " + serviceRoleKey)
                    .header("apikey", serviceRoleKey)
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception e) {
            log.warn("Failed to delete photo at path {}: {}", storagePath, e.getMessage());
        }
    }

    @Override
    public String getPublicUrl(String storagePath) {
        return String.format("%s/storage/v1/object/public/%s/%s", supabaseUrl, bucketName, storagePath);
    }

    private String sanitizeFilename(String filename) {
        if (filename == null || filename.isBlank()) {
            return UUID.randomUUID() + ".jpg";
        }
        return filename.replaceAll("[^a-zA-Z0-9._-]", "_");
    }
}

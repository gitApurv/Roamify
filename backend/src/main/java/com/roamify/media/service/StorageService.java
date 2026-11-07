package com.roamify.media.service;

import com.roamify.media.dto.StorageUploadResult;
import java.util.UUID;
import org.springframework.web.multipart.MultipartFile;

public interface StorageService {

    StorageUploadResult uploadPhoto(UUID userId, UUID memoryId, MultipartFile file);

    void deletePhoto(String storagePath);

    String getPublicUrl(String storagePath);
}

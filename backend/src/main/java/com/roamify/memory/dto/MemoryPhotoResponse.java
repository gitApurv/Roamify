package com.roamify.memory.dto;

import com.roamify.memory.entity.MemoryPhoto;
import java.time.Instant;
import java.util.UUID;

public record MemoryPhotoResponse(
        UUID id,
        UUID memoryId,
        String storagePath,
        String publicUrl,
        String caption,
        Instant createdAt
) {
    public static MemoryPhotoResponse fromEntity(MemoryPhoto photo) {
        return new MemoryPhotoResponse(
                photo.getId(),
                photo.getMemoryId(),
                photo.getStoragePath(),
                photo.getPublicUrl(),
                photo.getCaption(),
                photo.getCreatedAt()
        );
    }
}

package com.roamify.user.dto;

import com.roamify.user.entity.UserProfile;

import java.time.Instant;
import java.util.UUID;

public record UserProfileResponse(
        UUID id,
        String displayName,
        String bio,
        String homeCountry,
        String homeCity,
        String preferredUnit,
        String avatarUrl,
        Instant createdAt,
        Instant updatedAt
) {
    public static UserProfileResponse fromEntity(UserProfile profile) {
        return new UserProfileResponse(
                profile.getId(),
                profile.getDisplayName(),
                profile.getBio(),
                profile.getHomeCountry(),
                profile.getHomeCity(),
                profile.getPreferredUnit(),
                profile.getAvatarUrl(),
                profile.getCreatedAt(),
                profile.getUpdatedAt()
        );
    }
}

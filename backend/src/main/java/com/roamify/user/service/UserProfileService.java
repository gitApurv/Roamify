package com.roamify.user.service;

import com.roamify.user.dto.UpdateProfileRequest;
import com.roamify.user.entity.UserProfile;
import com.roamify.user.repository.UserProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
public class UserProfileService {

    private final UserProfileRepository profileRepository;

    public UserProfileService(UserProfileRepository profileRepository) {
        this.profileRepository = profileRepository;
    }

    /**
     * Retrieves an existing user profile or initializes a default empty profile on first access.
     */
    @Transactional
    public UserProfile getOrCreateProfile(UUID userId) {
        return profileRepository.findById(userId)
                .orElseGet(() -> profileRepository.save(UserProfile.createDefault(userId)));
    }

    /**
     * Updates profile fields for the authenticated user.
     */
    @Transactional
    public UserProfile updateProfile(UUID userId, UpdateProfileRequest request) {
        UserProfile profile = getOrCreateProfile(userId);

        if (request.displayName() != null) {
            profile.setDisplayName(request.displayName().trim());
        }
        if (request.bio() != null) {
            profile.setBio(request.bio().trim());
        }
        if (request.homeCountry() != null) {
            profile.setHomeCountry(request.homeCountry().trim());
        }
        if (request.homeCity() != null) {
            profile.setHomeCity(request.homeCity().trim());
        }
        if (request.preferredUnit() != null && !request.preferredUnit().isBlank()) {
            String unit = request.preferredUnit().trim().toUpperCase();
            if ("KM".equals(unit) || "MILES".equals(unit)) {
                profile.setPreferredUnit(unit);
            }
        }
        if (request.avatarUrl() != null) {
            profile.setAvatarUrl(request.avatarUrl().trim());
        }

        profile.setUpdatedAt(Instant.now());
        return profileRepository.save(profile);
    }
}

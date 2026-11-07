package com.roamify.user.dto;

public record UpdateProfileRequest(
        String displayName,
        String bio,
        String homeCountry,
        String homeCity,
        String preferredUnit,
        String avatarUrl
) {
}

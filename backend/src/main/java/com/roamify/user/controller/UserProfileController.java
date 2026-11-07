package com.roamify.user.controller;

import com.roamify.security.UserContext;
import com.roamify.user.dto.UpdateProfileRequest;
import com.roamify.user.dto.UserProfileResponse;
import com.roamify.user.entity.UserProfile;
import com.roamify.user.service.UserProfileService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/users/profile")
public class UserProfileController {

    private final UserProfileService profileService;

    public UserProfileController(UserProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping
    public ResponseEntity<UserProfileResponse> getProfile() {
        UUID userId = UserContext.getCurrentUserId();
        UserProfile profile = profileService.getOrCreateProfile(userId);
        return ResponseEntity.ok(UserProfileResponse.fromEntity(profile));
    }

    @PutMapping
    public ResponseEntity<UserProfileResponse> updateProfile(@RequestBody UpdateProfileRequest request) {
        UUID userId = UserContext.getCurrentUserId();
        UserProfile updated = profileService.updateProfile(userId, request);
        return ResponseEntity.ok(UserProfileResponse.fromEntity(updated));
    }
}

package com.roamify.media.dto;

import java.time.Instant;

public record ExifData(
        Double latitude,
        Double longitude,
        Instant capturedAt
) {
    public boolean hasCoordinates() {
        return latitude != null && longitude != null;
    }
}

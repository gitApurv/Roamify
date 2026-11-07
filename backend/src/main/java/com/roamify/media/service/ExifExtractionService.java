package com.roamify.media.service;

import com.drew.imaging.ImageMetadataReader;
import com.drew.lang.GeoLocation;
import com.drew.metadata.Metadata;
import com.drew.metadata.exif.ExifIFD0Directory;
import com.drew.metadata.exif.ExifSubIFDDirectory;
import com.drew.metadata.exif.GpsDirectory;
import com.roamify.media.dto.ExifData;
import java.io.InputStream;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class ExifExtractionService {

    private static final Logger log = LoggerFactory.getLogger(ExifExtractionService.class);

    public Optional<ExifData> extract(InputStream inputStream) {
        if (inputStream == null) {
            return Optional.empty();
        }

        try {
            Metadata metadata = ImageMetadataReader.readMetadata(inputStream);
            Double latitude = null;
            Double longitude = null;
            Instant capturedAt = null;

            GpsDirectory gpsDir = metadata.getFirstDirectoryOfType(GpsDirectory.class);
            if (gpsDir != null) {
                GeoLocation geoLocation = gpsDir.getGeoLocation();
                if (geoLocation != null && !geoLocation.isZero()) {
                    latitude = geoLocation.getLatitude();
                    longitude = geoLocation.getLongitude();
                }
            }

            ExifSubIFDDirectory subIfdDir = metadata.getFirstDirectoryOfType(ExifSubIFDDirectory.class);
            if (subIfdDir != null) {
                Date dateOriginal = subIfdDir.getDateOriginal();
                if (dateOriginal != null) {
                    capturedAt = dateOriginal.toInstant();
                }
            }

            if (capturedAt == null) {
                ExifIFD0Directory ifd0Dir = metadata.getFirstDirectoryOfType(ExifIFD0Directory.class);
                if (ifd0Dir != null) {
                    Date date = ifd0Dir.getDate(ExifIFD0Directory.TAG_DATETIME);
                    if (date != null) {
                        capturedAt = date.toInstant();
                    }
                }
            }

            if (latitude == null && longitude == null && capturedAt == null) {
                return Optional.empty();
            }

            return Optional.of(new ExifData(latitude, longitude, capturedAt));
        } catch (Exception e) {
            log.debug("Could not extract EXIF metadata from image stream: {}", e.getMessage());
            return Optional.empty();
        }
    }
}

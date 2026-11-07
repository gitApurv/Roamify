package com.roamify.media.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.roamify.media.dto.ExifData;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ExifExtractionServiceTest {

    private ExifExtractionService exifExtractionService;

    @BeforeEach
    void setUp() {
        exifExtractionService = new ExifExtractionService();
    }

    @Test
    void extract_withGpsSample_returnsCoordinatesAndTimestamp() {
        InputStream sample = getClass().getResourceAsStream("/samples/sample-with-gps.jpg");
        assertThat(sample).isNotNull();

        Optional<ExifData> result = exifExtractionService.extract(sample);

        assertThat(result).isPresent();
        ExifData data = result.get();
        assertThat(data.hasCoordinates()).isTrue();
        assertThat(data.latitude()).isBetween(35.0, 36.0);
        assertThat(data.longitude()).isBetween(139.0, 140.0);
        assertThat(data.capturedAt()).isNotNull();
    }

    @Test
    void extract_withoutGpsSample_returnsEmptyOrNoCoordinates() {
        InputStream sample = getClass().getResourceAsStream("/samples/sample-without-gps.jpg");
        assertThat(sample).isNotNull();

        Optional<ExifData> result = exifExtractionService.extract(sample);

        assertThat(result.isEmpty() || !result.get().hasCoordinates()).isTrue();
    }

    @Test
    void extract_corruptedStream_returnsEmpty() {
        InputStream corrupted = new ByteArrayInputStream(new byte[]{0, 1, 2, 3});
        Optional<ExifData> result = exifExtractionService.extract(corrupted);

        assertThat(result).isEmpty();
    }
}

package com.roamify;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class RoamifyApplicationTests {

    @Test
    void contextLoads() {
        // Verifies Spring application context loads cleanly with Flyway migrations on H2 (Postgres mode)
    }
}

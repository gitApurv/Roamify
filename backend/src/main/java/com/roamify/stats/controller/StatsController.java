package com.roamify.stats.controller;

import com.roamify.security.UserContext;
import com.roamify.stats.dto.FootprintStatsResponse;
import com.roamify.stats.service.StatsService;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/stats")
public class StatsController {

    private final StatsService statsService;

    public StatsController(StatsService statsService) {
        this.statsService = statsService;
    }

    @GetMapping("/footprint")
    public ResponseEntity<FootprintStatsResponse> getFootprint() {
        UUID userId = UserContext.getCurrentUserId();
        return ResponseEntity.ok(statsService.getFootprint(userId));
    }
}

package com.roamify.trip.controller;

import com.roamify.security.UserContext;
import com.roamify.trip.dto.TripRequest;
import com.roamify.trip.dto.TripResponse;
import com.roamify.trip.entity.Trip;
import com.roamify.trip.service.TripService;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/trips")
public class TripController {

    private final TripService tripService;

    public TripController(TripService tripService) {
        this.tripService = tripService;
    }

    @PostMapping
    public ResponseEntity<?> createTrip(@RequestBody TripRequest request) {
        if (request.title() == null || request.title().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Trip title cannot be blank");
        }
        UUID userId = UserContext.getCurrentUserId();
        Trip created = tripService.createTrip(userId, request);
        return ResponseEntity.created(URI.create("/api/trips/" + created.getId()))
                .body(TripResponse.fromEntity(created));
    }

    @GetMapping
    public ResponseEntity<List<TripResponse>> listTrips() {
        UUID userId = UserContext.getCurrentUserId();
        List<TripResponse> trips = tripService.getTripsForUser(userId)
                .stream()
                .map(TripResponse::fromEntity)
                .toList();
        return ResponseEntity.ok(trips);
    }

    @GetMapping("/{id}")
    public ResponseEntity<TripResponse> getTrip(@PathVariable UUID id) {
        UUID userId = UserContext.getCurrentUserId();
        return tripService.getTripById(userId, id)
                .map(trip -> ResponseEntity.ok(TripResponse.fromEntity(trip)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTrip(@PathVariable UUID id) {
        UUID userId = UserContext.getCurrentUserId();
        boolean deleted = tripService.deleteTrip(userId, id);
        if (deleted) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}

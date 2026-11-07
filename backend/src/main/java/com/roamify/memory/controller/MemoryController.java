package com.roamify.memory.controller;

import com.roamify.memory.dto.CreateMemoryRequest;
import com.roamify.memory.dto.MemoryResponse;
import com.roamify.memory.dto.UpdateMemoryRequest;
import com.roamify.memory.service.MemoryService;
import com.roamify.security.UserContext;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/memories")
public class MemoryController {

    private final MemoryService memoryService;

    public MemoryController(MemoryService memoryService) {
        this.memoryService = memoryService;
    }

    @PostMapping(consumes = {MediaType.MULTIPART_FORM_DATA_VALUE})
    public ResponseEntity<?> createMemory(
            @ModelAttribute CreateMemoryRequest request,
            @RequestPart(value = "photo", required = false) MultipartFile photo) {
        if (request.title() == null || request.title().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Memory title cannot be blank");
        }
        UUID userId = UserContext.getCurrentUserId();
        try {
            MemoryResponse response = memoryService.createMemory(userId, request, photo);
            return ResponseEntity.created(URI.create("/api/memories/" + response.id())).body(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping
    public ResponseEntity<List<MemoryResponse>> listMemories(
            @RequestParam(value = "tripId", required = false) UUID tripId,
            @RequestParam(value = "standalone", required = false) Boolean standalone) {
        UUID userId = UserContext.getCurrentUserId();
        return ResponseEntity.ok(memoryService.listMemories(userId, tripId, standalone));
    }

    @GetMapping("/{id}")
    public ResponseEntity<MemoryResponse> getMemory(@PathVariable UUID id) {
        UUID userId = UserContext.getCurrentUserId();
        return memoryService
                .getMemoryById(userId, id)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateMemory(
            @PathVariable UUID id, @RequestBody UpdateMemoryRequest request) {
        UUID userId = UserContext.getCurrentUserId();
        try {
            return memoryService
                    .updateMemory(userId, id, request)
                    .map(ResponseEntity::ok)
                    .orElseGet(() -> ResponseEntity.notFound().build());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMemory(@PathVariable UUID id) {
        UUID userId = UserContext.getCurrentUserId();
        boolean deleted = memoryService.deleteMemory(userId, id);
        if (deleted) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}

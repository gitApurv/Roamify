package com.roamify.memory.repository;

import com.roamify.memory.entity.Memory;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface MemoryRepository extends JpaRepository<Memory, UUID> {

    List<Memory> findAllByUserIdOrderByVisitedAtAsc(UUID userId);

    List<Memory> findAllByUserIdAndTripIdOrderBySequenceOrderAscVisitedAtAsc(UUID userId, UUID tripId);

    List<Memory> findAllByUserIdAndTripIdIsNullOrderByVisitedAtAsc(UUID userId);

    Optional<Memory> findByIdAndUserId(UUID id, UUID userId);

    boolean existsByIdAndUserId(UUID id, UUID userId);

    void deleteByIdAndUserId(UUID id, UUID userId);
}

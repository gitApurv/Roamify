package com.roamify.memory.repository;

import com.roamify.memory.entity.MemoryPhoto;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface MemoryPhotoRepository extends JpaRepository<MemoryPhoto, UUID> {

    List<MemoryPhoto> findAllByMemoryIdOrderByCreatedAtAsc(UUID memoryId);

    void deleteAllByMemoryId(UUID memoryId);
}

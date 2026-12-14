package com.pantrypal.repository;
import com.pantrypal.model.WasteRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
public interface WasteRecordRepository extends JpaRepository<WasteRecord,Long> {
    List<WasteRecord> findAllByUser_Id(Long userId);
    Optional<WasteRecord> findByIdAndUser_Id(Long id, Long userId);
}

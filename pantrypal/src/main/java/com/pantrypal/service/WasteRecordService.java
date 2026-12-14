package com.pantrypal.service;
import com.pantrypal.model.*; import com.pantrypal.repository.*; import org.springframework.stereotype.Service; import org.springframework.transaction.annotation.Transactional; import java.time.LocalDate; import java.util.List;
@Service public class WasteRecordService { private final WasteRecordRepository wr; private final PantryItemRepository pr; public WasteRecordService(WasteRecordRepository w,PantryItemRepository p){wr=w;pr=p;}
 public List<WasteRecord> getAllWasteRecords(User u){return wr.findAllByUser_Id(u.getId());}
 @Transactional public WasteRecord markAsWasted(Long id,User u){PantryItem i=pr.findByIdAndUser_Id(id,u.getId()).orElseThrow(()->new RuntimeException("Pantry item not found")); WasteRecord record=new WasteRecord(i.getItemName(),i.getCategory(),i.getQuantity(),i.getUnit(),i.getExpiryDate(),LocalDate.now());record.setUser(u);WasteRecord saved=wr.save(record);pr.delete(i);return saved;}
}

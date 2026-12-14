package com.pantrypal.service;
import com.pantrypal.model.*; import com.pantrypal.repository.PantryItemRepository; import org.springframework.stereotype.Service; import java.util.List;
@Service public class PantryItemService {
 private final PantryItemRepository repository; public PantryItemService(PantryItemRepository r){repository=r;}
 public PantryItem addItem(PantryItem item, User user){item.setUser(user); return repository.save(item);}
 public List<PantryItem> getAllItems(User user){return repository.findAllByUser_Id(user.getId());}
 public void deleteItem(Long id,User user){repository.delete(repository.findByIdAndUser_Id(id,user.getId()).orElseThrow(()->new RuntimeException("Item not found")));}
 public PantryItem updateItem(Long id,PantryItem u,User user){PantryItem e=repository.findByIdAndUser_Id(id,user.getId()).orElseThrow(()->new RuntimeException("Item not found")); e.setItemName(u.getItemName());e.setCategory(u.getCategory());e.setQuantity(u.getQuantity());e.setUnit(u.getUnit());e.setPurchaseDate(u.getPurchaseDate());e.setExpiryDate(u.getExpiryDate());e.setOpened(u.isOpened());return repository.save(e);}
}

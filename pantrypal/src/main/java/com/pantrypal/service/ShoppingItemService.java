package com.pantrypal.service;
import com.pantrypal.model.*; import com.pantrypal.repository.ShoppingItemRepository; import org.springframework.stereotype.Service; import java.util.List;
@Service public class ShoppingItemService { private final ShoppingItemRepository r; public ShoppingItemService(ShoppingItemRepository r){this.r=r;}
 public List<ShoppingItem> getAllItems(User u){return r.findAllByUser_Id(u.getId());} public ShoppingItem addItem(ShoppingItem i,User u){i.setUser(u);return r.save(i);}
 public ShoppingItem updateItem(Long id,ShoppingItem v,User u){ShoppingItem i=owned(id,u);i.setItemName(v.getItemName());i.setQuantity(v.getQuantity());i.setUnit(v.getUnit());return r.save(i);}
 public ShoppingItem togglePurchased(Long id,User u){ShoppingItem i=owned(id,u);i.setPurchased(!i.isPurchased());return r.save(i);} public void deleteItem(Long id,User u){r.delete(owned(id,u));}
 private ShoppingItem owned(Long id,User u){return r.findByIdAndUser_Id(id,u.getId()).orElseThrow(()->new RuntimeException("Item not found"));}
}

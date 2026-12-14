package com.pantrypal.controller;
import com.pantrypal.model.*; import com.pantrypal.service.ShoppingItemService; import com.pantrypal.repository.UserRepository; import org.springframework.web.bind.annotation.*; import org.springframework.security.core.annotation.AuthenticationPrincipal; import org.springframework.security.core.userdetails.UserDetails; import java.util.List;
@RestController @RequestMapping("/api/shopping") @CrossOrigin(origins="http://localhost:5173") public class ShoppingItemController {private final ShoppingItemService s;private final UserRepository users;public ShoppingItemController(ShoppingItemService s,UserRepository u){this.s=s;users=u;}private User user(UserDetails d){return users.findByEmail(d.getUsername()).orElseThrow();}
@GetMapping public List<ShoppingItem> getAllItems(@AuthenticationPrincipal UserDetails d){return s.getAllItems(user(d));}
@PostMapping public ShoppingItem addItem(@RequestBody ShoppingItem i,@AuthenticationPrincipal UserDetails d){return s.addItem(i,user(d));}
@PutMapping("/{id}") public ShoppingItem updateItem(@PathVariable Long id,@RequestBody ShoppingItem i,@AuthenticationPrincipal UserDetails d){return s.updateItem(id,i,user(d));}
@PatchMapping("/{id}/toggle") public ShoppingItem togglePurchased(@PathVariable Long id,@AuthenticationPrincipal UserDetails d){return s.togglePurchased(id,user(d));}
@DeleteMapping("/{id}") public void deleteItem(@PathVariable Long id,@AuthenticationPrincipal UserDetails d){s.deleteItem(id,user(d));}}

package com.pantrypal.controller;
import com.pantrypal.model.*; import com.pantrypal.service.PantryItemService; import org.springframework.web.bind.annotation.*; import org.springframework.security.core.annotation.AuthenticationPrincipal; import org.springframework.security.core.userdetails.UserDetails; import com.pantrypal.repository.UserRepository; import java.util.List;
@RestController @RequestMapping("/api/pantry") @CrossOrigin(origins="http://localhost:5173") public class PantryItemController { private final PantryItemService service; private final UserRepository users; public PantryItemController(PantryItemService s,UserRepository u){service=s;users=u;} private User user(UserDetails d){return users.findByEmail(d.getUsername()).orElseThrow();}
@PostMapping public PantryItem addItem(@RequestBody PantryItem i,@AuthenticationPrincipal UserDetails d){return service.addItem(i,user(d));}
@GetMapping public List<PantryItem> getAllItems(@AuthenticationPrincipal UserDetails d){return service.getAllItems(user(d));}
@PutMapping("/{id}") public PantryItem updateItem(@PathVariable Long id,@RequestBody PantryItem i,@AuthenticationPrincipal UserDetails d){return service.updateItem(id,i,user(d));}
@DeleteMapping("/{id}") public String deleteItem(@PathVariable Long id,@AuthenticationPrincipal UserDetails d){service.deleteItem(id,user(d));return "Item deleted successfully";} }

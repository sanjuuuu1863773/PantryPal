package com.pantrypal.repository;
import com.pantrypal.model.ShoppingItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
public interface ShoppingItemRepository extends JpaRepository<ShoppingItem,Long> {
    List<ShoppingItem> findAllByUser_Id(Long userId);
    Optional<ShoppingItem> findByIdAndUser_Id(Long id, Long userId);
}

package com.pantrypal.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "waste_records")
public class WasteRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String itemName;
    private String category;
    private Double quantity;
    private String unit;
    private LocalDate expiryDate;
    private LocalDate wastedDate;

    @com.fasterxml.jackson.annotation.JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public WasteRecord() {
    }

    public WasteRecord(String itemName, String category,
            Double quantity, String unit,
            LocalDate expiryDate, LocalDate wastedDate) {
        this.itemName = itemName;
        this.category = category;
        this.quantity = quantity;
        this.unit = unit;
        this.expiryDate = expiryDate;
        this.wastedDate = wastedDate;
    }

    public Long getId() {
        return id;
    }

    public String getItemName() {
        return itemName;
    }

    public String getCategory() {
        return category;
    }

    public Double getQuantity() {
        return quantity;
    }

    public String getUnit() {
        return unit;
    }

    public LocalDate getExpiryDate() {
        return expiryDate;
    }

    public LocalDate getWastedDate() {
        return wastedDate;
    }
}
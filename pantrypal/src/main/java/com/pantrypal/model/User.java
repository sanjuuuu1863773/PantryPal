package com.pantrypal.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "app_users", uniqueConstraints = @UniqueConstraint(columnNames = "email"))
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false, unique = true, length = 190) private String email;
    @Column(nullable = false) private String password;
    @Column(nullable = false, length = 100) private String fullName;
    @Column(nullable = false) private LocalDateTime createdAt = LocalDateTime.now();
    public User() {}
    public User(String fullName, String email, String password) { this.fullName=fullName; this.email=email; this.password=password; }
    public Long getId(){return id;} public String getEmail(){return email;} public String getPassword(){return password;} public String getFullName(){return fullName;} public LocalDateTime getCreatedAt(){return createdAt;}
    public void setEmail(String v){email=v;} public void setPassword(String v){password=v;} public void setFullName(String v){fullName=v;}
}

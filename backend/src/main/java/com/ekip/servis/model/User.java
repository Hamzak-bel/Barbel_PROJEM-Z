package com.ekip.servis.model;

import java.util.Objects;

/** Shared, typed identity for a customer or a technician. */
public abstract class User {
    private final Long id;
    private final String fullName;
    private final String email;
    private final boolean active;

    protected User(Long id, String fullName, String email, boolean active) {
        if (id != null && id <= 0) throw new IllegalArgumentException("Kullanıcı kimliği geçersiz.");
        this.id = id;
        this.fullName = required(fullName, "Ad soyad");
        this.email = required(email, "E-posta");
        this.active = active;
    }

    public static User fromRole(Long id, String fullName, String email, boolean active, UserRole role) {
        Objects.requireNonNull(role, "Kullanıcı rolü gereklidir.");
        return switch (role) {
            case USER -> new Customer(id, fullName, email, active);
            case TECHNICIAN -> new Technician(id, fullName, email, active);
        };
    }

    public Long getId() { return id; }
    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public boolean isActive() { return active; }
    public abstract UserRole getRole();

    protected static String required(String value, String label) {
        if (value == null || value.isBlank()) throw new IllegalArgumentException(label + " alanı gerekli.");
        return value.trim();
    }
}

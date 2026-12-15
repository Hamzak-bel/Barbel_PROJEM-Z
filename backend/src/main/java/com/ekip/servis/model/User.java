package com.ekip.servis.model;

import java.time.Instant;
import java.util.Objects;

/**
 * Shared, typed identity for a customer, a technician or an administrator.
 *
 * <p>The role is not a field: it comes from the subclass ({@link Customer}, {@link Technician} or {@link Admin}),
 * so a user object can never claim a role its type does not have. Account data that only some
 * queries load (username, phone, creation date) is optional; a request listing that joins the
 * owner's name and e-mail does not need it.</p>
 */
public abstract class User {
    private final Long id;
    private final String fullName;
    private final String username;
    private final String email;
    private final String phone;
    private final boolean active;
    private final Instant createdAt;

    protected User(Long id, String fullName, String email, boolean active) {
        this(id, fullName, null, email, null, active, null);
    }

    protected User(Long id, String fullName, String username, String email, String phone, boolean active,
                   Instant createdAt) {
        if (id != null && id <= 0) throw new IllegalArgumentException("Kullanıcı kimliği geçersiz.");
        this.id = id;
        this.fullName = required(fullName, "Ad soyad");
        this.username = optional(username);
        this.email = required(email, "E-posta");
        this.phone = optional(phone);
        this.active = active;
        this.createdAt = createdAt;
    }

    public static User fromRole(Long id, String fullName, String email, boolean active, UserRole role) {
        return fromRole(id, fullName, null, email, null, active, null, role);
    }

    /** Factory used by the DAO layer: the stored role picks the subclass. */
    public static User fromRole(Long id, String fullName, String username, String email, String phone,
                                boolean active, Instant createdAt, UserRole role) {
        Objects.requireNonNull(role, "Kullanıcı rolü gereklidir.");
        return switch (role) {
            case USER -> new Customer(id, fullName, username, email, phone, active, createdAt);
            case TECHNICIAN -> new Technician(id, fullName, username, email, phone, active, createdAt);
            case ADMIN -> new Admin(id, fullName, username, email, phone, active, createdAt);
        };
    }

    public Long getId() { return id; }
    public String getFullName() { return fullName; }
    public String getUsername() { return username; }
    public String getEmail() { return email; }
    public String getPhone() { return phone; }
    public boolean isActive() { return active; }
    public Instant getCreatedAt() { return createdAt; }
    public abstract UserRole getRole();

    /** Account label shown in the profile; each subclass names its own kind of account. */
    public abstract String getAccountLabel();

    protected static String required(String value, String label) {
        if (value == null || value.isBlank()) throw new IllegalArgumentException(label + " alanı gerekli.");
        return value.trim();
    }

    private static String optional(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}

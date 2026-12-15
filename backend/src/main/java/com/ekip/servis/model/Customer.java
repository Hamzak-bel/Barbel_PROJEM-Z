package com.ekip.servis.model;

import java.time.Instant;

public final class Customer extends User {
    public Customer(Long id, String fullName, String email, boolean active) {
        super(id, fullName, email, active);
    }

    public Customer(Long id, String fullName, String username, String email, String phone, boolean active,
                    Instant createdAt) {
        super(id, fullName, username, email, phone, active, createdAt);
    }

    @Override
    public UserRole getRole() { return UserRole.USER; }

    @Override
    public String getAccountLabel() { return "Müşteri hesabı"; }
}

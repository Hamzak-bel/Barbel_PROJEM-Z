package com.ekip.servis.model;

import java.time.Instant;

public final class Technician extends User {
    public Technician(Long id, String fullName, String email, boolean active) {
        super(id, fullName, email, active);
    }

    public Technician(Long id, String fullName, String username, String email, String phone, boolean active,
                      Instant createdAt) {
        super(id, fullName, username, email, phone, active, createdAt);
    }

    @Override
    public UserRole getRole() { return UserRole.TECHNICIAN; }

    @Override
    public String getAccountLabel() { return "Teknisyen hesabı"; }
}

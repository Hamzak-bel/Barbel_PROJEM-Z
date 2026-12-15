package com.ekip.servis.model;

import java.time.Instant;

/**
 * A system administrator. Manages accounts, technicians and assignments; does not repair devices or
 * own devices, so it is a separate subclass rather than a flag on Customer or Technician.
 */
public final class Admin extends User {
    public Admin(Long id, String fullName, String email, boolean active) {
        super(id, fullName, email, active);
    }

    public Admin(Long id, String fullName, String username, String email, String phone, boolean active,
                 Instant createdAt) {
        super(id, fullName, username, email, phone, active, createdAt);
    }

    @Override
    public UserRole getRole() { return UserRole.ADMIN; }

    @Override
    public String getAccountLabel() { return "Yönetici hesabı"; }
}

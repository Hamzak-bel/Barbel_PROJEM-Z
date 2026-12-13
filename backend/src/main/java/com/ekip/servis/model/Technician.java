package com.ekip.servis.model;

public final class Technician extends User {
    public Technician(Long id, String fullName, String email, boolean active) {
        super(id, fullName, email, active);
    }

    @Override
    public UserRole getRole() { return UserRole.TECHNICIAN; }
}

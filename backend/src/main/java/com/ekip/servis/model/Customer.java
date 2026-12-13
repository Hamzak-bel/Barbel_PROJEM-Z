package com.ekip.servis.model;

public final class Customer extends User {
    public Customer(Long id, String fullName, String email, boolean active) {
        super(id, fullName, email, active);
    }

    @Override
    public UserRole getRole() { return UserRole.USER; }
}

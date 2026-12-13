package com.ekip.servis.model;

public enum UserRole {
    USER, TECHNICIAN;

    public static UserRole fromDatabase(String value) {
        if (value == null || value.isBlank()) throw new IllegalArgumentException("Kullanıcı rolü veritabanında boş.");
        try {
            return valueOf(value);
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Veritabanında tanınmayan kullanıcı rolü.", ex);
        }
    }
}

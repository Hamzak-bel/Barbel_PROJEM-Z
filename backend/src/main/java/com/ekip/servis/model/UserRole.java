package com.ekip.servis.model;

/** The three account roles. A visitor without a session has no role and no database row. */
public enum UserRole {
    USER, TECHNICIAN, ADMIN;

    public static UserRole fromDatabase(String value) {
        if (value == null || value.isBlank()) throw new IllegalArgumentException("Kullanıcı rolü veritabanında boş.");
        try {
            return valueOf(value);
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Veritabanında tanınmayan kullanıcı rolü.", ex);
        }
    }
}

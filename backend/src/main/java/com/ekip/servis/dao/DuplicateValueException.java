package com.ekip.servis.dao;

/**
 * Thrown by a DAO when the database rejects a row because a UNIQUE column already holds the value.
 * The database constraint is the real guarantee: two simultaneous sign-ups with the same username
 * both pass the service's pre-check, but only one INSERT can succeed.
 */
public class DuplicateValueException extends RuntimeException {
    private final String field;

    public DuplicateValueException(String field, Throwable cause) {
        super("Duplicate value for " + field, cause);
        this.field = field;
    }

    /** The account field whose UNIQUE constraint failed, such as {@code username} or {@code email}. */
    public String getField() { return field; }
}

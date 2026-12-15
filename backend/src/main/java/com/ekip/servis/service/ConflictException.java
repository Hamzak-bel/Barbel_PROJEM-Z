package com.ekip.servis.service;

/**
 * The request is valid but conflicts with the current state of the data, for example deactivating a
 * technician who still has open work, or the last active administrator (HTTP 409).
 */
public class ConflictException extends RuntimeException {
    public ConflictException(String message) {
        super(message);
    }
}

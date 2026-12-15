package com.ekip.servis.service;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * One or more account fields are invalid. Carries a message per field so the form can show each
 * error under its own input. Extends IllegalArgumentException, so code that only knows the
 * general "bad input" case still treats it as HTTP 400.
 */
public class AccountValidationException extends IllegalArgumentException {
    private final Map<String, String> fieldErrors;

    public AccountValidationException(Map<String, String> fieldErrors) {
        super(fieldErrors.values().iterator().next());
        this.fieldErrors = Collections.unmodifiableMap(new LinkedHashMap<>(fieldErrors));
    }

    public AccountValidationException(String field, String message) {
        this(Map.of(field, message));
    }

    public Map<String, String> getFieldErrors() { return fieldErrors; }

    /** The value is already used by another account (HTTP 409). */
    public static final class Conflict extends AccountValidationException {
        public Conflict(String field, String message) { super(field, message); }
        public Conflict(Map<String, String> fieldErrors) { super(fieldErrors); }
    }
}

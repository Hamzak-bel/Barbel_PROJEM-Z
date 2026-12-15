package com.ekip.servis.service;

/**
 * Sign-in failed or the session is no longer valid (HTTP 401). The message never says whether the
 * account exists.
 */
public class AuthenticationException extends SecurityException {
    public AuthenticationException(String message) { super(message); }
}

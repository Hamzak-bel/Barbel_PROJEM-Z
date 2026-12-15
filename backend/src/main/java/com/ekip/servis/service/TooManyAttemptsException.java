package com.ekip.servis.service;

/** Too many attempts in a short time (HTTP 429). The block is temporary; it never locks an account for good. */
public class TooManyAttemptsException extends RuntimeException {
    private final long retryAfterSeconds;

    public TooManyAttemptsException(long retryAfterSeconds) {
        super("Çok fazla deneme yapıldı. Lütfen " + describe(retryAfterSeconds) + " sonra tekrar deneyin.");
        this.retryAfterSeconds = retryAfterSeconds;
    }

    public long getRetryAfterSeconds() { return retryAfterSeconds; }

    private static String describe(long seconds) {
        return seconds < 60 ? seconds + " saniye" : ((seconds + 59) / 60) + " dakika";
    }
}

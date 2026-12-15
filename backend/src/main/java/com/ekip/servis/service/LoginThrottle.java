package com.ekip.servis.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory limiter for repeated attempts (wrong passwords, sign-ups) per key, such as
 * "login:ali" or "ip:127.0.0.1".
 *
 * <p>After {@code allowed} failures inside {@code window} the key is blocked for {@code firstBlock};
 * each further failure doubles the block up to {@code longestBlock}. A success clears the key and
 * the counters expire on their own, so an account is never locked permanently; an attacker who
 * guesses wrong can only delay sign-ins for a few minutes.</p>
 *
 * <p>Counters live in this JVM and reset when Tomcat restarts, which is enough for one local server.</p>
 */
public final class LoginThrottle {
    private final Clock clock;
    private final int allowed;
    private final Duration window;
    private final Duration firstBlock;
    private final Duration longestBlock;
    private final Map<String, Entry> entries = new ConcurrentHashMap<>();

    private record Entry(int failures, Instant firstFailure, Instant blockedUntil) { }

    public LoginThrottle(Clock clock, int allowed, Duration window, Duration firstBlock, Duration longestBlock) {
        if (allowed < 1) throw new IllegalArgumentException("allowed must be positive");
        this.clock = clock;
        this.allowed = allowed;
        this.window = window;
        this.firstBlock = firstBlock;
        this.longestBlock = longestBlock;
    }

    /** Sign-in defaults: 5 wrong tries in 15 minutes, then 30 s, 1 min, 2 min … up to 15 min. */
    public static LoginThrottle forSignIn() {
        return new LoginThrottle(Clock.systemUTC(), 5, Duration.ofMinutes(15), Duration.ofSeconds(30), Duration.ofMinutes(15));
    }

    /** Throws when the key is currently blocked. */
    public void check(String key) {
        Entry entry = entries.get(key);
        if (entry == null || entry.blockedUntil() == null) return;
        Instant now = clock.instant();
        if (now.isBefore(entry.blockedUntil()))
            throw new TooManyAttemptsException(Math.max(1, Duration.between(now, entry.blockedUntil()).toSeconds()));
    }

    public void failure(String key) {
        Instant now = clock.instant();
        if (entries.size() > 10_000) entries.values().removeIf(entry -> expired(entry, now));
        entries.compute(key, (ignored, entry) -> {
            if (entry == null || expired(entry, now)) entry = new Entry(0, now, null);
            int failures = entry.failures() + 1;
            Instant blockedUntil = entry.blockedUntil();
            if (failures >= allowed) {
                long factor = 1L << Math.min(20, failures - allowed);
                Duration block = firstBlock.multipliedBy(factor);
                if (block.compareTo(longestBlock) > 0) block = longestBlock;
                blockedUntil = now.plus(block);
            }
            return new Entry(failures, entry.firstFailure(), blockedUntil);
        });
    }

    public void success(String key) {
        entries.remove(key);
    }

    private boolean expired(Entry entry, Instant now) {
        Instant end = entry.firstFailure().plus(window);
        if (entry.blockedUntil() != null && entry.blockedUntil().isAfter(end)) end = entry.blockedUntil();
        return !now.isBefore(end);
    }
}

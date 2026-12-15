package com.ekip.servis.service;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.junit.jupiter.api.Assertions.*;

class LoginThrottleTest {
    /** A clock the test moves by hand. */
    static final class ManualClock extends Clock {
        Instant now = Instant.parse("2026-12-14T10:00:00Z");
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
        void advance(Duration duration) { now = now.plus(duration); }
    }

    private final ManualClock clock = new ManualClock();
    private final LoginThrottle throttle = new LoginThrottle(clock, 5, Duration.ofMinutes(15),
            Duration.ofSeconds(30), Duration.ofMinutes(15));

    @Test
    void blocksAfterTheAllowedFailuresAndThenReleases() {
        for (int i = 0; i < 4; i++) { throttle.failure("login:ali"); throttle.check("login:ali"); }
        throttle.failure("login:ali");
        var blocked = assertThrows(TooManyAttemptsException.class, () -> throttle.check("login:ali"));
        assertEquals(30, blocked.getRetryAfterSeconds());
        throttle.check("login:veli");   // other keys are not affected
        clock.advance(Duration.ofSeconds(31));
        throttle.check("login:ali");
    }

    @Test
    void blocksGrowButNeverBecomePermanent() {
        for (int i = 0; i < 12; i++) throttle.failure("login:ali");
        var blocked = assertThrows(TooManyAttemptsException.class, () -> throttle.check("login:ali"));
        assertEquals(15 * 60, blocked.getRetryAfterSeconds(), "capped at the longest block");
        clock.advance(Duration.ofMinutes(16));
        throttle.check("login:ali");
        throttle.failure("login:ali");
        throttle.check("login:ali");   // the counter started again after expiry
    }

    @Test
    void successClearsTheKey() {
        for (int i = 0; i < 4; i++) throttle.failure("login:ali");
        throttle.success("login:ali");
        for (int i = 0; i < 4; i++) throttle.failure("login:ali");
        throttle.check("login:ali");
    }
}

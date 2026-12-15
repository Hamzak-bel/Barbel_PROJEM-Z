package com.ekip.servis.util;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * Password storage with PBKDF2-HMAC-SHA256 from the Java standard library.
 *
 * <p>Stored format: {@code pbkdf2$<iterations>$<salt>$<hash>} (Base64). The iteration count is part
 * of the value, so older hashes keep verifying after the work factor is raised; {@link #needsRehash}
 * tells the caller to replace them on the next successful sign-in. Every hash has its own 16-byte
 * salt from {@link SecureRandom} and hashes are compared in constant time.</p>
 */
public final class PasswordHasher {
    /** OWASP's current recommendation for PBKDF2-HMAC-SHA256. */
    public static final int ITERATIONS = 600_000;
    private static final String SCHEME = "pbkdf2";
    private static final SecureRandom RANDOM = new SecureRandom();
    /** Verified against when no account matches, so a wrong username costs the same time as a wrong password. */
    private static final String DUMMY = hash("barbel-timing-equaliser");

    private PasswordHasher() { }

    public static String hash(String password) {
        byte[] salt = new byte[16];
        RANDOM.nextBytes(salt);
        byte[] derived = derive(password, salt, ITERATIONS);
        return SCHEME + "$" + ITERATIONS + "$" + Base64.getEncoder().encodeToString(salt) + "$"
                + Base64.getEncoder().encodeToString(derived);
    }

    public static boolean verify(String password, String stored) {
        if (password == null || stored == null) return false;
        try {
            String[] parts = stored.split("\\$");
            if (parts.length != 4 || !parts[0].equals(SCHEME)) return false;
            int iterations = Integer.parseInt(parts[1]);
            if (iterations < 1 || iterations > 10_000_000) return false;
            byte[] expected = Base64.getDecoder().decode(parts[3]);
            byte[] actual = derive(password, Base64.getDecoder().decode(parts[2]), iterations);
            return MessageDigest.isEqual(expected, actual);
        } catch (RuntimeException ex) {
            return false;
        }
    }

    /** Spends the same work as a real check; used when the account does not exist. */
    public static void verifyDummy(String password) {
        verify(password == null ? "" : password, DUMMY);
    }

    /** True when the stored hash uses fewer iterations than the current setting. */
    public static boolean needsRehash(String stored) {
        try {
            String[] parts = stored.split("\\$");
            return parts.length != 4 || !parts[0].equals(SCHEME) || Integer.parseInt(parts[1]) < ITERATIONS;
        } catch (RuntimeException ex) {
            return true;
        }
    }

    private static byte[] derive(String password, byte[] salt, int iterations) {
        PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, iterations, 256);
        try {
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        } catch (Exception ex) {
            throw new IllegalStateException("Password hashing is unavailable", ex);
        } finally {
            spec.clearPassword();
        }
    }
}

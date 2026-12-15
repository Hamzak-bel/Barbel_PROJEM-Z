package com.ekip.servis.util;

import org.junit.jupiter.api.Test;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.SecureRandom;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.*;

class PasswordHasherTest {
    @Test
    void hashesAreSaltedVersionedAndVerifiable() {
        long start = System.nanoTime();
        String first = PasswordHasher.hash("bir uzun parola cümlesi");
        long millis = (System.nanoTime() - start) / 1_000_000;
        String second = PasswordHasher.hash("bir uzun parola cümlesi");
        assertNotEquals(first, second, "each hash has its own salt");
        assertTrue(first.startsWith("pbkdf2$" + PasswordHasher.ITERATIONS + "$"));
        assertFalse(first.contains("parola"));
        assertTrue(PasswordHasher.verify("bir uzun parola cümlesi", first));
        assertFalse(PasswordHasher.verify("bir uzun parola cümlesİ", first));
        assertFalse(PasswordHasher.needsRehash(first));
        System.out.println("PBKDF2 " + PasswordHasher.ITERATIONS + " iterations: " + millis + " ms");
    }

    @Test
    void olderHashesStillVerifyAndAreMarkedForRehash() throws Exception {
        // Same format the application wrote before the work factor was raised (210 000 iterations).
        byte[] salt = new byte[16];
        new SecureRandom().nextBytes(salt);
        var spec = new PBEKeySpec("HashTest-27!".toCharArray(), salt, 210_000, 256);
        byte[] hash = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        String legacy = "pbkdf2$210000$" + Base64.getEncoder().encodeToString(salt) + "$" + Base64.getEncoder().encodeToString(hash);
        assertTrue(PasswordHasher.verify("HashTest-27!", legacy));
        assertTrue(PasswordHasher.needsRehash(legacy));
    }

    @Test
    void malformedValuesNeverVerify() {
        for (String stored : new String[]{null, "", "plain", "md5$abc", "pbkdf2$x$y$z", "pbkdf2$99999999999$AA==$AA=="}) {
            assertFalse(PasswordHasher.verify("anything", stored));
        }
        assertFalse(PasswordHasher.verify(null, PasswordHasher.hash("abcdefghijkl")));
    }
}

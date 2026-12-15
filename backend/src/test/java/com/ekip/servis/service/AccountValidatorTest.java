package com.ekip.servis.service;

import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class AccountValidatorTest {
    private final Map<String, String> errors = new HashMap<>();

    @Test
    void usernamesAreTrimmedLowerCasedAndLimited() {
        assertEquals("ali.veli_42", AccountValidator.username("  Ali.Veli_42 ", errors));
        assertTrue(errors.isEmpty());
        for (String bad : new String[]{"", "ab", "a".repeat(25), "ali veli", "ali@veli", "çağrı", "ali-veli", ".ali", "ali.", "a..b"}) {
            errors.clear();
            assertNull(AccountValidator.username(bad, errors), bad);
            assertTrue(errors.containsKey("username"), bad);
        }
        errors.clear();
        assertEquals("abc", AccountValidator.username("ABC", errors));
        assertEquals("a".repeat(24), AccountValidator.username("a".repeat(24), errors));
    }

    @Test
    void emailsAreNormalisedAndChecked() {
        assertEquals("ali.veli@barbel.com", AccountValidator.email("  Ali.Veli@BARBEL.com ", errors));
        assertEquals("kullanici@servis.local", AccountValidator.email("kullanici@servis.local", errors));
        assertTrue(errors.isEmpty());
        for (String bad : new String[]{"", "ali", "ali@", "@barbel.com", "ali@barbel", "ali..veli@barbel.com", "ali veli@barbel.com",
                "a@b@c.com", "x".repeat(65) + "@barbel.com"}) {
            errors.clear();
            assertNull(AccountValidator.email(bad, errors), bad);
        }
    }

    @Test
    void phonesAreOptionalAndStoredAsE164() {
        assertNull(AccountValidator.phone("   ", errors));
        assertEquals("+905321234567", AccountValidator.phone("0532 123 45 67", errors));
        assertEquals("+905321234567", AccountValidator.phone("532-123-4567", errors));
        assertEquals("+905321234567", AccountValidator.phone("+90 (532) 123 45 67", errors));
        assertEquals("+902121234567", AccountValidator.phone("0212 123 45 67", errors));
        assertEquals("+4915112345678", AccountValidator.phone("+49 151 12345678", errors));
        assertEquals("+4915112345678", AccountValidator.phone("0049 151 12345678", errors));
        assertTrue(errors.isEmpty());
        for (String bad : new String[]{"123", "0532 123 45", "+90 132 123 45 67", "abc", "+0123456789", "+1234567890123456"}) {
            errors.clear();
            assertNull(AccountValidator.phone(bad, errors), bad);
            assertTrue(errors.containsKey("phone"), bad);
        }
    }

    @Test
    void passwordsNeedLengthNotCharacterClasses() {
        assertNotNull(AccountValidator.password("correct horse battery", "password", errors));
        assertNotNull(AccountValidator.password("ŞifreÇokGüçlü!!", "password", errors));
        assertNotNull(AccountValidator.password("x".repeat(30) + "yzw" + " ".repeat(60), "password", errors));
        assertTrue(errors.isEmpty());
        String max = "abcd".repeat(32);
        assertEquals(max, AccountValidator.password(max, "password", errors), "128 characters are kept in full");
        for (String bad : new String[]{"", "short pass1", "a".repeat(129), "            ", "aaaaaaaaaaaaaa"}) {
            errors.clear();
            assertNull(AccountValidator.password(bad, "password", errors), bad);
        }
        errors.clear();
        assertNull(AccountValidator.password("mehmet_yilmaz2026", "password", errors, "mehmet_yilmaz"));
        AccountValidator.confirmation("bir iki üç dört", "bir iki üç dorT", "passwordConfirm", errors);
        assertEquals("Şifreler eşleşmiyor.", errors.get("passwordConfirm"));
    }

    @Test
    void fullNamesCollapseSpaces() {
        assertEquals("Ayşe Nur Yılmaz", AccountValidator.fullName("  Ayşe   Nur Yılmaz ", errors));
        assertNull(AccountValidator.fullName(" ", errors));
        assertNull(AccountValidator.fullName("A", new HashMap<>()));
    }
}

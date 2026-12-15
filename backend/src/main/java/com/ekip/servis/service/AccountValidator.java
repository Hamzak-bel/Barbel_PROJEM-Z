package com.ekip.servis.service;

import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Account rules in one place, shared by sign-up, profile editing, password changes and the
 * technician CLI. Each method returns the normalised value (trimmed, lower-cased where the rule
 * says so) or records a message under the field name in {@code errors} and returns null.
 *
 * <p>The React forms repeat these rules only to answer quickly; the server always checks again.</p>
 */
public final class AccountValidator {
    public static final int USERNAME_MIN = 3;
    public static final int USERNAME_MAX = 24;
    public static final int PASSWORD_MIN = 12;
    /** Long passphrases are welcome; the cap only stops absurd inputs. Longer values are rejected, never cut. */
    public static final int PASSWORD_MAX = 128;

    private static final Pattern USERNAME = Pattern.compile("[a-z0-9._]+");
    private static final Pattern EMAIL = Pattern.compile(
            "[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*"
                    + "@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?");
    private static final Pattern PHONE_SEPARATORS = Pattern.compile("[\\s().\\-/]");
    private static final Pattern DIGITS = Pattern.compile("[0-9]+");

    private AccountValidator() { }

    public static String fullName(String raw, Map<String, String> errors) {
        String value = raw == null ? "" : raw.strip().replaceAll("\\s+", " ");
        if (value.isEmpty()) return fail(errors, "fullName", "Ad soyad gerekli.");
        if (value.codePointCount(0, value.length()) < 2) return fail(errors, "fullName", "Ad soyad en az 2 karakter olmalı.");
        if (value.length() > 120) return fail(errors, "fullName", "Ad soyad en fazla 120 karakter olabilir.");
        if (value.chars().anyMatch(Character::isISOControl)) return fail(errors, "fullName", "Ad soyad geçersiz karakter içeriyor.");
        return value;
    }

    /**
     * 3–24 characters: English letters, digits, underscore and dot. Stored in lower case, so the
     * check for an existing username is case-insensitive. No '@', so a username can never look like
     * an e-mail address at sign-in.
     */
    public static String username(String raw, Map<String, String> errors) {
        String value = raw == null ? "" : raw.strip();
        if (value.isEmpty()) return fail(errors, "username", "Kullanıcı adı gerekli.");
        if (value.chars().anyMatch(Character::isWhitespace)) return fail(errors, "username", "Kullanıcı adı boşluk içeremez.");
        if (value.indexOf('@') >= 0) return fail(errors, "username", "Kullanıcı adı @ işareti içeremez.");
        value = value.toLowerCase(Locale.ROOT);
        if (value.length() < USERNAME_MIN || value.length() > USERNAME_MAX)
            return fail(errors, "username", "Kullanıcı adı " + USERNAME_MIN + "–" + USERNAME_MAX + " karakter olmalı.");
        if (!USERNAME.matcher(value).matches())
            return fail(errors, "username", "Kullanıcı adında yalnızca İngilizce harf, rakam, alt çizgi (_) ve nokta (.) kullanılabilir.");
        if (value.startsWith(".") || value.endsWith(".") || value.contains(".."))
            return fail(errors, "username", "Nokta kullanıcı adının başında, sonunda veya art arda olamaz.");
        return value;
    }

    public static String email(String raw, Map<String, String> errors) {
        String value = raw == null ? "" : raw.strip().toLowerCase(Locale.ROOT);
        if (value.isEmpty()) return fail(errors, "email", "E-posta adresi gerekli.");
        int at = value.lastIndexOf('@');
        if (value.length() > 254 || at < 1 || at > 64 || !EMAIL.matcher(value).matches())
            return fail(errors, "email", "Geçerli bir e-posta adresi girin (ör. ad@alanadi.com).");
        return value;
    }

    /**
     * Optional. Returns null for an empty value. Accepts Turkish numbers written as 05xx…, 5xx…,
     * 90…, +90… and international numbers in +&lt;country code&gt; form; returns E.164 (+905321234567).
     */
    public static String phone(String raw, Map<String, String> errors) {
        if (raw == null || raw.isBlank()) return null;
        String value = PHONE_SEPARATORS.matcher(raw.strip()).replaceAll("");
        boolean plus = value.startsWith("+");
        if (value.startsWith("00")) { value = value.substring(2); plus = true; }
        else if (plus) value = value.substring(1);
        if (!DIGITS.matcher(value).matches()) return fail(errors, "phone", "Telefon numarası yalnızca rakam, boşluk, +, -, ( ) içerebilir.");
        if (!plus) {
            if (value.length() == 11 && value.startsWith("0")) value = "90" + value.substring(1);
            else if (value.length() == 10 && !value.startsWith("0")) value = "90" + value;
            else if (!(value.length() == 12 && value.startsWith("90")))
                return fail(errors, "phone", "Türkiye numarasını 05xx xxx xx xx biçiminde, yabancı numarayı + ve ülke koduyla girin.");
        }
        if (value.startsWith("90")) {
            if (value.length() != 12 || "234589".indexOf(value.charAt(2)) < 0)
                return fail(errors, "phone", "Türkiye numarası alan koduyla birlikte 10 haneli olmalı (ör. 0532 123 45 67).");
        } else if (value.length() < 8 || value.length() > 15 || value.startsWith("0")) {
            return fail(errors, "phone", "Uluslararası numara + ve ülke koduyla 8–15 haneli olmalı.");
        }
        return "+" + value;
    }

    /**
     * At least 12 and at most 128 characters; spaces and every symbol are allowed. No forced mix of
     * character classes: length matters more, and arbitrary rules push people to predictable patterns.
     */
    public static String password(String raw, String field, Map<String, String> errors, String... personal) {
        if (raw == null || raw.isEmpty()) return fail(errors, field, "Şifre gerekli.");
        int length = raw.codePointCount(0, raw.length());
        if (length < PASSWORD_MIN) return fail(errors, field, "Şifre en az " + PASSWORD_MIN + " karakter olmalı.");
        if (length > PASSWORD_MAX) return fail(errors, field, "Şifre en fazla " + PASSWORD_MAX + " karakter olabilir.");
        if (raw.isBlank()) return fail(errors, field, "Şifre yalnızca boşluklardan oluşamaz.");
        if (raw.codePoints().distinct().count() < 4) return fail(errors, field, "Şifre çok tekrarlı; farklı karakterler kullanın.");
        String lower = raw.toLowerCase(Locale.ROOT);
        for (String value : personal) {
            if (value != null && value.length() >= 4 && lower.contains(value.toLowerCase(Locale.ROOT)))
                return fail(errors, field, "Şifre kullanıcı adınızı veya e-posta adresinizi içermemeli.");
        }
        return raw;
    }

    public static void confirmation(String password, String confirmation, String field, Map<String, String> errors) {
        if (confirmation == null || confirmation.isEmpty()) fail(errors, field, "Şifre tekrarı gerekli.");
        else if (password != null && !password.equals(confirmation)) fail(errors, field, "Şifreler eşleşmiyor.");
    }

    private static String fail(Map<String, String> errors, String field, String message) {
        errors.putIfAbsent(field, message);
        return null;
    }
}

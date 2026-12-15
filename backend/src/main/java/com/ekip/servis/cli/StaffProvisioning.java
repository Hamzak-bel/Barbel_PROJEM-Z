package com.ekip.servis.cli;

import com.ekip.servis.model.User;
import com.ekip.servis.model.UserRole;
import com.ekip.servis.service.AccountService;
import com.ekip.servis.service.AccountValidationException;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.Objects;

/**
 * Asks for a new staff member's details (technician or administrator) and creates the account through
 * {@link AccountService}, so the CLI uses exactly the same validation, uniqueness checks and password
 * hashing as sign-up. The questions go through {@link Prompt}, which lets tests answer them without a terminal.
 */
public final class StaffProvisioning {
    /** Where the questions are asked. Passwords are read without echo and come back as char arrays. */
    public interface Prompt {
        String line(String label);
        char[] secret(String label);
        void say(String message);
    }

    private final AccountService accounts;
    private final Prompt prompt;
    private final UserRole role;

    public StaffProvisioning(AccountService accounts, Prompt prompt, UserRole role) {
        if (role != UserRole.TECHNICIAN && role != UserRole.ADMIN)
            throw new IllegalArgumentException("Bu araç yalnızca teknisyen veya yönetici hesabı açar.");
        this.accounts = Objects.requireNonNull(accounts);
        this.prompt = Objects.requireNonNull(prompt);
        this.role = role;
    }

    /** Returns the created account, or null when the operator cancels at the confirmation. */
    public User run() throws SQLException, IOException {
        String kind = role == UserRole.ADMIN ? "yönetici" : "teknisyen";
        prompt.say("BARBEL · Yeni " + kind + " hesabı");
        prompt.say("Bu araç yalnızca " + role.name() + " rolünde YENİ bir hesap açar; mevcut hesapları değiştirmez.");
        String fullName = prompt.line("Ad soyad");
        String username = prompt.line("Kullanıcı adı");
        String email = prompt.line("E-posta");
        String phone = prompt.line("Telefon (isteğe bağlı, boş bırakılabilir)");
        char[] password = prompt.secret("Şifre (en az 12 karakter)");
        char[] confirm = prompt.secret("Şifre tekrarı");
        try {
            String answer = prompt.line("Hesap " + (username == null ? "" : username.strip()) + " " + kind + " olarak oluşturulsun mu? (evet/hayır)");
            if (answer == null || !answer.strip().equalsIgnoreCase("evet")) {
                prompt.say("İşlem iptal edildi; hesap oluşturulmadı.");
                return null;
            }
            var input = new AccountService.Registration(fullName, username, email, phone, new String(password), new String(confirm));
            User created = role == UserRole.ADMIN ? accounts.provisionAdmin(input) : accounts.provisionTechnician(input);
            prompt.say("Hesap oluşturuldu (" + kind + "): " + created.getUsername() + " (" + created.getEmail() + ")");
            return created;
        } catch (AccountValidationException invalid) {
            invalid.getFieldErrors().forEach((field, message) -> prompt.say(" - " + label(field) + ": " + message));
            throw invalid;
        } finally {
            Arrays.fill(password, '\0');
            Arrays.fill(confirm, '\0');
        }
    }

    private static String label(String field) {
        return switch (field) {
            case "fullName" -> "Ad soyad";
            case "username" -> "Kullanıcı adı";
            case "email" -> "E-posta";
            case "phone" -> "Telefon";
            case "password" -> "Şifre";
            case "passwordConfirm" -> "Şifre tekrarı";
            default -> field;
        };
    }
}

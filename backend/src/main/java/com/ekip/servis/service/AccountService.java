package com.ekip.servis.service;

import com.ekip.servis.dao.DuplicateValueException;
import com.ekip.servis.dao.UserDao;
import com.ekip.servis.model.User;
import com.ekip.servis.model.UserRole;
import com.ekip.servis.util.PasswordHasher;

import java.io.IOException;
import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

/**
 * Account use cases: sign-up, sign-in, profile changes and password changes.
 *
 * <p>The role of a new account is decided here, by the method that is called, and never read from
 * the request: {@link #register} always creates a customer ({@code USER}), and only the local
 * technician CLI and the administrator panel call {@link #provisionTechnician}, and only the local
 * CLI calls {@link #provisionAdmin}. Profile updates keep the role stored in the
 * database.</p>
 */
public final class AccountService {
    static final String SIGN_IN_FAILED = "Kullanıcı adı/e-posta veya şifre hatalı.";
    static final String SESSION_ENDED = "Oturumunuz sona erdi. Lütfen yeniden giriş yapın.";

    private final UserDao users;
    private final LoginThrottle accountAttempts;
    private final LoginThrottle clientAttempts;

    public AccountService(UserDao users, LoginThrottle accountAttempts, LoginThrottle clientAttempts) {
        this.users = Objects.requireNonNull(users);
        this.accountAttempts = Objects.requireNonNull(accountAttempts);
        this.clientAttempts = Objects.requireNonNull(clientAttempts);
    }

    /** Values typed in the sign-up form or the technician CLI. */
    public record Registration(String fullName, String username, String email, String phone,
                               String password, String passwordConfirm) {
        @Override public String toString() { return "Registration[" + username + "]"; }
    }

    /** Values of the profile form; the current password is needed only to change the username or e-mail. */
    public record ProfileChange(String fullName, String username, String email, String phone, String currentPassword) {
        @Override public String toString() { return "ProfileChange[" + username + "]"; }
    }

    /** A verified sign-in: the user and the session version the new session must carry. */
    public record SignedIn(User user, int sessionVersion) { }

    /** Public sign-up. Always creates a customer account; the caller cannot choose another role. */
    public User register(Registration input, String client) throws SQLException, IOException {
        String key = "register:" + client;
        clientAttempts.check(key);
        User created = create(input, UserRole.USER);
        clientAttempts.failure(key);   // counts accounts created from this client, to slow down mass sign-ups
        return created;
    }

    /** Staff accounts: the local CLI and the administrator panel (an ADMIN-only endpoint) call this. */
    public User provisionTechnician(Registration input) throws SQLException, IOException {
        return create(input, UserRole.TECHNICIAN);
    }

    /** Administrator accounts: only the local CLI calls this; no HTTP endpoint reaches it. */
    public User provisionAdmin(Registration input) throws SQLException, IOException {
        return create(input, UserRole.ADMIN);
    }

    /** Signs in with a username or an e-mail address; both are case-insensitive. */
    public SignedIn authenticate(String identifier, String password, String client) throws SQLException, IOException {
        String login = identifier == null ? "" : identifier.strip().toLowerCase(Locale.ROOT);
        Map<String, String> errors = new LinkedHashMap<>();
        if (login.isEmpty()) errors.put("identifier", "Kullanıcı adı veya e-posta gerekli.");
        if (password == null || password.isEmpty()) errors.put("password", "Şifre gerekli.");
        if (!errors.isEmpty()) throw new AccountValidationException(errors);
        if (login.length() > 254 || password.length() > 1024) throw new AuthenticationException(SIGN_IN_FAILED);

        String accountKey = "login:" + login;
        String clientKey = "ip:" + client;
        accountAttempts.check(accountKey);
        clientAttempts.check(clientKey);

        var credentials = login.indexOf('@') >= 0 ? users.findCredentialsByEmail(login) : users.findCredentialsByUsername(login);
        boolean valid;
        if (credentials.isEmpty()) {
            PasswordHasher.verifyDummy(password);   // same cost as a real check: no timing hint that the account is missing
            valid = false;
        } else {
            valid = PasswordHasher.verify(password, credentials.get().passwordHash()) && credentials.get().user().isActive();
        }
        if (!valid) {
            accountAttempts.failure(accountKey);
            clientAttempts.failure(clientKey);
            throw new AuthenticationException(SIGN_IN_FAILED);
        }
        accountAttempts.success(accountKey);
        var account = credentials.get();
        int version = account.sessionVersion();
        if (PasswordHasher.needsRehash(account.passwordHash())) {
            // Older hashes (fewer iterations) are replaced while the plain password is at hand.
            version = users.updatePasswordHash(account.user().getId(), PasswordHasher.hash(password), false);
        }
        return new SignedIn(account.user(), version);
    }

    /** The signed-in user's own account; never another user's. */
    public User profile(long userId) throws SQLException, IOException {
        return users.findById(userId).orElseThrow(() -> new AuthenticationException(SESSION_ENDED));
    }

    /** True while the account is active and no password change happened after the session began. */
    public boolean isSessionCurrent(long userId, int sessionVersion) throws SQLException, IOException {
        var account = users.findCredentialsById(userId);
        return account.isPresent() && account.get().user().isActive() && account.get().sessionVersion() == sessionVersion;
    }

    public User updateProfile(long userId, ProfileChange input) throws SQLException, IOException {
        var current = users.findCredentialsById(userId).orElseThrow(() -> new AuthenticationException(SESSION_ENDED));
        User user = current.user();
        User changed = checkedProfile(user, input.fullName(), input.username(), input.email(), input.phone());
        boolean loginChanged = !changed.getUsername().equals(user.getUsername()) || !changed.getEmail().equals(user.getEmail());
        if (loginChanged) verifyCurrentPassword(userId, input.currentPassword(), current.passwordHash(),
                "Kullanıcı adı veya e-posta değişikliği için mevcut şifrenizi girin.");
        try {
            return users.updateProfile(changed);
        } catch (DuplicateValueException duplicate) {
            throw conflict(duplicate.getField());
        }
    }

    /**
     * Validates new profile values for {@code user} and checks that the username and e-mail are free.
     * Returns the changed account with the stored id, role, state and creation date: the role never comes
     * from the request. Shared by the user's own profile page and the administrator panel.
     */
    public User checkedProfile(User user, String fullNameInput, String usernameInput, String emailInput, String phoneInput)
            throws SQLException, IOException {
        Map<String, String> errors = new LinkedHashMap<>();
        String fullName = AccountValidator.fullName(fullNameInput, errors);
        String username = AccountValidator.username(usernameInput, errors);
        String email = AccountValidator.email(emailInput, errors);
        String phone = AccountValidator.phone(phoneInput, errors);
        if (!errors.isEmpty()) throw new AccountValidationException(errors);
        rejectTaken(username, email, user.getId());
        return User.fromRole(user.getId(), fullName, username, email, phone, user.isActive(), user.getCreatedAt(), user.getRole());
    }

    /** Changes the password and ends every other session; returns the new session version. */
    public int changePassword(long userId, String currentPassword, String newPassword, String confirmation)
            throws SQLException, IOException {
        var current = users.findCredentialsById(userId).orElseThrow(() -> new AuthenticationException(SESSION_ENDED));
        User user = current.user();
        Map<String, String> errors = new LinkedHashMap<>();
        if (currentPassword == null || currentPassword.isEmpty()) errors.put("currentPassword", "Mevcut şifrenizi girin.");
        String next = AccountValidator.password(newPassword, "newPassword", errors, user.getUsername(), localPart(user.getEmail()));
        AccountValidator.confirmation(newPassword, confirmation, "newPasswordConfirm", errors);
        if (next != null && next.equals(currentPassword)) errors.putIfAbsent("newPassword", "Yeni şifre mevcut şifrenizden farklı olmalı.");
        if (!errors.isEmpty()) throw new AccountValidationException(errors);
        verifyCurrentPassword(userId, currentPassword, current.passwordHash(), "Mevcut şifrenizi girin.");
        return users.updatePasswordHash(userId, PasswordHasher.hash(next), true);
    }

    private User create(Registration input, UserRole role) throws SQLException, IOException {
        Map<String, String> errors = new LinkedHashMap<>();
        String fullName = AccountValidator.fullName(input.fullName(), errors);
        String username = AccountValidator.username(input.username(), errors);
        String email = AccountValidator.email(input.email(), errors);
        String phone = AccountValidator.phone(input.phone(), errors);
        String password = AccountValidator.password(input.password(), "password", errors, username, localPart(email));
        AccountValidator.confirmation(input.password(), input.passwordConfirm(), "passwordConfirm", errors);
        if (!errors.isEmpty()) throw new AccountValidationException(errors);
        rejectTaken(username, email, null);

        User account = User.fromRole(null, fullName, username, email, phone, true, null, role);
        try {
            return users.create(account, PasswordHasher.hash(password));
        } catch (DuplicateValueException duplicate) {
            // Another sign-up with the same value won the race between the pre-check and the INSERT.
            throw conflict(duplicate.getField());
        }
    }

    private void rejectTaken(String username, String email, Long exceptUserId) throws SQLException, IOException {
        Map<String, String> taken = new LinkedHashMap<>();
        if (users.isUsernameTaken(username, exceptUserId)) taken.put("username", "Bu kullanıcı adı başka bir hesapta kullanılıyor.");
        if (users.isEmailTaken(email, exceptUserId)) taken.put("email", "Bu e-posta adresi başka bir hesapta kullanılıyor.");
        if (!taken.isEmpty()) throw new AccountValidationException.Conflict(taken);
    }

    private void verifyCurrentPassword(long userId, String password, String hash, String missing) {
        if (password == null || password.isEmpty()) throw new AccountValidationException("currentPassword", missing);
        String key = "account:" + userId;
        accountAttempts.check(key);
        if (!PasswordHasher.verify(password, hash)) {
            accountAttempts.failure(key);
            throw new AccountValidationException("currentPassword", "Mevcut şifre hatalı.");
        }
        accountAttempts.success(key);
    }

    private static AccountValidationException conflict(String field) {
        return new AccountValidationException.Conflict(Map.of(field.equals("email") ? "email" : "username",
                field.equals("email") ? "Bu e-posta adresi başka bir hesapta kullanılıyor."
                        : "Bu kullanıcı adı başka bir hesapta kullanılıyor."));
    }

    private static String localPart(String email) {
        return email == null ? null : email.substring(0, Math.max(0, email.indexOf('@')));
    }
}

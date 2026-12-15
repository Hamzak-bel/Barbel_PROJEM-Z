package com.ekip.servis.service;

import com.ekip.servis.dao.DuplicateValueException;
import com.ekip.servis.dao.UserDao;
import com.ekip.servis.model.Customer;
import com.ekip.servis.model.Technician;
import com.ekip.servis.model.User;
import com.ekip.servis.model.UserRole;
import com.ekip.servis.util.PasswordHasher;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Service rules tested against an in-memory {@link UserDao}. AccountService only knows the interface,
 * so the same class runs here and against MySQL (DAO pattern + constructor injection).
 */
class AccountServiceTest {
    /** Minimal in-memory DAO; UNIQUE behaviour mirrors the case-insensitive MySQL columns. */
    static final class MemoryUserDao implements UserDao {
        final Map<Long, Credentials> rows = new LinkedHashMap<>();
        long next = 1;
        boolean raceOnCreate;

        @Override public Optional<User> findById(long id) { return findCredentialsById(id).map(Credentials::user); }
        @Override public Optional<Credentials> findCredentialsById(long id) { return Optional.ofNullable(rows.get(id)); }
        @Override public Optional<Credentials> findCredentialsByEmail(String email) {
            return rows.values().stream().filter(c -> c.user().getEmail().equalsIgnoreCase(email)).findFirst();
        }
        @Override public Optional<Credentials> findCredentialsByUsername(String username) {
            return rows.values().stream().filter(c -> c.user().getUsername().equalsIgnoreCase(username)).findFirst();
        }
        @Override public Optional<Technician> findFirstActiveTechnician() {
            return rows.values().stream().map(Credentials::user).filter(Technician.class::isInstance).map(Technician.class::cast).findFirst();
        }
        @Override public boolean isUsernameTaken(String username, Long except) {
            return !raceOnCreate && rows.values().stream().anyMatch(c -> c.user().getUsername().equalsIgnoreCase(username) && !c.user().getId().equals(except));
        }
        @Override public boolean isEmailTaken(String email, Long except) {
            return !raceOnCreate && rows.values().stream().anyMatch(c -> c.user().getEmail().equalsIgnoreCase(email) && !c.user().getId().equals(except));
        }
        @Override public User create(User account, String hash) {
            if (rows.values().stream().anyMatch(c -> c.user().getUsername().equalsIgnoreCase(account.getUsername())))
                throw new DuplicateValueException("username", null);
            long id = next++;
            User saved = User.fromRole(id, account.getFullName(), account.getUsername(), account.getEmail(), account.getPhone(),
                    true, null, account.getRole());
            rows.put(id, new Credentials(saved, hash, 0));
            return saved;
        }
        @Override public User updateProfile(User account) {
            Credentials old = rows.get(account.getId());
            rows.put(account.getId(), new Credentials(account, old.passwordHash(), old.sessionVersion()));
            return account;
        }
        @Override public int updatePasswordHash(long id, String hash, boolean endSessions) {
            Credentials old = rows.get(id);
            int version = old.sessionVersion() + (endSessions ? 1 : 0);
            rows.put(id, new Credentials(old.user(), hash, version));
            return version;
        }
    }

    private final MemoryUserDao users = new MemoryUserDao();
    private final AccountService service = new AccountService(users, LoginThrottle.forSignIn(),
            new LoginThrottle(java.time.Clock.systemUTC(), 100, Duration.ofMinutes(15), Duration.ofSeconds(30), Duration.ofMinutes(15)));

    private AccountService.Registration registration(String username, String email) {
        return new AccountService.Registration("Ayşe Yılmaz", username, email, "", "güvenli bir parola 2026", "güvenli bir parola 2026");
    }

    @Test
    void signUpAlwaysCreatesACustomer() throws Exception {
        User created = service.register(registration("  Ayse.Yilmaz ", " Ayse@Barbel.com "), "test");
        assertInstanceOf(Customer.class, created);
        assertEquals(UserRole.USER, created.getRole());
        assertEquals("ayse.yilmaz", created.getUsername());
        assertEquals("ayse@barbel.com", created.getEmail());
        assertNull(created.getPhone(), "phone is optional");
        String hash = users.rows.get(created.getId()).passwordHash();
        assertTrue(hash.startsWith("pbkdf2$") && !hash.contains("parola"));
    }

    @Test
    void duplicatesAreRejectedCaseInsensitively() throws Exception {
        service.register(registration("ayse", "ayse@barbel.com"), "test");
        var byName = assertThrows(AccountValidationException.Conflict.class,
                () -> service.register(registration("AYSE", "baska@barbel.com"), "test"));
        assertTrue(byName.getFieldErrors().containsKey("username"));
        var byMail = assertThrows(AccountValidationException.Conflict.class,
                () -> service.register(registration("baska", "AYSE@barbel.com"), "test"));
        assertTrue(byMail.getFieldErrors().containsKey("email"));
        users.raceOnCreate = true;   // both requests passed the pre-check; the UNIQUE constraint decides
        assertThrows(AccountValidationException.Conflict.class, () -> service.register(registration("ayse", "yeni@barbel.com"), "test"));
    }

    @Test
    void invalidFormsReportEveryField() {
        var invalid = assertThrows(AccountValidationException.class, () -> service.register(
                new AccountService.Registration("", "a b", "mail", "12", "kısa", "farklı"), "test"));
        assertEquals(Map.of("fullName", true, "username", true, "email", true, "phone", true, "password", true, "passwordConfirm", true),
                Map.of("fullName", invalid.getFieldErrors().containsKey("fullName"), "username", invalid.getFieldErrors().containsKey("username"),
                        "email", invalid.getFieldErrors().containsKey("email"), "phone", invalid.getFieldErrors().containsKey("phone"),
                        "password", invalid.getFieldErrors().containsKey("password"), "passwordConfirm", invalid.getFieldErrors().containsKey("passwordConfirm")));
    }

    @Test
    void signInWorksWithUsernameOrEmailAndHidesWhichPartWasWrong() throws Exception {
        User created = service.register(registration("ayse", "ayse@barbel.com"), "test");
        assertEquals(created.getId(), service.authenticate("AYSE", "güvenli bir parola 2026", "test").user().getId());
        assertEquals(created.getId(), service.authenticate(" Ayse@Barbel.com ", "güvenli bir parola 2026", "test").user().getId());
        var wrongPassword = assertThrows(AuthenticationException.class, () -> service.authenticate("ayse", "yanlış parola!!", "test"));
        var noAccount = assertThrows(AuthenticationException.class, () -> service.authenticate("yok", "yanlış parola!!", "test"));
        assertEquals(wrongPassword.getMessage(), noAccount.getMessage());
        assertFalse(wrongPassword.getMessage().contains("ayse"));
    }

    @Test
    void repeatedWrongPasswordsAreThrottled() throws Exception {
        service.register(registration("ayse", "ayse@barbel.com"), "test");
        for (int i = 0; i < 5; i++)
            assertThrows(AuthenticationException.class, () -> service.authenticate("ayse", "yanlış parola!!", "test"));
        assertThrows(TooManyAttemptsException.class, () -> service.authenticate("ayse", "güvenli bir parola 2026", "test"));
    }

    @Test
    void olderHashesAreUpgradedAtSignIn() throws Exception {
        User created = service.register(registration("ayse", "ayse@barbel.com"), "test");
        // A real hash with few iterations, as an older version of the application would have stored it.
        String legacy = lowIterationHash("güvenli bir parola 2026");
        users.rows.put(created.getId(), new UserDao.Credentials(created, legacy, 0));
        service.authenticate("ayse", "güvenli bir parola 2026", "test");
        String upgraded = users.rows.get(created.getId()).passwordHash();
        assertFalse(PasswordHasher.needsRehash(upgraded));
        assertEquals(0, users.rows.get(created.getId()).sessionVersion(), "upgrading the hash keeps the session valid");
    }

    @Test
    void profileChangesKeepTheRoleAndNeedThePasswordForLoginNames() throws Exception {
        User tech = service.provisionTechnician(registration("teknik", "teknik@barbel.com"));
        assertInstanceOf(Technician.class, tech);
        User renamed = service.updateProfile(tech.getId(), new AccountService.ProfileChange("Yeni Ad", "teknik", "teknik@barbel.com", "05321234567", null));
        assertEquals("Yeni Ad", renamed.getFullName());
        assertEquals("+905321234567", renamed.getPhone());
        assertInstanceOf(Technician.class, renamed, "role cannot change through the profile");
        var noPassword = assertThrows(AccountValidationException.class, () -> service.updateProfile(tech.getId(),
                new AccountService.ProfileChange("Yeni Ad", "teknik2", "teknik@barbel.com", null, null)));
        assertTrue(noPassword.getFieldErrors().containsKey("currentPassword"));
        assertThrows(AccountValidationException.class, () -> service.updateProfile(tech.getId(),
                new AccountService.ProfileChange("Yeni Ad", "teknik2", "teknik@barbel.com", null, "yanlış parola!!")));
        User moved = service.updateProfile(tech.getId(), new AccountService.ProfileChange("Yeni Ad", "teknik2", "yeni@barbel.com", "", "güvenli bir parola 2026"));
        assertEquals("teknik2", moved.getUsername());
        assertNull(moved.getPhone(), "an empty phone removes the number");
        assertThrows(AuthenticationException.class, () -> service.authenticate("teknik", "güvenli bir parola 2026", "test"));
        assertEquals(tech.getId(), service.authenticate("yeni@barbel.com", "güvenli bir parola 2026", "test").user().getId());
    }

    @Test
    void passwordChangesEndOtherSessions() throws Exception {
        User created = service.register(registration("ayse", "ayse@barbel.com"), "test");
        int before = service.authenticate("ayse", "güvenli bir parola 2026", "test").sessionVersion();
        assertTrue(service.isSessionCurrent(created.getId(), before));
        assertThrows(AccountValidationException.class, () -> service.changePassword(created.getId(), "yanlış parola!!", "yepyeni bir parola", "yepyeni bir parola"));
        assertThrows(AccountValidationException.class, () -> service.changePassword(created.getId(), "güvenli bir parola 2026", "yepyeni bir parola", "başka"));
        assertThrows(AccountValidationException.class, () -> service.changePassword(created.getId(), "güvenli bir parola 2026", "güvenli bir parola 2026", "güvenli bir parola 2026"));
        int after = service.changePassword(created.getId(), "güvenli bir parola 2026", "yepyeni bir parola", "yepyeni bir parola");
        assertNotEquals(before, after);
        assertFalse(service.isSessionCurrent(created.getId(), before));
        assertThrows(AuthenticationException.class, () -> service.authenticate("ayse", "güvenli bir parola 2026", "test"));
        assertEquals(after, service.authenticate("ayse", "yepyeni bir parola", "test").sessionVersion());
    }

    private static String lowIterationHash(String password) throws Exception {
        byte[] salt = new byte[16];
        new java.security.SecureRandom().nextBytes(salt);
        var spec = new javax.crypto.spec.PBEKeySpec(password.toCharArray(), salt, 1000, 256);
        byte[] hash = javax.crypto.SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        return "pbkdf2$1000$" + java.util.Base64.getEncoder().encodeToString(salt) + "$" + java.util.Base64.getEncoder().encodeToString(hash);
    }
}

package com.ekip.servis.dao.jdbc;

import com.ekip.servis.cli.StaffProvisioning;
import com.ekip.servis.model.*;
import com.ekip.servis.service.*;
import com.ekip.servis.util.DatabaseConnection;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;

import java.time.Clock;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Account management against a real MySQL database (run it on a test copy, see README → Testler).
 * Every account it creates has a "qa_" username and is removed again by id afterwards.
 */
@EnabledIfSystemProperty(named = "servis.db.integration", matches = "true")
class AccountIntegrationTest {
    private final JdbcUserDao users = new JdbcUserDao();
    private final AccountService accounts = new AccountService(users, LoginThrottle.forSignIn(),
            new LoginThrottle(Clock.systemUTC(), 1000, Duration.ofMinutes(15), Duration.ofSeconds(30), Duration.ofMinutes(15)));
    private final ServiceApp app = new ServiceApp(users, new JdbcDeviceDao(), new JdbcServiceRequestDao());
    private final String tag = Long.toString(System.nanoTime() % 1_000_000_000L, 36);
    private final List<Long> created = new CopyOnWriteArrayList<>();
    private final List<String> serials = new ArrayList<>();
    private static final String PASSWORD = "entegrasyon testi 2026";

    private AccountService.Registration registration(String name) {
        return new AccountService.Registration("QA " + name, "qa_" + name + "_" + tag, "qa." + name + "." + tag + "@test.local",
                null, PASSWORD, PASSWORD);
    }

    private User register(String name) throws Exception {
        User user = accounts.register(registration(name), "integration");
        created.add(user.getId());
        return user;
    }

    @AfterEach
    void cleanup() throws Exception {
        try (var c = DatabaseConnection.open()) {
            for (String serial : serials) {
                for (String sql : List.of(
                        "DELETE h FROM service_request_history h JOIN service_requests r ON r.id=h.service_request_id JOIN devices d ON d.id=r.device_id WHERE d.serial_number=?",
                        "DELETE r FROM service_requests r JOIN devices d ON d.id=r.device_id WHERE d.serial_number=?",
                        "DELETE FROM devices WHERE serial_number=?")) {
                    try (var s = c.prepareStatement(sql)) { s.setString(1, serial); s.executeUpdate(); }
                }
            }
            for (long id : created) {
                try (var s = c.prepareStatement("DELETE FROM users WHERE id=? AND username LIKE 'qa\\_%'")) {
                    s.setLong(1, id);
                    s.executeUpdate();
                }
            }
        }
    }

    @Test
    void signUpStoresACustomerWithAHashedPasswordAndAnEmptyPanel() throws Exception {
        User user = register("kayit");
        assertInstanceOf(Customer.class, users.findById(user.getId()).orElseThrow());
        var stored = users.findCredentialsByUsername(user.getUsername()).orElseThrow();
        assertTrue(stored.passwordHash().startsWith("pbkdf2$600000$"));
        assertNull(stored.user().getPhone());
        assertTrue(app.devices(user.getId()).isEmpty(), "a new customer starts without devices");
        assertTrue(app.requests(user.getId(), UserRole.USER).isEmpty(), "and without requests");

        assertEquals(user.getId(), accounts.authenticate(user.getUsername().toUpperCase(Locale.ROOT), PASSWORD, "it").user().getId());
        assertEquals(user.getId(), accounts.authenticate(user.getEmail().toUpperCase(Locale.ROOT), PASSWORD, "it").user().getId());

        var duplicateName = registration("kayit");
        var conflict = assertThrows(AccountValidationException.Conflict.class, () -> accounts.register(
                new AccountService.Registration("QA", duplicateName.username().toUpperCase(Locale.ROOT), "qa.other." + tag + "@test.local",
                        null, PASSWORD, PASSWORD), "it"));
        assertTrue(conflict.getFieldErrors().containsKey("username"));
        var mail = assertThrows(AccountValidationException.Conflict.class, () -> accounts.register(
                new AccountService.Registration("QA", "qa_other_" + tag, user.getEmail().toUpperCase(Locale.ROOT), null, PASSWORD, PASSWORD), "it"));
        assertTrue(mail.getFieldErrors().containsKey("email"));
    }

    @Test
    void simultaneousSignUpsWithTheSameUsernameCreateOneAccount() throws Exception {
        int attempts = 6;
        var pool = Executors.newFixedThreadPool(attempts);
        var gate = new CyclicBarrier(attempts);
        try {
            List<Callable<String>> tasks = new ArrayList<>();
            for (int i = 0; i < attempts; i++) {
                int n = i;
                tasks.add(() -> {
                    gate.await();
                    try {
                        User user = accounts.register(new AccountService.Registration("QA Yarış", "qa_race_" + tag,
                                "qa.race" + n + "." + tag + "@test.local", null, PASSWORD, PASSWORD), "it");
                        created.add(user.getId());
                        return "created";
                    } catch (AccountValidationException.Conflict duplicate) {
                        return "conflict";
                    }
                });
            }
            List<String> results = new ArrayList<>();
            for (var future : pool.invokeAll(tasks)) results.add(future.get());
            assertEquals(1, Collections.frequency(results, "created"), results.toString());
            assertEquals(attempts - 1, Collections.frequency(results, "conflict"), results.toString());
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void profileAndPasswordChangesUpdateMySql() throws Exception {
        User user = register("profil");
        var taken = assertThrows(AccountValidationException.Conflict.class, () -> accounts.updateProfile(user.getId(),
                new AccountService.ProfileChange("QA", "barbel_musteri", user.getEmail(), null, PASSWORD)));
        assertTrue(taken.getFieldErrors().containsKey("username"));

        String newName = "qa_profil2_" + tag;
        User changed = accounts.updateProfile(user.getId(), new AccountService.ProfileChange("QA Yeni Ad", newName,
                "qa.profil2." + tag + "@test.local", "0532 000 00 00", PASSWORD));
        assertEquals("+905320000000", users.findById(user.getId()).orElseThrow().getPhone());
        assertEquals(UserRole.USER, changed.getRole());
        assertThrows(AuthenticationException.class, () -> accounts.authenticate(user.getUsername(), PASSWORD, "it"));
        int before = accounts.authenticate(newName, PASSWORD, "it").sessionVersion();

        int after = accounts.changePassword(user.getId(), PASSWORD, "yepyeni entegrasyon şifresi", "yepyeni entegrasyon şifresi");
        assertEquals(before + 1, after);
        assertFalse(accounts.isSessionCurrent(user.getId(), before));
        assertThrows(AuthenticationException.class, () -> accounts.authenticate(newName, PASSWORD, "it"));
        assertEquals(after, accounts.authenticate(newName, "yepyeni entegrasyon şifresi", "it").sessionVersion());
    }

    @Test
    void cliCreatesASecondTechnicianWithItsOwnScope() throws Exception {
        Deque<String> answers = new ArrayDeque<>(List.of("QA Teknisyen", "qa_tech_" + tag, "qa.tech." + tag + "@test.local", "", "evet"));
        var prompt = new StaffProvisioning.Prompt() {
            public String line(String label) { return answers.poll(); }
            public char[] secret(String label) { return PASSWORD.toCharArray(); }
            public void say(String message) { assertFalse(message.contains(PASSWORD), "the password is never printed"); }
        };
        User tech = new StaffProvisioning(accounts, prompt, UserRole.TECHNICIAN).run();
        created.add(tech.getId());
        assertEquals(UserRole.TECHNICIAN, users.findById(tech.getId()).orElseThrow().getRole());

        // The CLI never turns an existing customer into a technician.
        User customer = register("musteri");
        var answersForExisting = new ArrayDeque<>(List.of("QA", "qa_tech2_" + tag, customer.getEmail(), "", "evet"));
        var existing = new StaffProvisioning(accounts, new StaffProvisioning.Prompt() {
            public String line(String label) { return answersForExisting.poll(); }
            public char[] secret(String label) { return PASSWORD.toCharArray(); }
            public void say(String message) { }
        }, UserRole.TECHNICIAN);
        assertThrows(AccountValidationException.Conflict.class, existing::run);
        assertEquals(UserRole.USER, users.findById(customer.getId()).orElseThrow().getRole());

        // The new technician starts with an empty queue and cannot reach the demo technician's requests.
        long firstTechnician = users.findFirstActiveTechnician().orElseThrow().getId();
        assertNotEquals(tech.getId(), firstTechnician);
        assertTrue(app.requests(tech.getId(), UserRole.TECHNICIAN).isEmpty());
        var someRequest = app.requests(firstTechnician, UserRole.TECHNICIAN).get(0);
        assertThrows(NoSuchElementException.class, () -> app.request(someRequest.getId(), tech.getId(), UserRole.TECHNICIAN));
        assertThrows(NoSuchElementException.class, () -> app.updateWork(tech.getId(), someRequest.getId(), "İNCELEMEDE", null, null, null, null));

        // A new request goes to the technician with the fewest open requests: here the new one (0 open).
        String serial = "QA-TECH-" + tag;
        serials.add(serial);
        long device = app.addDevice(customer.getId(), "Dizüstü bilgisayar", "QA", "Atama", serial);
        long assigned = app.addRequest(customer.getId(), device, "QA çoklu teknisyen ataması");
        assertEquals(tech.getId(), app.request(assigned, customer.getId(), UserRole.USER).getTechnician().getId());
        assertEquals(1, app.requests(tech.getId(), UserRole.TECHNICIAN).size());
        // The demo technician neither lists nor opens nor edits it.
        assertTrue(app.requests(firstTechnician, UserRole.TECHNICIAN).stream().noneMatch(r -> r.getId() == assigned));
        assertThrows(NoSuchElementException.class, () -> app.request(assigned, firstTechnician, UserRole.TECHNICIAN));
        assertThrows(NoSuchElementException.class, () -> app.updateWork(firstTechnician, assigned, "İNCELEMEDE", null, null, null, null));
        // The assigned technician can move it on, and the history names that technician.
        app.updateWork(tech.getId(), assigned, "İNCELEMEDE", "QA", null, null, null);
        var events = app.history(assigned, customer.getId(), UserRole.USER);
        assertEquals("QA Teknisyen", events.get(1).actorName());
    }

    @Test
    void historyRecordsWhoChangedTheStatus() throws Exception {
        User customer = register("gecmis");
        String serial = "QA-" + tag;
        serials.add(serial);
        long device = app.addDevice(customer.getId(), "Dizüstü bilgisayar", "QA", "Laptop", serial);
        long request = app.addRequest(customer.getId(), device, "QA geçmiş testi");
        long technician = users.findFirstActiveTechnician().orElseThrow().getId();
        app.updateWork(technician, request, "İNCELEMEDE", "Test", null, null, null);
        var events = app.history(request, customer.getId(), UserRole.USER);
        assertEquals(2, events.size());
        assertNull(events.get(0).previousStatus());
        assertEquals(customer.getFullName(), events.get(0).actorName());
        assertEquals(UserRole.USER, events.get(0).actorRole());
        assertEquals(RequestStatus.ATANDI, events.get(1).previousStatus());
        assertEquals(RequestStatus.İNCELEMEDE, events.get(1).newStatus());
        assertEquals(UserRole.TECHNICIAN, events.get(1).actorRole());
        // Another customer cannot read it.
        User other = register("baska");
        assertThrows(NoSuchElementException.class, () -> app.history(request, other.getId(), UserRole.USER));
    }
}

package com.ekip.servis.dao.jdbc;

import com.ekip.servis.model.*;
import com.ekip.servis.service.*;
import com.ekip.servis.util.DatabaseConnection;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;

import java.time.Clock;
import java.time.Duration;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Administrator rules against a real MySQL database with migration 005 (run it on a test copy, see
 * README → Testler). Every account it creates has a "qa_" username; everything is removed afterwards.
 */
@EnabledIfSystemProperty(named = "servis.db.integration", matches = "true")
class AdminIntegrationTest {
    private static final String PASSWORD = "yonetici entegrasyon 2026";
    private final JdbcUserDao users = new JdbcUserDao();
    private final JdbcServiceRequestDao requestDao = new JdbcServiceRequestDao();
    private final JdbcAdminDao adminDao = new JdbcAdminDao();
    private final AccountService accounts = new AccountService(users, LoginThrottle.forSignIn(),
            new LoginThrottle(Clock.systemUTC(), 1000, Duration.ofMinutes(15), Duration.ofSeconds(30), Duration.ofMinutes(15)));
    private final ServiceApp app = new ServiceApp(users, new JdbcDeviceDao(), requestDao);
    private final AdminService admin = new AdminService(adminDao, users, requestDao, accounts);
    private final String tag = Long.toString(System.nanoTime() % 1_000_000_000L, 36);
    private final List<Long> created = new ArrayList<>();
    private final List<String> serials = new ArrayList<>();

    private AccountService.Registration registration(String name) {
        return new AccountService.Registration("QA " + name, "qa_" + name + "_" + tag, "qa." + name + "." + tag + "@test.local",
                null, PASSWORD, PASSWORD);
    }

    private User keep(User user) { created.add(user.getId()); return user; }

    private long request(User customer, String name) throws Exception {
        String serial = "QA-ADM-" + name + "-" + tag;
        serials.add(serial);
        long device = app.addDevice(customer.getId(), "Dizüstü bilgisayar", "QA", name, serial);
        return app.addRequest(customer.getId(), device, "QA yönetici testi " + name);
    }

    @AfterEach
    void cleanup() throws Exception {
        try (var c = DatabaseConnection.open()) {
            for (long id : created) {
                try (var s = c.prepareStatement("DELETE FROM admin_audit_log WHERE admin_user_id=?")) { s.setLong(1, id); s.executeUpdate(); }
            }
            for (String serial : serials) {
                for (String sql : List.of(
                        "DELETE h FROM service_request_history h JOIN service_requests r ON r.id=h.service_request_id JOIN devices d ON d.id=r.device_id WHERE d.serial_number=?",
                        "DELETE r FROM service_requests r JOIN devices d ON d.id=r.device_id WHERE d.serial_number=?",
                        "DELETE FROM devices WHERE serial_number=?")) {
                    try (var s = c.prepareStatement(sql)) { s.setString(1, serial); s.executeUpdate(); }
                }
            }
            for (long id : created) {
                try (var s = c.prepareStatement("DELETE FROM users WHERE id=? AND username LIKE 'qa\\_%'")) { s.setLong(1, id); s.executeUpdate(); }
            }
        }
    }

    @Test
    void onlyAnActiveAdministratorReachesTheAdminService() throws Exception {
        User customer = keep(accounts.register(registration("musteri"), "it"));
        User technician = keep(accounts.provisionTechnician(registration("teknisyen")));
        for (User notAdmin : List.of(customer, technician)) {
            assertThrows(SecurityException.class, () -> admin.stats(notAdmin.getId()));
            assertThrows(SecurityException.class, () -> admin.accounts(notAdmin.getId(), "USER", null, null));
            assertThrows(SecurityException.class, () -> admin.setActive(notAdmin.getId(), customer.getId(), false, null));
        }
        User boss = keep(accounts.provisionAdmin(registration("yonetici")));
        assertInstanceOf(Admin.class, users.findById(boss.getId()).orElseThrow());
        assertEquals(UserRole.ADMIN, accounts.authenticate(boss.getUsername(), PASSWORD, "it").user().getRole());
        assertNotNull(admin.stats(boss.getId()));
        // Sign-up never creates an administrator.
        assertEquals(UserRole.USER, customer.getRole());
    }

    @Test
    void statisticsMatchTheDatabase() throws Exception {
        User boss = keep(accounts.provisionAdmin(registration("istatistik")));
        var stats = admin.stats(boss.getId());
        try (var c = DatabaseConnection.open(); var s = c.createStatement()) {
            var row = s.executeQuery("SELECT (SELECT COUNT(*) FROM users WHERE role='USER'),(SELECT COUNT(*) FROM service_requests)," +
                    "(SELECT COUNT(*) FROM devices),(SELECT COUNT(*) FROM payments),(SELECT COUNT(*) FROM users WHERE role='TECHNICIAN' AND active=1)");
            row.next();
            assertEquals(row.getInt(1), stats.customers());
            assertEquals(row.getInt(2), stats.requests());
            assertEquals(row.getInt(3), stats.devices());
            assertEquals(row.getInt(4), stats.payments());
            assertEquals(row.getInt(5), stats.activeTechnicians());
        }
        assertEquals(stats.requests(), stats.byStatus().values().stream().mapToInt(Integer::intValue).sum());
    }

    @Test
    void deactivationEndsSessionsAndBlocksSignInUntilReactivated() throws Exception {
        User boss = keep(accounts.provisionAdmin(registration("aktif")));
        User customer = keep(accounts.register(registration("pasif"), "it"));
        int version = accounts.authenticate(customer.getUsername(), PASSWORD, "it").sessionVersion();
        assertTrue(accounts.isSessionCurrent(customer.getId(), version));

        admin.setActive(boss.getId(), customer.getId(), false, null);
        assertFalse(accounts.isSessionCurrent(customer.getId(), version), "the open session ends");
        assertThrows(AuthenticationException.class, () -> accounts.authenticate(customer.getUsername(), PASSWORD, "it"));

        admin.setActive(boss.getId(), customer.getId(), true, null);
        var again = accounts.authenticate(customer.getUsername(), PASSWORD, "it");
        assertTrue(accounts.isSessionCurrent(customer.getId(), again.sessionVersion()));
        assertFalse(accounts.isSessionCurrent(customer.getId(), version), "a session from before the deactivation stays invalid");

        var log = admin.audit(boss.getId()).stream().filter(e -> e.targetId() == customer.getId()).toList();
        assertEquals(List.of(AdminAction.ACCOUNT_ACTIVATED, AdminAction.ACCOUNT_DEACTIVATED), log.stream().map(e -> e.action()).toList());
        log.forEach(e -> assertFalse(e.details().contains(PASSWORD)));
        assertEquals(boss.getFullName(), log.get(0).adminName());
    }

    @Test
    void administratorsCannotLockThemselvesOut() throws Exception {
        User boss = keep(accounts.provisionAdmin(registration("kendisi")));
        assertThrows(ConflictException.class, () -> admin.setActive(boss.getId(), boss.getId(), false, null));
        User other = keep(accounts.provisionAdmin(registration("ikinci")));
        assertThrows(SecurityException.class, () -> admin.updateAccount(boss.getId(), other.getId(), "QA", other.getUsername(), other.getEmail(), null),
                "administrator accounts are edited only by their owner");
        admin.setActive(boss.getId(), other.getId(), false, null);
        assertFalse(users.findById(other.getId()).orElseThrow().isActive());
        // The deactivated administrator can no longer use the panel.
        assertThrows(SecurityException.class, () -> admin.stats(other.getId()));
    }

    @Test
    void technicianWithOpenWorkIsDeactivatedOnlyWithATransfer() throws Exception {
        User boss = keep(accounts.provisionAdmin(registration("devir")));
        User customer = keep(accounts.register(registration("devirmusteri"), "it"));
        User leaving = keep(accounts.provisionTechnician(registration("ayrilan")));
        User staying = keep(accounts.provisionTechnician(registration("kalan")));
        long request = request(customer, "devir");
        long assignedTo = app.request(request, customer.getId(), UserRole.USER).getTechnician().getId();
        if (assignedTo != leaving.getId()) admin.reassign(boss.getId(), request, leaving.getId());

        var blocked = assertThrows(ConflictException.class, () -> admin.setActive(boss.getId(), leaving.getId(), false, null));
        assertTrue(blocked.getMessage().contains("1 açık"));
        assertThrows(IllegalArgumentException.class, () -> admin.setActive(boss.getId(), leaving.getId(), false, customer.getId()),
                "work can only move to an active technician");

        admin.setActive(boss.getId(), leaving.getId(), false, staying.getId());
        assertFalse(users.findById(leaving.getId()).orElseThrow().isActive());
        assertEquals(staying.getId(), app.request(request, customer.getId(), UserRole.USER).getTechnician().getId());
        var last = app.history(request, customer.getId(), UserRole.USER);
        var move = last.get(last.size() - 1);
        assertEquals(UserRole.ADMIN, move.actorRole());
        assertEquals(move.previousStatus(), move.newStatus(), "a transfer keeps the status");
        assertTrue(move.note().contains("QA ayrilan") && move.note().contains("QA kalan"));

        // An inactive technician receives no new requests.
        for (int i = 0; i < 3; i++) {
            long next = request(customer, "yeni" + i);
            assertNotEquals(leaving.getId(), app.request(next, customer.getId(), UserRole.USER).getTechnician().getId());
        }
        assertTrue(users.findTechnicianForNewRequest().map(t -> t.getId() != leaving.getId()).orElse(true));
    }

    @Test
    void reassignmentChangesWhoCanWorkOnTheRequest() throws Exception {
        User boss = keep(accounts.provisionAdmin(registration("atama")));
        User customer = keep(accounts.register(registration("atamamusteri"), "it"));
        User first = keep(accounts.provisionTechnician(registration("birinci")));
        User second = keep(accounts.provisionTechnician(registration("ikinci_t")));
        long request = request(customer, "atama");
        // New requests go to the least busy technician, which may already be "first".
        if (app.request(request, customer.getId(), UserRole.USER).getTechnician().getId() != first.getId())
            admin.reassign(boss.getId(), request, first.getId());
        assertThrows(IllegalArgumentException.class, () -> admin.reassign(boss.getId(), request, first.getId()), "already assigned");
        assertThrows(IllegalArgumentException.class, () -> admin.reassign(boss.getId(), request, 999_999_999L), "unknown technician");
        assertThrows(IllegalArgumentException.class, () -> admin.reassign(boss.getId(), request, customer.getId()), "not a technician");
        assertThrows(NoSuchElementException.class, () -> admin.reassign(boss.getId(), 999_999_999L, first.getId()));

        admin.reassign(boss.getId(), request, second.getId());
        assertThrows(NoSuchElementException.class, () -> app.request(request, first.getId(), UserRole.TECHNICIAN));
        app.updateWork(second.getId(), request, "İNCELEMEDE", "QA", null, null, null);
        app.updateWork(second.getId(), request, "ONARILAMADI", "QA", null, null, null);
        assertThrows(ConflictException.class, () -> admin.reassign(boss.getId(), request, first.getId()), "a closed request keeps its technician");

        var assigned = admin.audit(boss.getId()).stream().filter(e -> e.action() == AdminAction.REQUEST_ASSIGNED && e.targetId() == request).toList();
        assertTrue(assigned.get(0).details().contains("QA birinci → QA ikinci_t"), assigned.toString());
        // The administrator reads the request, its history and diagnoses but edits none of them.
        assertEquals(request, app.request(request, boss.getId(), UserRole.ADMIN).getId());
        var history = app.history(request, boss.getId(), UserRole.ADMIN);
        assertTrue(history.stream().anyMatch(e -> e.actorRole() == UserRole.ADMIN && e.note().contains("QA birinci → QA ikinci_t")));
        assertEquals(RequestStatus.ONARILAMADI, history.get(history.size() - 1).newStatus());
        assertThrows(SecurityException.class, () -> new ComponentDiagnosisService(app, new JdbcComponentDiagnosisDao(),
                new PaymentService(new JdbcPaymentDao())).save(request, boss.getId(), UserRole.ADMIN, List.of()));
    }

    @Test
    void administratorCreatesTechniciansAndEditsProfilesWithoutTouchingRoles() throws Exception {
        User boss = keep(accounts.provisionAdmin(registration("olusturan")));
        User tech = keep(admin.createTechnician(boss.getId(), registration("yeniteknisyen")));
        assertEquals(UserRole.TECHNICIAN, users.findById(tech.getId()).orElseThrow().getRole());
        assertThrows(AccountValidationException.Conflict.class, () -> admin.createTechnician(boss.getId(),
                new AccountService.Registration("QA", tech.getUsername().toUpperCase(Locale.ROOT), "qa.x." + tag + "@test.local", null, PASSWORD, PASSWORD)));
        assertThrows(AccountValidationException.class, () -> admin.createTechnician(boss.getId(),
                new AccountService.Registration("QA", "qa_kisa_" + tag, "qa.kisa." + tag + "@test.local", null, "kisa", "kisa")));
        assertEquals(tech.getId(), accounts.authenticate(tech.getEmail(), PASSWORD, "it").user().getId());

        User customer = keep(accounts.register(registration("duzenlenen"), "it"));
        User edited = admin.updateAccount(boss.getId(), customer.getId(), "QA Yeni Ad", customer.getUsername(), customer.getEmail(), "0532 111 22 33");
        assertEquals("QA Yeni Ad", edited.getFullName());
        assertEquals(UserRole.USER, edited.getRole());
        assertThrows(AccountValidationException.Conflict.class, () -> admin.updateAccount(boss.getId(), customer.getId(),
                "QA", tech.getUsername(), customer.getEmail(), null));
        var log = admin.audit(boss.getId()).stream().filter(e -> e.targetId() == customer.getId() || e.targetId() == tech.getId()).toList();
        assertEquals(List.of(AdminAction.PROFILE_UPDATED, AdminAction.TECHNICIAN_CREATED), log.stream().map(e -> e.action()).toList());
        assertTrue(log.get(0).details().contains("QA duzenlenen → QA Yeni Ad"));
        try (var c = DatabaseConnection.open(); var s = c.prepareStatement("SELECT details FROM admin_audit_log WHERE admin_user_id=?")) {
            s.setLong(1, boss.getId());
            var rows = s.executeQuery();
            while (rows.next()) {
                String details = rows.getString(1);
                assertFalse(details.contains(PASSWORD) || details.contains("pbkdf2"), "no password or hash in the log: " + details);
            }
        }
    }
}

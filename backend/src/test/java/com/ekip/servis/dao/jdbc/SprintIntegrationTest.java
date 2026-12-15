package com.ekip.servis.dao.jdbc;

import com.ekip.servis.model.*;
import com.ekip.servis.service.ServiceApp;
import com.ekip.servis.util.DatabaseConnection;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import java.sql.SQLException;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

@EnabledIfSystemProperty(named = "servis.sprint.integration", matches = "true")
class SprintIntegrationTest {
    final JdbcUserDao users = new JdbcUserDao();
    final ServiceApp app = new ServiceApp(users, new JdbcDeviceDao(), new JdbcServiceRequestDao());
    final String serial = "SPRINT-" + UUID.randomUUID();
    long owner, tech, device, id;

    @BeforeEach void setup() throws Exception {
        owner = users.findCredentialsByEmail("kullanici@servis.local").orElseThrow().user().getId();
        tech = users.findFirstActiveTechnician().orElseThrow().getId();
        device = app.addDevice(owner, "Test", "Sprint", "QA", serial);
        id = app.addRequest(owner, device, serial);
    }

    @AfterEach void cleanup() throws Exception {
        try (var c = DatabaseConnection.open()) {
            for (String sql : List.of("DELETE FROM component_diagnoses WHERE service_request_id=?",
                    "DELETE FROM payments WHERE service_request_id=?",
                    "DELETE FROM service_request_history WHERE service_request_id=?",
                    "DELETE FROM service_requests WHERE id=? AND device_id=? AND issue_description=?",
                    "DELETE FROM devices WHERE id=? AND serial_number=?")) {
                try (var s = c.prepareStatement(sql)) {
                    s.setLong(1, sql.startsWith("DELETE FROM devices") ? device : id);
                    if (sql.contains("device_id")) { s.setLong(2, device); s.setString(3, serial); }
                    if (sql.contains("serial_number")) s.setString(2, serial);
                    s.executeUpdate();
                }
            }
        }
    }

    @Test void historyAndRollback() throws Exception {
        assertThrows(NoSuchElementException.class, () -> app.history(id, -1, UserRole.USER));
        assertThrows(NoSuchElementException.class, () -> app.history(id, -1, UserRole.TECHNICIAN));
        assertThrows(SQLException.class, () -> JdbcTransaction.run(c -> {
            try (var s = c.prepareStatement("UPDATE service_requests SET status='İNCELEMEDE' WHERE id=?")) {
                s.setLong(1, id);
                assertEquals(1, s.executeUpdate());
            }
            try (var s = c.prepareStatement("INSERT INTO service_request_history(service_request_id,changed_by_user_id,new_status) VALUES(?,-1,'İNCELEMEDE')")) {
                s.setLong(1, id);
                s.executeUpdate();
            }
            return null;
        }));
        assertEquals(RequestStatus.ATANDI, app.request(id, owner, UserRole.USER).getStatus());
        for (int i = 0; i < 2; i++) app.updateWork(tech, id, "İNCELEMEDE", "Test", null, null, null);
        var events = app.history(id, owner, UserRole.USER);
        assertEquals(events, app.history(id, tech, UserRole.TECHNICIAN));
        assertEquals(2, events.size());
        assertNull(events.get(0).previousStatus());
        assertEquals(RequestStatus.ATANDI, events.get(1).previousStatus());
        assertEquals(RequestStatus.İNCELEMEDE, events.get(1).newStatus());
    }

    @Test void paymentRulesAndConcurrentSubmission() throws Exception {
        var service = new com.ekip.servis.service.PaymentService(new JdbcPaymentDao());
        assertThrows(IllegalArgumentException.class, () -> service.pay(id, owner, UserRole.USER, null));
        for (String status : List.of("İNCELEMEDE", "ONARIMDA", "TAMAMLANDI"))
            app.updateWork(tech, id, status, null, null, null, null);
        assertThrows(IllegalArgumentException.class, () -> service.pay(id, owner, UserRole.USER, null));
        app.updateWork(tech, id, "TAMAMLANDI", null, null, null, "100.25");
        assertThrows(SecurityException.class, () -> service.pay(id, tech, UserRole.TECHNICIAN, null));
        assertThrows(NoSuchElementException.class, () -> service.pay(id, -1, UserRole.USER, null));
        assertThrows(IllegalArgumentException.class, () -> service.pay(id, owner, UserRole.USER, java.math.BigDecimal.ONE));
        var pool = java.util.concurrent.Executors.newFixedThreadPool(2);
        var gate = new java.util.concurrent.CyclicBarrier(2);
        try {
            java.util.concurrent.Callable<Integer> attempt = () -> {
                gate.await();
                try { service.pay(id, owner, UserRole.USER, null); return 1; }
                catch (IllegalArgumentException duplicate) { return 0; }
            };
            var results = pool.invokeAll(List.of(attempt, attempt));
            assertEquals(1, results.get(0).get() + results.get(1).get());
        } finally { pool.shutdownNow(); }
        assertEquals("100.25", service.find(id).amount().toPlainString());
        assertThrows(IllegalArgumentException.class, () -> service.pay(id, owner, UserRole.USER, null));
        assertThrows(IllegalArgumentException.class, () -> app.updateWork(tech, id, "TAMAMLANDI", null, null, null, "90"));
        assertThrows(IllegalArgumentException.class, () -> app.updateWork(tech, id, "TAMAMLANDI", null, null, null, null));
    }

    @Test void diagnosesRespectOwnershipAndTerminalState() throws Exception {
        var service = new com.ekip.servis.service.ComponentDiagnosisService(app,
                new JdbcComponentDiagnosisDao(), new com.ekip.servis.service.PaymentService(new JdbcPaymentDao()));
        var input = List.of(new com.ekip.servis.service.ComponentDiagnosisService.Change(
                "RAM", "HIGH", "Test", "INSPECTION"));
        assertThrows(NoSuchElementException.class, () -> service.read(id, -1, UserRole.USER));
        assertThrows(NoSuchElementException.class, () -> service.save(id, -1, UserRole.TECHNICIAN, input));
        assertThrows(SecurityException.class, () -> service.save(id, owner, UserRole.USER, input));
        service.save(id, tech, UserRole.TECHNICIAN, input);
        for (String status : List.of("İNCELEMEDE","ONARIMDA","TAMAMLANDI"))
            app.updateWork(tech, id, status, null, null, null, "32");
        assertFalse(service.read(id, tech, UserRole.TECHNICIAN).editable());
        assertThrows(SecurityException.class, () -> service.save(id, tech, UserRole.TECHNICIAN, input));
        assertEquals(1, service.read(id, owner, UserRole.USER).diagnoses().size());
    }
}

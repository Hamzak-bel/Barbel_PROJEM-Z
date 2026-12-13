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
            for (String sql : List.of("DELETE FROM service_request_history WHERE service_request_id=?",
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
}

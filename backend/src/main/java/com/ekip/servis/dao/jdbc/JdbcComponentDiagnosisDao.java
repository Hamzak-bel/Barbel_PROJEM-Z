package com.ekip.servis.dao.jdbc;

import com.ekip.servis.dao.ComponentDiagnosisDao;
import com.ekip.servis.model.*;
import com.ekip.servis.util.DatabaseConnection;
import java.io.IOException;
import java.sql.*;
import java.util.*;

public final class JdbcComponentDiagnosisDao implements ComponentDiagnosisDao {
    @Override
    public List<ComponentDiagnosis> find(long requestId) throws SQLException, IOException {
        try (var c = DatabaseConnection.open()) {
            return read(c, requestId);
        }
    }

    private List<ComponentDiagnosis> read(Connection c, long requestId) throws SQLException {
        try (var query = c.prepareStatement("""
                SELECT *, UNIX_TIMESTAMP(created_at)*1000 AS created_ms,
                       UNIX_TIMESTAMP(updated_at)*1000 AS updated_ms
                FROM component_diagnoses WHERE service_request_id=? ORDER BY id
                """)) {
            query.setLong(1, requestId);
            List<ComponentDiagnosis> result = new ArrayList<>();
            try (var row = query.executeQuery()) {
                while (row.next()) {
                    result.add(new ComponentDiagnosis(row.getLong("id"), requestId,
                            HardwareComponent.valueOf(row.getString("component")),
                            DiagnosisSeverity.valueOf(row.getString("severity")), row.getString("diagnosis_note"),
                            RepairAction.valueOf(row.getString("repair_action")), row.getLong("diagnosed_by"),
                            java.time.Instant.ofEpochMilli(row.getLong("created_ms")).toString(),
                            java.time.Instant.ofEpochMilli(row.getLong("updated_ms")).toString()));
                }
            }
            return result;
        }
    }

    @Override
    public List<ComponentDiagnosis> save(long requestId, long technician, RequestStatus expected,
                                         List<ComponentDiagnosis> changes) throws SQLException, IOException {
        return JdbcTransaction.run(c -> {
            // Serialize with payment and work updates. Recheck assignment and status under the lock.
            try (var lock = c.prepareStatement("SELECT status FROM service_requests WHERE id=? AND technician_id=? FOR UPDATE")) {
                lock.setLong(1, requestId);
                lock.setLong(2, technician);
                try (var row = lock.executeQuery()) {
                    if (!row.next()) throw new NoSuchElementException("Servis talebi bulunamadı.");
                    if (!expected.name().equals(row.getString(1)))
                        throw new IllegalArgumentException("Talep durumu değişti. Yenileyin.");
                }
            }
            try (var paid = c.prepareStatement("SELECT 1 FROM payments WHERE service_request_id=?")) {
                paid.setLong(1, requestId);
                try (var row = paid.executeQuery()) {
                    if (row.next()) throw new SecurityException("Ödenmiş talep değiştirilemez.");
                }
            }
            String sql = """
                    INSERT INTO component_diagnoses
                      (service_request_id,component,severity,diagnosis_note,repair_action,diagnosed_by)
                    VALUES (?,?,?,?,?,?)
                    ON DUPLICATE KEY UPDATE severity=?, diagnosis_note=?, repair_action=?, diagnosed_by=?
                    """;
            try (var write = c.prepareStatement(sql)) {
                for (var entry : changes) {
                    write.setLong(1, requestId);
                    write.setString(2, entry.component().name());
                    for (int start : new int[]{3,7}) {
                        write.setString(start, entry.severity().name());
                        write.setString(start+1, entry.diagnosisNote());
                        write.setString(start+2, entry.repairAction().name());
                        write.setLong(start+3, technician);
                    }
                    write.addBatch();
                }
                write.executeBatch();
            }
            return read(c, requestId);
        });
    }
}

package com.ekip.servis.dao.jdbc;

import com.ekip.servis.model.*;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;

/** Small package-private mapper shared by the JDBC DAO implementations. */
final class JdbcRowMapper {
    private JdbcRowMapper() { }

    static Customer customer(ResultSet row, String prefix) throws SQLException {
        return new Customer(row.getLong(prefix + "_id"), row.getString(prefix + "_full_name"),
                row.getString(prefix + "_email"), row.getBoolean(prefix + "_active"));
    }

    static Technician technician(ResultSet row, String prefix) throws SQLException {
        User user = user(row, prefix);
        if (user instanceof Technician technician) return technician;
        throw new SQLException("Atanmış kullanıcının rolü TECHNICIAN değil.");
    }

    static User user(ResultSet row, String prefix) throws SQLException {
        try {
            UserRole role = UserRole.fromDatabase(row.getString(prefix + "_role"));
            return User.fromRole(row.getLong(prefix + "_id"), row.getString(prefix + "_full_name"),
                    row.getString(prefix + "_email"), row.getBoolean(prefix + "_active"), role);
        } catch (IllegalArgumentException ex) {
            throw new SQLException("Kullanıcı satırı geçerli bir role sahip değil.", ex);
        }
    }

    /** A full account row: id, full_name, username, email, phone, role, active, created_at. */
    static User account(ResultSet row) throws SQLException {
        try {
            return User.fromRole(row.getLong("id"), row.getString("full_name"), row.getString("username"),
                    row.getString("email"), row.getString("phone"), row.getBoolean("active"),
                    instant(row.getTimestamp("created_at")), UserRole.fromDatabase(row.getString("role")));
        } catch (IllegalArgumentException ex) {
            throw new SQLException("Kullanıcı satırı geçerli bir role sahip değil.", ex);
        }
    }

    static Device device(ResultSet row, Customer owner) throws SQLException {
        return new Device(row.getLong("device_id"), owner, row.getString("device_type"),
                row.getString("brand"), row.getString("model"), row.getString("serial_number"),
                instant(row.getTimestamp("device_created_at")));
    }

    static ServiceRequest serviceRequest(ResultSet row) throws SQLException {
        Customer owner = customer(row, "customer");
        Device device = device(row, owner);
        Technician technician = technician(row, "technician_user");
        RequestStatus status;
        try {
            status = RequestStatus.valueOf(row.getString("status"));
        } catch (IllegalArgumentException | NullPointerException ex) {
            throw new SQLException("Servis talebi bilinmeyen bir duruma sahip.", ex);
        }
        return new ServiceRequest(row.getLong("request_id"), device, technician,
                row.getString("issue_description"), status, row.getString("diagnosis"),
                row.getString("repair_notes"), row.getBigDecimal("estimated_cost"),
                row.getBigDecimal("final_cost"), instant(row.getTimestamp("request_created_at")),
                instant(row.getTimestamp("request_updated_at")));
    }

    static Instant instant(Timestamp value) { return value == null ? null : value.toInstant(); }
}

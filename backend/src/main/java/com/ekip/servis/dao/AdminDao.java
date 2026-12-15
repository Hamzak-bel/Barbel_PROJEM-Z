package com.ekip.servis.dao;

import com.ekip.servis.model.AdminAction;
import com.ekip.servis.model.Device;
import com.ekip.servis.model.Payment;
import com.ekip.servis.model.RequestStatus;
import com.ekip.servis.model.User;
import com.ekip.servis.model.UserRole;

import java.io.IOException;
import java.math.BigDecimal;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Read models and write operations of the administrator panel. Every write runs in one transaction
 * together with its admin_audit_log row, so an action is either done and recorded, or neither.
 */
public interface AdminDao {
    SystemStats stats() throws SQLException, IOException;

    /** Accounts of one role; {@code query} matches name, username or e-mail; {@code active} null means both. */
    List<AccountSummary> accounts(UserRole role, String query, Boolean active) throws SQLException, IOException;
    Optional<AccountSummary> account(long userId) throws SQLException, IOException;
    int countActive(UserRole role) throws SQLException, IOException;

    List<DeviceSummary> devices(String query, Long ownerId) throws SQLException, IOException;
    List<PaymentRecord> payments() throws SQLException, IOException;
    List<AuditEntry> audit(int limit) throws SQLException, IOException;

    /** Saves name, username, e-mail and phone of {@code changed.getId()}; the role is not written. */
    User updateProfile(long adminId, User changed, String details) throws SQLException, IOException;

    /**
     * Activates or deactivates an account. Deactivation also raises the session version, so sessions
     * opened before cannot come back after a later reactivation. With {@code transferTo} the user's open
     * requests (a technician's) move to that technician first, each with a history entry.
     */
    void setActive(long adminId, long userId, boolean active, Long transferTo) throws SQLException, IOException;

    /** Gives an open request to another active technician and records it in the request history. */
    void reassign(long adminId, long requestId, long technicianId) throws SQLException, IOException;

    void record(long adminId, AdminAction action, String targetType, long targetId, String details)
            throws SQLException, IOException;

    record AccountSummary(User user, int devices, int requests, int openRequests) { }

    record Workload(long technicianId, String name, boolean active, int open, int total) { }

    record SystemStats(int customers, int activeCustomers, int technicians, int activeTechnicians, int admins,
                       int devices, int requests, Map<RequestStatus, Integer> byStatus, List<Workload> workload,
                       int payments, BigDecimal paymentTotal) { }

    record DeviceSummary(Device device, String ownerUsername, int requests) { }

    record PaymentRecord(Payment payment, String customerName, String device, String technicianName) { }

    record AuditEntry(long id, String adminName, AdminAction action, String targetType, long targetId,
                      String details, String createdAt) { }
}

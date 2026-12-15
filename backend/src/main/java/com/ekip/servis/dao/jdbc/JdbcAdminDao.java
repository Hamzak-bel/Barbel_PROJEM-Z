package com.ekip.servis.dao.jdbc;

import com.ekip.servis.dao.AdminDao;
import com.ekip.servis.dao.DuplicateValueException;
import com.ekip.servis.model.*;
import com.ekip.servis.service.ConflictException;
import com.ekip.servis.util.DatabaseConnection;

import java.io.IOException;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.SQLIntegrityConstraintViolationException;
import java.sql.Types;
import java.util.*;

/** JDBC implementation of {@link AdminDao}. Every value reaches SQL through a PreparedStatement parameter. */
public final class JdbcAdminDao implements AdminDao {
    private static final String OPEN = "r.status NOT IN ('TAMAMLANDI','ONARILAMADI')";
    private static final String ACCOUNT_COLUMNS = "u.id,u.full_name,u.username,u.email,u.phone,u.role,u.active,u.created_at," +
            "(SELECT COUNT(*) FROM devices d WHERE d.owner_user_id=u.id) AS device_count," +
            "(SELECT COUNT(*) FROM service_requests r JOIN devices d ON d.id=r.device_id WHERE d.owner_user_id=u.id OR r.technician_id=u.id) AS request_count," +
            "(SELECT COUNT(*) FROM service_requests r JOIN devices d ON d.id=r.device_id WHERE (d.owner_user_id=u.id OR r.technician_id=u.id) AND " + OPEN + ") AS open_count ";

    @Override
    public SystemStats stats() throws SQLException, IOException {
        try (Connection c = DatabaseConnection.open()) {
            int customers = 0, activeCustomers = 0, technicians = 0, activeTechnicians = 0, admins = 0;
            try (var query = c.prepareStatement("SELECT role,active,COUNT(*) AS n FROM users GROUP BY role,active");
                 var rows = query.executeQuery()) {
                while (rows.next()) {
                    int n = rows.getInt("n");
                    boolean active = rows.getBoolean("active");
                    switch (UserRole.fromDatabase(rows.getString("role"))) {
                        case USER -> { customers += n; if (active) activeCustomers += n; }
                        case TECHNICIAN -> { technicians += n; if (active) activeTechnicians += n; }
                        case ADMIN -> admins += n;
                    }
                }
            }
            Map<RequestStatus, Integer> byStatus = new EnumMap<>(RequestStatus.class);
            for (RequestStatus status : RequestStatus.values()) byStatus.put(status, 0);
            int requests = 0;
            try (var query = c.prepareStatement("SELECT status,COUNT(*) AS n FROM service_requests GROUP BY status");
                 var rows = query.executeQuery()) {
                while (rows.next()) {
                    byStatus.put(RequestStatus.valueOf(rows.getString("status")), rows.getInt("n"));
                    requests += rows.getInt("n");
                }
            }
            List<Workload> workload = new ArrayList<>();
            try (var query = c.prepareStatement("SELECT u.id,u.full_name,u.active,COALESCE(SUM(" + OPEN + "),0) AS open_count,COUNT(r.id) AS total " +
                    "FROM users u LEFT JOIN service_requests r ON r.technician_id=u.id WHERE u.role='TECHNICIAN' " +
                    "GROUP BY u.id,u.full_name,u.active ORDER BY open_count DESC,u.id");
                 var rows = query.executeQuery()) {
                while (rows.next()) workload.add(new Workload(rows.getLong("id"), rows.getString("full_name"),
                        rows.getBoolean("active"), rows.getInt("open_count"), rows.getInt("total")));
            }
            int devices = count(c, "SELECT COUNT(*) FROM devices");
            int payments;
            BigDecimal total;
            try (var query = c.prepareStatement("SELECT COUNT(*) AS n,COALESCE(SUM(amount),0) AS total FROM payments");
                 var row = query.executeQuery()) {
                row.next();
                payments = row.getInt("n");
                total = row.getBigDecimal("total");
            }
            return new SystemStats(customers, activeCustomers, technicians, activeTechnicians, admins, devices, requests,
                    byStatus, workload, payments, total);
        }
    }

    @Override
    public List<AccountSummary> accounts(UserRole role, String query, Boolean active) throws SQLException, IOException {
        StringBuilder sql = new StringBuilder("SELECT ").append(ACCOUNT_COLUMNS).append("FROM users u WHERE u.role=?");
        List<Object> values = new ArrayList<>(List.of(role.name()));
        if (active != null) { sql.append(" AND u.active=?"); values.add(active); }
        if (query != null && !query.isBlank()) {
            sql.append(" AND (u.full_name LIKE ? OR u.username LIKE ? OR u.email LIKE ?)");
            String like = Like.contains(query);
            values.addAll(List.of(like, like, like));
        }
        sql.append(" ORDER BY u.id");
        try (Connection c = DatabaseConnection.open(); var statement = c.prepareStatement(sql.toString())) {
            for (int i = 0; i < values.size(); i++) statement.setObject(i + 1, values.get(i));
            try (var rows = statement.executeQuery()) {
                List<AccountSummary> accounts = new ArrayList<>();
                while (rows.next()) accounts.add(summary(rows));
                return accounts;
            }
        }
    }

    @Override
    public Optional<AccountSummary> account(long userId) throws SQLException, IOException {
        try (Connection c = DatabaseConnection.open();
             var statement = c.prepareStatement("SELECT " + ACCOUNT_COLUMNS + "FROM users u WHERE u.id=?")) {
            statement.setLong(1, userId);
            try (var row = statement.executeQuery()) {
                return row.next() ? Optional.of(summary(row)) : Optional.empty();
            }
        }
    }

    @Override
    public int countActive(UserRole role) throws SQLException, IOException {
        try (Connection c = DatabaseConnection.open();
             var statement = c.prepareStatement("SELECT COUNT(*) FROM users WHERE role=? AND active=1")) {
            statement.setString(1, role.name());
            try (var row = statement.executeQuery()) {
                row.next();
                return row.getInt(1);
            }
        }
    }

    @Override
    public List<DeviceSummary> devices(String query, Long ownerId) throws SQLException, IOException {
        StringBuilder sql = new StringBuilder("SELECT d.id AS device_id,d.device_type,d.brand,d.model,d.serial_number,d.created_at AS device_created_at," +
                "c.id AS customer_id,c.full_name AS customer_full_name,c.email AS customer_email,c.active AS customer_active,c.username AS owner_username," +
                "(SELECT COUNT(*) FROM service_requests r WHERE r.device_id=d.id) AS request_count " +
                "FROM devices d JOIN users c ON c.id=d.owner_user_id WHERE 1=1");
        List<Object> values = new ArrayList<>();
        if (ownerId != null) { sql.append(" AND d.owner_user_id=?"); values.add(ownerId); }
        if (query != null && !query.isBlank()) {
            sql.append(" AND (d.brand LIKE ? OR d.model LIKE ? OR d.serial_number LIKE ? OR d.device_type LIKE ? OR c.full_name LIKE ? OR c.username LIKE ?)");
            String like = Like.contains(query);
            for (int i = 0; i < 6; i++) values.add(like);
        }
        sql.append(" ORDER BY d.id DESC");
        try (Connection c = DatabaseConnection.open(); var statement = c.prepareStatement(sql.toString())) {
            for (int i = 0; i < values.size(); i++) statement.setObject(i + 1, values.get(i));
            try (var rows = statement.executeQuery()) {
                List<DeviceSummary> devices = new ArrayList<>();
                while (rows.next()) {
                    Device device = JdbcRowMapper.device(rows, JdbcRowMapper.customer(rows, "customer"));
                    devices.add(new DeviceSummary(device, rows.getString("owner_username"), rows.getInt("request_count")));
                }
                return devices;
            }
        }
    }

    @Override
    public List<PaymentRecord> payments() throws SQLException, IOException {
        String sql = "SELECT p.service_request_id,p.amount,p.payment_status,p.payment_method,p.transaction_reference,p.paid_at," +
                "c.full_name AS customer_name,CONCAT(d.brand,' ',d.model) AS device_label,t.full_name AS technician_name " +
                "FROM payments p JOIN service_requests r ON r.id=p.service_request_id JOIN devices d ON d.id=r.device_id " +
                "JOIN users c ON c.id=d.owner_user_id JOIN users t ON t.id=r.technician_id ORDER BY p.paid_at DESC,p.id DESC";
        try (Connection c = DatabaseConnection.open(); var statement = c.prepareStatement(sql); var rows = statement.executeQuery()) {
            List<PaymentRecord> payments = new ArrayList<>();
            while (rows.next()) {
                Payment payment = new Payment(rows.getLong("service_request_id"), rows.getBigDecimal("amount"),
                        PaymentStatus.valueOf(rows.getString("payment_status")), PaymentMethod.valueOf(rows.getString("payment_method")),
                        rows.getString("transaction_reference"), rows.getTimestamp("paid_at").toInstant().toString());
                payments.add(new PaymentRecord(payment, rows.getString("customer_name"), rows.getString("device_label"),
                        rows.getString("technician_name")));
            }
            return payments;
        }
    }

    @Override
    public List<AuditEntry> audit(int limit) throws SQLException, IOException {
        String sql = "SELECT a.id,a.action,a.target_type,a.target_id,a.details,a.created_at,u.full_name AS admin_name " +
                "FROM admin_audit_log a JOIN users u ON u.id=a.admin_user_id ORDER BY a.id DESC LIMIT ?";
        try (Connection c = DatabaseConnection.open(); var statement = c.prepareStatement(sql)) {
            statement.setInt(1, limit);
            try (var rows = statement.executeQuery()) {
                List<AuditEntry> entries = new ArrayList<>();
                while (rows.next()) {
                    entries.add(new AuditEntry(rows.getLong("id"), rows.getString("admin_name"),
                            AdminAction.valueOf(rows.getString("action")), rows.getString("target_type"),
                            rows.getLong("target_id"), rows.getString("details"),
                            rows.getTimestamp("created_at").toInstant().toString()));
                }
                return entries;
            }
        }
    }

    @Override
    public User updateProfile(long adminId, User changed, String details) throws SQLException, IOException {
        JdbcTransaction.run(c -> {
            // Administrator accounts are edited by their owner on the account page, never from the panel.
            try (var update = c.prepareStatement("UPDATE users SET full_name=?,username=?,email=?,phone=? WHERE id=? AND role<>'ADMIN'")) {
                update.setString(1, changed.getFullName());
                update.setString(2, changed.getUsername());
                update.setString(3, changed.getEmail());
                if (changed.getPhone() == null) update.setNull(4, Types.VARCHAR); else update.setString(4, changed.getPhone());
                update.setLong(5, changed.getId());
                if (update.executeUpdate() != 1) throw new NoSuchElementException("Hesap bulunamadı.");
            } catch (SQLIntegrityConstraintViolationException duplicate) {
                String message = String.valueOf(duplicate.getMessage()).toLowerCase(Locale.ROOT);
                throw new DuplicateValueException(message.contains("email") ? "email" : "username", duplicate);
            }
            insertAudit(c, adminId, AdminAction.PROFILE_UPDATED, "USER", changed.getId(), details);
            return null;
        });
        return account(changed.getId()).map(AccountSummary::user).orElseThrow(() -> new NoSuchElementException("Hesap bulunamadı."));
    }

    @Override
    public void setActive(long adminId, long userId, boolean active, Long transferTo) throws SQLException, IOException {
        JdbcTransaction.run(c -> {
            UserRole role;
            String name;
            try (var lock = c.prepareStatement("SELECT role,full_name FROM users WHERE id=? FOR UPDATE")) {
                lock.setLong(1, userId);
                try (var row = lock.executeQuery()) {
                    if (!row.next()) throw new NoSuchElementException("Hesap bulunamadı.");
                    role = UserRole.fromDatabase(row.getString("role"));
                    name = row.getString("full_name");
                }
            }
            if (!active && role == UserRole.ADMIN) {
                try (var admins = c.prepareStatement("SELECT COUNT(*) FROM users WHERE role='ADMIN' AND active=1 AND id<>? FOR UPDATE")) {
                    admins.setLong(1, userId);
                    try (var row = admins.executeQuery()) {
                        row.next();
                        if (row.getInt(1) == 0) throw new ConflictException("Son aktif yönetici hesabı pasif yapılamaz.");
                    }
                }
            }
            if (!active && role == UserRole.TECHNICIAN) {
                if (transferTo != null) transferOpenRequests(c, adminId, userId, name, transferTo);
                try (var open = c.prepareStatement("SELECT COUNT(*) FROM service_requests r WHERE r.technician_id=? AND " + OPEN + " FOR UPDATE")) {
                    open.setLong(1, userId);
                    try (var row = open.executeQuery()) {
                        row.next();
                        int remaining = row.getInt(1);
                        if (remaining > 0) throw new ConflictException("Teknisyenin " + remaining
                                + " açık servis talebi var. Pasif yapmadan önce bu işleri aktif bir teknisyene devredin.");
                    }
                }
            }
            // Deactivation also raises session_version: sessions opened before stay invalid after a later reactivation.
            try (var update = c.prepareStatement("UPDATE users SET active=?,session_version=session_version+? WHERE id=?")) {
                update.setBoolean(1, active);
                update.setInt(2, active ? 0 : 1);
                update.setLong(3, userId);
                update.executeUpdate();
            }
            insertAudit(c, adminId, active ? AdminAction.ACCOUNT_ACTIVATED : AdminAction.ACCOUNT_DEACTIVATED, "USER", userId,
                    name + " (" + roleName(role) + ")");
            return null;
        });
    }

    @Override
    public void reassign(long adminId, long requestId, long technicianId) throws SQLException, IOException {
        JdbcTransaction.run(c -> {
            RequestStatus status;
            long previousTechnician;
            String previousName;
            try (var lock = c.prepareStatement("SELECT r.status,r.technician_id,t.full_name FROM service_requests r " +
                    "JOIN users t ON t.id=r.technician_id WHERE r.id=? FOR UPDATE")) {
                lock.setLong(1, requestId);
                try (var row = lock.executeQuery()) {
                    if (!row.next()) throw new NoSuchElementException("Servis talebi bulunamadı.");
                    status = RequestStatus.valueOf(row.getString("status"));
                    previousTechnician = row.getLong("technician_id");
                    previousName = row.getString("full_name");
                }
            }
            if (status == RequestStatus.TAMAMLANDI || status == RequestStatus.ONARILAMADI)
                throw new ConflictException("Kapanmış (tamamlanan veya onarılamayan) servisin ataması değiştirilemez.");
            if (previousTechnician == technicianId) throw new IllegalArgumentException("Talep zaten bu teknisyene atanmış.");
            String nextName = activeTechnician(c, technicianId);
            move(c, adminId, requestId, status, technicianId, previousName, nextName, "Yönetici ataması");
            insertAudit(c, adminId, AdminAction.REQUEST_ASSIGNED, "REQUEST", requestId,
                    requestNumber(requestId) + ": " + previousName + " → " + nextName);
            return null;
        });
    }

    @Override
    public void record(long adminId, AdminAction action, String targetType, long targetId, String details)
            throws SQLException, IOException {
        JdbcTransaction.run(c -> { insertAudit(c, adminId, action, targetType, targetId, details); return null; });
    }

    private void transferOpenRequests(Connection c, long adminId, long from, String fromName, long to) throws SQLException {
        if (from == to) throw new IllegalArgumentException("İşler aynı teknisyene devredilemez.");
        String toName = activeTechnician(c, to);
        record Open(long id, RequestStatus status) { }
        List<Open> open = new ArrayList<>();
        try (var query = c.prepareStatement("SELECT r.id,r.status FROM service_requests r WHERE r.technician_id=? AND " + OPEN + " FOR UPDATE")) {
            query.setLong(1, from);
            try (var rows = query.executeQuery()) {
                while (rows.next()) open.add(new Open(rows.getLong("id"), RequestStatus.valueOf(rows.getString("status"))));
            }
        }
        for (Open request : open)
            move(c, adminId, request.id(), request.status(), to, fromName, toName, "Teknisyen pasif yapıldı, iş devredildi");
        if (!open.isEmpty()) insertAudit(c, adminId, AdminAction.REQUESTS_TRANSFERRED, "USER", from,
                open.size() + " açık iş: " + fromName + " → " + toName);
    }

    /** Changes the technician of one request; the history row keeps the status and names both technicians. */
    private void move(Connection c, long adminId, long requestId, RequestStatus status, long technicianId,
                      String fromName, String toName, String reason) throws SQLException {
        try (var update = c.prepareStatement("UPDATE service_requests SET technician_id=? WHERE id=?")) {
            update.setLong(1, technicianId);
            update.setLong(2, requestId);
            update.executeUpdate();
        }
        JdbcServiceRequestDao.append(c, requestId, adminId, status, status,
                reason + ": " + fromName + " → " + toName);
    }

    private String activeTechnician(Connection c, long technicianId) throws SQLException {
        try (var query = c.prepareStatement("SELECT full_name FROM users WHERE id=? AND role='TECHNICIAN' AND active=1 FOR UPDATE")) {
            query.setLong(1, technicianId);
            try (var row = query.executeQuery()) {
                if (!row.next()) throw new IllegalArgumentException("Seçilen teknisyen bulunamadı veya aktif değil.");
                return row.getString(1);
            }
        }
    }

    private static void insertAudit(Connection c, long adminId, AdminAction action, String targetType, long targetId,
                                    String details) throws SQLException {
        try (var insert = c.prepareStatement("INSERT INTO admin_audit_log(admin_user_id,action,target_type,target_id,details) VALUES(?,?,?,?,?)")) {
            insert.setLong(1, adminId);
            insert.setString(2, action.name());
            insert.setString(3, targetType);
            insert.setLong(4, targetId);
            String text = details == null ? null : details.length() > 1000 ? details.substring(0, 1000) : details;
            if (text == null) insert.setNull(5, Types.VARCHAR); else insert.setString(5, text);
            insert.executeUpdate();
        }
    }

    private static AccountSummary summary(ResultSet row) throws SQLException {
        return new AccountSummary(JdbcRowMapper.account(row), row.getInt("device_count"), row.getInt("request_count"),
                row.getInt("open_count"));
    }

    private static int count(Connection c, String sql) throws SQLException {
        try (PreparedStatement query = c.prepareStatement(sql); ResultSet row = query.executeQuery()) {
            row.next();
            return row.getInt(1);
        }
    }

    private static String roleName(UserRole role) {
        return switch (role) {
            case USER -> "müşteri";
            case TECHNICIAN -> "teknisyen";
            case ADMIN -> "yönetici";
        };
    }

    static String requestNumber(long id) {
        return "SR-" + String.format("%04d", id);
    }
}

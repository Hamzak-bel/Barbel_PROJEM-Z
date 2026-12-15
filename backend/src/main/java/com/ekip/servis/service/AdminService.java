package com.ekip.servis.service;

import com.ekip.servis.dao.AdminDao;
import com.ekip.servis.dao.ServiceRequestDao;
import com.ekip.servis.dao.UserDao;
import com.ekip.servis.model.*;

import java.io.IOException;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.NoSuchElementException;
import java.util.Objects;

/**
 * Administrator use cases: system figures, customer and technician accounts, assignments, devices,
 * payments and the action log. ApiAuthFilter lets only ADMIN sessions reach these endpoints; every
 * method also takes the acting administrator's id from the session and checks it again here, so the
 * service is safe even when called from somewhere else.
 *
 * <p>The administrator manages people and assignments. Diagnosis and repair stay with the assigned
 * technician: there is no method here that changes a request's status, diagnosis or cost.</p>
 */
public final class AdminService {
    private final AdminDao admin;
    private final UserDao users;
    private final ServiceRequestDao requests;
    private final AccountService accounts;

    public AdminService(AdminDao admin, UserDao users, ServiceRequestDao requests, AccountService accounts) {
        this.admin = Objects.requireNonNull(admin);
        this.users = Objects.requireNonNull(users);
        this.requests = Objects.requireNonNull(requests);
        this.accounts = Objects.requireNonNull(accounts);
    }

    /** One account with its devices and requests (a customer's own, or the requests assigned to a technician). */
    public record AccountDetail(AdminDao.AccountSummary account, List<AdminDao.DeviceSummary> devices,
                                List<ServiceRequest> requests) { }

    public AdminDao.SystemStats stats(long adminId) throws SQLException, IOException {
        requireAdmin(adminId);
        return admin.stats();
    }

    public List<AdminDao.AccountSummary> accounts(long adminId, String role, String query, String active)
            throws SQLException, IOException {
        requireAdmin(adminId);
        return admin.accounts(role(role), query, activeFilter(active));
    }

    public AccountDetail account(long adminId, long userId) throws SQLException, IOException {
        requireAdmin(adminId);
        var summary = admin.account(userId).orElseThrow(() -> new NoSuchElementException("Hesap bulunamadı."));
        return switch (summary.user().getRole()) {
            case USER -> new AccountDetail(summary, admin.devices(null, userId), requests.findAll(null, null, userId, null));
            case TECHNICIAN -> new AccountDetail(summary, List.of(), requests.findAll(null, userId, null, null));
            case ADMIN -> new AccountDetail(summary, List.of(), List.of());
        };
    }

    /** Name, username, e-mail and phone of a customer or technician. Passwords and roles cannot be set here. */
    public User updateAccount(long adminId, long userId, String fullName, String username, String email, String phone)
            throws SQLException, IOException {
        requireAdmin(adminId);
        User current = users.findById(userId).orElseThrow(() -> new NoSuchElementException("Hesap bulunamadı."));
        if (current.getRole() == UserRole.ADMIN)
            throw new SecurityException("Yönetici hesapları yalnızca sahibi tarafından Hesabım sayfasından düzenlenir.");
        User changed = accounts.checkedProfile(current, fullName, username, email, phone);
        String details = changes(current, changed);
        if (details.isEmpty()) return current;
        try {
            return admin.updateProfile(adminId, changed, current.getUsername() + ": " + details);
        } catch (com.ekip.servis.dao.DuplicateValueException duplicate) {
            String field = duplicate.getField().equals("email") ? "email" : "username";
            throw new AccountValidationException.Conflict(field, field.equals("email")
                    ? "Bu e-posta adresi başka bir hesapta kullanılıyor." : "Bu kullanıcı adı başka bir hesapta kullanılıyor.");
        }
    }

    /**
     * Activates or deactivates an account. An administrator cannot deactivate their own account, the last
     * active administrator stays active, and a technician with open requests is deactivated only together
     * with a transfer of that work to another active technician.
     */
    public void setActive(long adminId, long userId, boolean active, Long transferTo) throws SQLException, IOException {
        requireAdmin(adminId);
        if (userId == adminId && !active) throw new ConflictException("Kendi yönetici hesabınızı pasif yapamazsınız.");
        var summary = admin.account(userId).orElseThrow(() -> new NoSuchElementException("Hesap bulunamadı."));
        User user = summary.user();
        if (user.isActive() == active) return;
        if (!active && user.getRole() == UserRole.TECHNICIAN && summary.openRequests() > 0 && transferTo == null)
            throw new ConflictException("Teknisyenin " + summary.openRequests()
                    + " açık servis talebi var. Pasif yapmadan önce bu işleri aktif bir teknisyene devredin.");
        admin.setActive(adminId, userId, active, active ? null : transferTo);
    }

    /** Creates a technician with the same validation and password hashing as sign-up. */
    public User createTechnician(long adminId, AccountService.Registration input) throws SQLException, IOException {
        requireAdmin(adminId);
        User created = accounts.provisionTechnician(input);
        admin.record(adminId, AdminAction.TECHNICIAN_CREATED, "USER", created.getId(),
                created.getFullName() + " (@" + created.getUsername() + ")");
        return created;
    }

    public List<ServiceRequest> requests(long adminId, String status, Long technicianId, String query)
            throws SQLException, IOException {
        requireAdmin(adminId);
        return requests.findAll(status(status), technicianId, null, query);
    }

    /** Moves an open request to another active technician; closed requests keep their technician. */
    public void reassign(long adminId, long requestId, long technicianId) throws SQLException, IOException {
        requireAdmin(adminId);
        admin.reassign(adminId, requestId, technicianId);
    }

    public List<AdminDao.DeviceSummary> devices(long adminId, String query) throws SQLException, IOException {
        requireAdmin(adminId);
        return admin.devices(query, null);
    }

    public List<AdminDao.PaymentRecord> payments(long adminId) throws SQLException, IOException {
        requireAdmin(adminId);
        return admin.payments();
    }

    public List<AdminDao.AuditEntry> audit(long adminId) throws SQLException, IOException {
        requireAdmin(adminId);
        return admin.audit(200);
    }

    /** The session says ADMIN; the database must agree (the role or state may have changed since sign-in). */
    private void requireAdmin(long adminId) throws SQLException, IOException {
        User actor = users.findById(adminId).orElse(null);
        if (!(actor instanceof Admin) || !actor.isActive()) throw new SecurityException("Bu işlem yönetici yetkisi gerektiriyor.");
    }

    private static UserRole role(String value) {
        if (value == null || value.isBlank()) return UserRole.USER;
        try {
            return UserRole.valueOf(value.strip().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException unknown) {
            throw new IllegalArgumentException("Geçersiz rol filtresi.");
        }
    }

    private static Boolean activeFilter(String value) {
        if (value == null || value.isBlank() || value.equals("ALL")) return null;
        if (value.equals("true")) return true;
        if (value.equals("false")) return false;
        throw new IllegalArgumentException("Geçersiz hesap durumu filtresi.");
    }

    private static RequestStatus status(String value) {
        if (value == null || value.isBlank() || value.equals("ALL")) return null;
        try {
            return RequestStatus.valueOf(value.equals("INCELEMEDE") ? "İNCELEMEDE" : value);
        } catch (IllegalArgumentException unknown) {
            throw new IllegalArgumentException("Geçersiz durum filtresi.");
        }
    }

    /** Which fields changed, with old and new values; never a password, hash or session value. */
    private static String changes(User before, User after) {
        List<String> parts = new ArrayList<>();
        add(parts, "ad", before.getFullName(), after.getFullName());
        add(parts, "kullanıcı adı", before.getUsername(), after.getUsername());
        add(parts, "e-posta", before.getEmail(), after.getEmail());
        add(parts, "telefon", before.getPhone(), after.getPhone());
        return String.join("; ", parts);
    }

    private static void add(List<String> parts, String label, String before, String after) {
        if (!Objects.equals(before, after))
            parts.add(label + " " + (before == null ? "—" : before) + " → " + (after == null ? "—" : after));
    }
}

package com.ekip.servis.controller;

import com.ekip.servis.model.*;
import java.math.BigDecimal;

/** {@code email} is the field name of the original API; {@code identifier} accepts a username or an e-mail. */
record LoginInput(String identifier, String email, String password) {
    String login() { return identifier != null ? identifier : email; }
}
record RegisterInput(String fullName, String username, String email, String phone, String password, String passwordConfirm) {}
record ProfileInput(String fullName, String username, String email, String phone, String currentPassword) {}
record PasswordInput(String currentPassword, String newPassword, String newPasswordConfirm) {}
record DeviceInput(String deviceType, String brand, String model, String serialNumber) {}
record RequestInput(String deviceId, String issueDescription) {
    long id() {
        try {
            return Long.parseLong(deviceId);
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException("deviceId geçerli değil.");
        }
    }
}
record WorkInput(String status, String diagnosis, String repairNotes, String estimatedCost, String finalCost) {}
record LoginResponse(long id, String name, String username, String email, UserRole role) {
    static LoginResponse from(User u) { return new LoginResponse(u.getId(), u.getFullName(), u.getUsername(), u.getEmail(), u.getRole()); }
}
record SessionResponse(long id, UserRole role, String name, String username) {}
/** The profile of the signed-in user. Never carries the password hash or the session version. */
record AccountResponse(long id, String fullName, String username, String email, String phone, UserRole role,
                       String accountLabel, String createdAt) {
    static AccountResponse from(User u) {
        return new AccountResponse(u.getId(), u.getFullName(), u.getUsername(), u.getEmail(), u.getPhone(), u.getRole(),
                u.getAccountLabel(), u.getCreatedAt() == null ? null : u.getCreatedAt().toString());
    }
}
record Registered(String username, String message) {}
record ErrorResponse(String message, java.util.Map<String, String> fields) {}
record Created(long id, String message) {}
record Message(String message) {}

record DeviceResponse(long id, String deviceType, String brand, String model, String serialNumber, String createdAt) {
    static DeviceResponse from(Device d) {
        return new DeviceResponse(d.getId(), d.getDeviceType(), d.getBrand(), d.getModel(),
                d.getSerialNumber(), d.getCreatedAt().toString());
    }
}

record RequestResponse(long id, long deviceId, long technicianId, String issueDescription,
                       RequestStatus status, String diagnosis, String repairNotes,
                       BigDecimal estimatedCost, BigDecimal finalCost, String createdAt, String updatedAt,
                       String deviceType, String brand, String model, String serialNumber, String customerName,
                       long customerId, String technicianName) {
    static RequestResponse from(ServiceRequest r) {
        Device d = r.getDevice();
        return new RequestResponse(r.getId(), d.getId(), r.getTechnician().getId(), r.getIssueDescription(),
                r.getStatus(), r.getDiagnosis(), r.getRepairNotes(), r.getEstimatedCost(), r.getFinalCost(),
                r.getCreatedAt().toString(), r.getUpdatedAt().toString(), d.getDeviceType(),
                d.getBrand(), d.getModel(), d.getSerialNumber(), d.getOwner().getFullName(),
                d.getOwner().getId(), r.getTechnician().getFullName());
    }
}

record PaymentInput(String amount) {
    BigDecimal expected() {
        if (amount == null) return null;
        try { return new BigDecimal(amount); }
        catch (NumberFormatException e) { throw new IllegalArgumentException("Geçersiz tutar."); }
    }
}
record PaymentResponse(Payment payment, String technicianName) {}
record ComponentDiagnosisResponse(java.util.List<ComponentDiagnosis> diagnoses, boolean editable) {}

// ---- Administrator panel ----
record AdminProfileInput(String fullName, String username, String email, String phone) {}
record AssignInput(String technicianId) {
    long id() {
        try { return Long.parseLong(technicianId); }
        catch (NumberFormatException | NullPointerException ex) { throw new IllegalArgumentException("Geçerli bir teknisyen seçin."); }
    }
}
/** An account as the administrator sees it: no password hash, no session version. */
record AdminAccountResponse(long id, String fullName, String username, String email, String phone, UserRole role,
                            String accountLabel, boolean active, String createdAt, int devices, int requests, int openRequests) {
    static AdminAccountResponse from(com.ekip.servis.dao.AdminDao.AccountSummary s) {
        User u = s.user();
        return new AdminAccountResponse(u.getId(), u.getFullName(), u.getUsername(), u.getEmail(), u.getPhone(), u.getRole(),
                u.getAccountLabel(), u.isActive(), u.getCreatedAt() == null ? null : u.getCreatedAt().toString(),
                s.devices(), s.requests(), s.openRequests());
    }
}
record AdminDeviceResponse(long id, String deviceType, String brand, String model, String serialNumber, String createdAt,
                           long ownerId, String ownerName, String ownerUsername, int requests) {
    static AdminDeviceResponse from(com.ekip.servis.dao.AdminDao.DeviceSummary s) {
        Device d = s.device();
        return new AdminDeviceResponse(d.getId(), d.getDeviceType(), d.getBrand(), d.getModel(), d.getSerialNumber(),
                d.getCreatedAt().toString(), d.getOwner().getId(), d.getOwner().getFullName(), s.ownerUsername(), s.requests());
    }
}
record AdminAccountDetailResponse(AdminAccountResponse account, java.util.List<AdminDeviceResponse> devices,
                                  java.util.List<RequestResponse> requests) {}
record AuditResponse(long id, String adminName, AdminAction action, String actionLabel, String targetType, long targetId,
                     String details, String createdAt) {
    static AuditResponse from(com.ekip.servis.dao.AdminDao.AuditEntry e) {
        return new AuditResponse(e.id(), e.adminName(), e.action(), e.action().getLabel(), e.targetType(), e.targetId(),
                e.details(), e.createdAt());
    }
}

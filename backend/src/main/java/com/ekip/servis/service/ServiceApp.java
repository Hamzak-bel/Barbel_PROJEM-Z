package com.ekip.servis.service;

import com.ekip.servis.dao.*;
import com.ekip.servis.model.*;
import com.ekip.servis.util.PasswordHasher;
import java.io.IOException;
import java.math.BigDecimal;
import java.sql.SQLException;
import java.util.*;

public final class ServiceApp {
    private final UserDao users;
    private final DeviceDao devices;
    private final ServiceRequestDao requests;

    public ServiceApp(UserDao users, DeviceDao devices, ServiceRequestDao requests) {
        this.users = Objects.requireNonNull(users);
        this.devices = Objects.requireNonNull(devices);
        this.requests = Objects.requireNonNull(requests);
    }

    public User login(String email, String password) throws SQLException, IOException {
        if (email == null || password == null)
            throw new IllegalArgumentException("E-posta ve parola gerekli.");
        var credentials = users.findCredentialsByEmail(email.trim().toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new SecurityException("E-posta veya parola hatalı."));
        if (!credentials.user().isActive() || !PasswordHasher.verify(password, credentials.passwordHash()))
            throw new SecurityException("E-posta veya parola hatalı.");
        return credentials.user();
    }

    public List<Device> devices(long owner) throws SQLException, IOException {
        return devices.findByOwnerId(owner);
    }

    public long addDevice(long owner, String type, String brand, String model, String serial)
            throws SQLException, IOException {
        if (!(users.findById(owner).orElse(null) instanceof Customer customer))
            throw new SecurityException("Bu işlem kullanıcı rolü gerektiriyor.");
        Device device = new Device(null, customer, required(type, "deviceType"), required(brand, "brand"),
                required(model, "model"), required(serial, "serialNumber"), null);
        return devices.create(device).getId();
    }

    public long addRequest(long owner, long deviceId, String description) throws SQLException, IOException {
        String issue = required(description, "issueDescription");
        Device device = devices.findOwnedById(deviceId, owner)
                .orElseThrow(() -> new SecurityException("Bu cihaz için işlem yapma yetkiniz yok."));
        Technician tech = users.findFirstActiveTechnician()
                .orElseThrow(() -> new IllegalStateException("Demo technician is not configured"));
        ServiceRequest request = new ServiceRequest(null, device, tech, issue, RequestStatus.ATANDI,
                null, null, null, null, null, null);
        return requests.create(request).getId();
    }

    public List<ServiceRequest> requests(long userId, UserRole role) throws SQLException, IOException {
        return switch (role) {
            case TECHNICIAN -> requests.findByTechnicianId(userId);
            case USER -> requests.findByCustomerId(userId);
        };
    }

    public ServiceRequest request(long id, long userId, UserRole role) throws SQLException, IOException {
        var result = switch (role) {
            case TECHNICIAN -> requests.findByIdForTechnician(id, userId);
            case USER -> requests.findByIdForCustomer(id, userId);
        };
        return result.orElseThrow(() -> new NoSuchElementException("Servis talebi bulunamadı."));
    }

    public List<ServiceRequestHistory> history(long id, long userId, UserRole role) throws SQLException, IOException {
        request(id, userId, role);
        return requests.history(id);
    }

    public ServiceRequest updateWork(long technician, long id, String status, String diagnosis,
                                     String notes, String estimate, String total) throws SQLException, IOException {
        ServiceRequest current = request(id, technician, UserRole.TECHNICIAN);
        String value = required(status, "status");
        RequestStatus next = "INCELEMEDE".equals(value) ? RequestStatus.İNCELEMEDE : RequestStatus.valueOf(value);
        RequestStatus previous = current.getStatus();
        current.updateWork(next, diagnosis, notes, money(estimate), money(total));
        if (!requests.updateWork(current, previous)) throw new NoSuchElementException("Servis talebi bulunamadı.");
        return request(id, technician, UserRole.TECHNICIAN);
    }

    private static String required(String value, String key) {
        if (value == null || value.isBlank()) throw new IllegalArgumentException(key + " alanı gerekli.");
        return value.trim();
    }

    private static BigDecimal money(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            BigDecimal amount = new BigDecimal(value);
            if (amount.signum() >= 0) return amount;
        } catch (NumberFormatException ignored) {
            // The existing API uses the same message for malformed and negative amounts.
        }
        throw new IllegalArgumentException("Maliyet sıfır veya daha büyük olmalı.");
    }
}

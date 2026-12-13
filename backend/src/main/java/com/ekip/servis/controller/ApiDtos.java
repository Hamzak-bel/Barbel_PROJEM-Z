package com.ekip.servis.controller;

import com.ekip.servis.model.*;
import java.math.BigDecimal;

record LoginInput(String email, String password) {}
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
record LoginResponse(long id, String name, String email, UserRole role) {}
record SessionResponse(long id, UserRole role, String name) {}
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
                       String deviceType, String brand, String model, String serialNumber, String customerName) {
    static RequestResponse from(ServiceRequest r) {
        Device d = r.getDevice();
        return new RequestResponse(r.getId(), d.getId(), r.getTechnician().getId(), r.getIssueDescription(),
                r.getStatus(), r.getDiagnosis(), r.getRepairNotes(), r.getEstimatedCost(), r.getFinalCost(),
                r.getCreatedAt().toString(), r.getUpdatedAt().toString(), d.getDeviceType(),
                d.getBrand(), d.getModel(), d.getSerialNumber(), d.getOwner().getFullName());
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

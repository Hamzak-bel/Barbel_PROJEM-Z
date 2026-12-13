package com.ekip.servis.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Objects;

/** Current service state for one device, assigned to one technician. */
public final class ServiceRequest {
    private final Long id;
    private final Device device;
    private final Technician technician;
    private final String issueDescription;
    private RequestStatus status;
    private String diagnosis;
    private String repairNotes;
    private BigDecimal estimatedCost;
    private BigDecimal finalCost;
    private final Instant createdAt;
    private Instant updatedAt;

    public ServiceRequest(Long id, Device device, Technician technician, String issueDescription,
                          RequestStatus status, String diagnosis, String repairNotes,
                          BigDecimal estimatedCost, BigDecimal finalCost,
                          Instant createdAt, Instant updatedAt) {
        if (id != null && id <= 0) throw new IllegalArgumentException("Talep kimliği geçersiz.");
        this.id = id;
        this.device = Objects.requireNonNull(device, "Talebin cihazı gereklidir.");
        this.technician = Objects.requireNonNull(technician, "Atanmış teknisyen gereklidir.");
        this.issueDescription = User.required(issueDescription, "Arıza açıklaması");
        this.status = Objects.requireNonNull(status, "Servis durumu gereklidir.");
        this.diagnosis = optional(diagnosis);
        this.repairNotes = optional(repairNotes);
        this.estimatedCost = nonNegative(estimatedCost, "Tahmini maliyet");
        this.finalCost = nonNegative(finalCost, "Nihai maliyet");
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    /** Applies the same-status edits currently allowed by the MVP while enforcing real transitions. */
    public void updateWork(RequestStatus nextStatus, String nextDiagnosis, String nextRepairNotes,
                           BigDecimal nextEstimatedCost, BigDecimal nextFinalCost) {
        Objects.requireNonNull(nextStatus, "Servis durumu gereklidir.");
        if (nextStatus != status && !status.canTransitionTo(nextStatus)) {
            throw new IllegalArgumentException("Bu durum geçişine izin verilmiyor.");
        }
        BigDecimal validatedEstimate = nonNegative(nextEstimatedCost, "Tahmini maliyet");
        BigDecimal validatedFinalCost = nonNegative(nextFinalCost, "Nihai maliyet");
        this.status = nextStatus;
        this.diagnosis = optional(nextDiagnosis);
        this.repairNotes = optional(nextRepairNotes);
        this.estimatedCost = validatedEstimate;
        this.finalCost = validatedFinalCost;
    }

    private static String optional(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static BigDecimal nonNegative(BigDecimal value, String label) {
        if (value != null && value.signum() < 0) throw new IllegalArgumentException(label + " sıfır veya daha büyük olmalı.");
        return value;
    }

    public Long getId() { return id; }
    public Device getDevice() { return device; }
    public Technician getTechnician() { return technician; }
    public String getIssueDescription() { return issueDescription; }
    public RequestStatus getStatus() { return status; }
    public String getDiagnosis() { return diagnosis; }
    public String getRepairNotes() { return repairNotes; }
    public BigDecimal getEstimatedCost() { return estimatedCost; }
    public BigDecimal getFinalCost() { return finalCost; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}

package com.ekip.servis.model;

public record ComponentDiagnosis(Long id, long serviceRequestId, HardwareComponent component,
        DiagnosisSeverity severity, String diagnosisNote, RepairAction repairAction, long diagnosedBy,
        String createdAt, String updatedAt) {}

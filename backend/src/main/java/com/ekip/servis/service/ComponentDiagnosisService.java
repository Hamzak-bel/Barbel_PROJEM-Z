package com.ekip.servis.service;

import com.ekip.servis.dao.ComponentDiagnosisDao;
import com.ekip.servis.model.*;
import java.io.IOException;
import java.sql.SQLException;
import java.util.*;

public final class ComponentDiagnosisService {
    private final ServiceApp app;
    private final ComponentDiagnosisDao dao;
    private final PaymentService payments;

    public ComponentDiagnosisService(ServiceApp app, ComponentDiagnosisDao dao, PaymentService payments) {
        this.app = app;
        this.dao = dao;
        this.payments = payments;
    }

    public record Change(String component, String severity, String diagnosisNote, String repairAction) {}
    public record Result(List<ComponentDiagnosis> diagnoses, boolean editable) {}

    private boolean editable(ServiceRequest request, UserRole role) throws SQLException, IOException {
        return role == UserRole.TECHNICIAN && request.getStatus() != RequestStatus.TAMAMLANDI
                && request.getStatus() != RequestStatus.ONARILAMADI
                && payments.find(request.getId()).paymentStatus() == PaymentStatus.UNPAID;
    }

    public Result read(long id, long actor, UserRole role) throws SQLException, IOException {
        var request = app.request(id, actor, role);
        return new Result(dao.find(id), editable(request, role));
    }

    public Result save(long id, long actor, UserRole role, List<Change> input) throws SQLException, IOException {
        if (role != UserRole.TECHNICIAN) throw new SecurityException("Teknisyen yetkisi gerekiyor.");
        var request = app.request(id, actor, role);
        if (!editable(request, role)) throw new SecurityException("Kapanmış veya ödenmiş talep salt okunurdur.");
        var changes = validate(id, actor, input);
        return new Result(dao.save(id, actor, request.getStatus(), changes), true);
    }

    static List<ComponentDiagnosis> validate(long id, long actor, List<Change> input) {
        if (input == null || input.isEmpty() || input.size() > HardwareComponent.values().length)
            throw new IllegalArgumentException("En az bir geçerli tespit gerekli.");
        var seen = EnumSet.noneOf(HardwareComponent.class);
        List<ComponentDiagnosis> changes = new ArrayList<>();
        for (Change change : input) {
            if (change == null || change.diagnosisNote() == null || change.diagnosisNote().isBlank()
                    || change.diagnosisNote().length() > 1500)
                throw new IllegalArgumentException("Tespit açıklaması 1–1500 karakter olmalıdır.");
            HardwareComponent part;
            DiagnosisSeverity severity;
            RepairAction action;
            try {
                part = HardwareComponent.valueOf(change.component());
                severity = DiagnosisSeverity.valueOf(change.severity());
                action = RepairAction.valueOf(change.repairAction());
            } catch (IllegalArgumentException | NullPointerException e) {
                throw new IllegalArgumentException("Bileşen, seviye veya işlem geçersiz.");
            }
            if (!seen.add(part)) throw new IllegalArgumentException("Bir bileşen yalnız bir kez gönderilebilir.");
            changes.add(new ComponentDiagnosis(null, id, part, severity, change.diagnosisNote().strip(),
                    action, actor, null, null));
        }
        return changes;
    }
}

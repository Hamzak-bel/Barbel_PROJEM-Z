package com.ekip.servis.model;

/** Administrator actions that are written to admin_audit_log. */
public enum AdminAction {
    TECHNICIAN_CREATED("Teknisyen hesabı oluşturuldu"),
    ACCOUNT_ACTIVATED("Hesap aktif edildi"),
    ACCOUNT_DEACTIVATED("Hesap pasif edildi"),
    PROFILE_UPDATED("Hesap bilgileri güncellendi"),
    REQUEST_ASSIGNED("Servis talebine teknisyen atandı"),
    REQUESTS_TRANSFERRED("Açık işler başka teknisyene devredildi");

    private final String label;

    AdminAction(String label) { this.label = label; }

    public String getLabel() { return label; }
}

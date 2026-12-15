package com.ekip.servis.model;

import java.math.BigDecimal;

public record Payment(long serviceRequestId, BigDecimal amount, PaymentStatus paymentStatus,
                      PaymentMethod paymentMethod, String transactionReference, String paidAt) {
    public static Payment unpaid(long id) {
        return new Payment(id, null, PaymentStatus.UNPAID, null, null, null);
    }

    public static void validate(RequestStatus status, BigDecimal cost, BigDecimal expected) {
        if (status != RequestStatus.TAMAMLANDI || cost == null)
            throw new IllegalArgumentException("Tamamlanmış servis ve nihai tutar gerekli.");
        if (expected != null && cost.compareTo(expected) != 0)
            throw new IllegalArgumentException("Nihai tutar değişti. Talebi yenileyin.");
    }
}

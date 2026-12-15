package com.ekip.servis.service;

import com.ekip.servis.dao.PaymentDao;
import com.ekip.servis.model.*;
import java.io.IOException;
import java.math.BigDecimal;
import java.sql.SQLException;

public final class PaymentService {
    private final PaymentDao payments;

    public PaymentService(PaymentDao payments) {
        this.payments = payments;
    }

    public Payment find(long id) throws SQLException, IOException {
        return payments.find(id);
    }

    public Payment pay(long id, long user, UserRole role, BigDecimal expected) throws SQLException, IOException {
        if (role != UserRole.USER) throw new SecurityException("Yalnızca müşteri demo ödeme yapabilir.");
        return payments.pay(id, user, expected);
    }
}

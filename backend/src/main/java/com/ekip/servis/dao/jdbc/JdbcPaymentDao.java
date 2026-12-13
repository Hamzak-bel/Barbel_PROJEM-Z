package com.ekip.servis.dao.jdbc;

import com.ekip.servis.dao.PaymentDao;
import com.ekip.servis.model.*;
import com.ekip.servis.util.DatabaseConnection;
import java.io.IOException;
import java.math.BigDecimal;
import java.sql.*;
import java.util.*;

public final class JdbcPaymentDao implements PaymentDao {
    @Override
    public Payment find(long id) throws SQLException, IOException {
        try (var c = DatabaseConnection.open()) {
            return read(c, id);
        }
    }

    private Payment read(Connection c, long id) throws SQLException {
        try (var query = c.prepareStatement("SELECT * FROM payments WHERE service_request_id=?")) {
            query.setLong(1, id);
            try (var row = query.executeQuery()) {
                if (!row.next()) return Payment.unpaid(id);
                return new Payment(id, row.getBigDecimal("amount"), PaymentStatus.valueOf(row.getString("payment_status")),
                        PaymentMethod.valueOf(row.getString("payment_method")), row.getString("transaction_reference"),
                        row.getTimestamp("paid_at").toInstant().toString());
            }
        }
    }

    @Override
    public Payment pay(long id, long owner, BigDecimal expected) throws SQLException, IOException {
        return JdbcTransaction.run(c -> {
            BigDecimal cost;
            try (var lock = c.prepareStatement("SELECT r.status,r.final_cost FROM service_requests r " +
                    "JOIN devices d ON d.id=r.device_id WHERE r.id=? AND d.owner_user_id=? FOR UPDATE")) {
                lock.setLong(1, id);
                lock.setLong(2, owner);
                try (var row = lock.executeQuery()) {
                    if (!row.next()) throw new NoSuchElementException("Servis talebi bulunamadı.");
                    cost = row.getBigDecimal("final_cost");
                    Payment.validate(RequestStatus.valueOf(row.getString("status")), cost, expected);
                }
            }
            if (read(c, id).paymentStatus() == PaymentStatus.PAID)
                throw new IllegalArgumentException("Bu servis daha önce ödendi.");
            try (var insert = c.prepareStatement("INSERT INTO payments(service_request_id,amount,payment_status," +
                    "payment_method,transaction_reference) VALUES(?,?,'PAID','DEMO',?)")) {
                insert.setLong(1, id);
                insert.setBigDecimal(2, cost);
                insert.setString(3, UUID.randomUUID().toString());
                insert.executeUpdate();
            }
            return read(c, id);
        });
    }
}

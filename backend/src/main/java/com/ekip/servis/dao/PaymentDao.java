package com.ekip.servis.dao;

import com.ekip.servis.model.Payment;
import java.io.IOException;
import java.math.BigDecimal;
import java.sql.SQLException;

public interface PaymentDao {
    Payment find(long id) throws SQLException, IOException;
    Payment pay(long id, long owner, BigDecimal expected) throws SQLException, IOException;
}

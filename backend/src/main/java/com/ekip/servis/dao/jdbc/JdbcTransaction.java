package com.ekip.servis.dao.jdbc;

import com.ekip.servis.util.DatabaseConnection;
import java.io.IOException;
import java.sql.*;

final class JdbcTransaction {
    private JdbcTransaction() {}

    interface Work<T> {
        T execute(Connection connection) throws SQLException;
    }

    static <T> T run(Work<T> work) throws SQLException, IOException {
        try (Connection connection = DatabaseConnection.open()) {
            connection.setAutoCommit(false);
            try {
                T result = work.execute(connection);
                connection.commit();
                return result;
            } catch (SQLException | RuntimeException | Error failure) {
                try { connection.rollback(); }
                catch (SQLException rollback) { failure.addSuppressed(rollback); }
                throw failure;
            }
        }
    }
}

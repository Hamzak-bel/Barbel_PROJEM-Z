package com.ekip.servis.dao.jdbc;

import com.ekip.servis.dao.UserDao;
import com.ekip.servis.model.Technician;
import com.ekip.servis.model.User;
import com.ekip.servis.model.UserRole;
import com.ekip.servis.util.DatabaseConnection;

import java.io.IOException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Optional;

public final class JdbcUserDao implements UserDao {
    @Override
    public Optional<User> findById(long id) throws SQLException, IOException {
        String sql = "SELECT id,full_name,email,role,active FROM users WHERE id=?";
        try (Connection connection = DatabaseConnection.open();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setLong(1, id);
            try (ResultSet row = statement.executeQuery()) {
                return row.next() ? Optional.of(toUser(row)) : Optional.empty();
            }
        }
    }

    @Override
    public Optional<Credentials> findCredentialsByEmail(String email) throws SQLException, IOException {
        String sql = "SELECT id,full_name,email,password_hash,role,active FROM users WHERE email=?";
        try (Connection connection = DatabaseConnection.open(); PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, email);
            try (ResultSet row = statement.executeQuery()) {
                if (!row.next()) return Optional.empty();
                User user = toUser(row);
                return Optional.of(new Credentials(user, row.getString("password_hash")));
            }
        }
    }

    @Override
    public Optional<Technician> findFirstActiveTechnician() throws SQLException, IOException {
        String sql = "SELECT id AS user_id,full_name AS user_full_name,email AS user_email,role AS user_role,active AS user_active " +
                "FROM users WHERE role=? AND active=1 ORDER BY id LIMIT 1";
        try (Connection connection = DatabaseConnection.open(); PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, UserRole.TECHNICIAN.name());
            try (ResultSet row = statement.executeQuery()) {
                if (!row.next()) return Optional.empty();
                return Optional.of(JdbcRowMapper.technician(row, "user"));
            }
        }
    }

    private User toUser(ResultSet row) throws SQLException {
        try {
            return User.fromRole(row.getLong("id"), row.getString("full_name"), row.getString("email"),
                    row.getBoolean("active"), UserRole.fromDatabase(row.getString("role")));
        } catch (IllegalArgumentException ex) {
            throw new SQLException("Kullanıcı satırı geçerli bir role sahip değil.", ex);
        }
    }
}

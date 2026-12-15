package com.ekip.servis.dao.jdbc;

import com.ekip.servis.dao.DuplicateValueException;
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
import java.sql.SQLIntegrityConstraintViolationException;
import java.sql.Statement;
import java.sql.Types;
import java.util.Locale;
import java.util.Optional;

/** JDBC implementation of {@link UserDao}; every query uses a PreparedStatement. */
public final class JdbcUserDao implements UserDao {
    private static final String COLUMNS = "id,full_name,username,email,phone,role,active,session_version,created_at";

    @Override
    public Optional<User> findById(long id) throws SQLException, IOException {
        return findCredentialsById(id).map(Credentials::user);
    }

    @Override
    public Optional<Credentials> findCredentialsById(long id) throws SQLException, IOException {
        return credentials("id=?", statement -> statement.setLong(1, id));
    }

    @Override
    public Optional<Credentials> findCredentialsByEmail(String email) throws SQLException, IOException {
        return credentials("email=?", statement -> statement.setString(1, email));
    }

    @Override
    public Optional<Credentials> findCredentialsByUsername(String username) throws SQLException, IOException {
        return credentials("username=?", statement -> statement.setString(1, username));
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

    @Override
    public Optional<Technician> findTechnicianForNewRequest() throws SQLException, IOException {
        String sql = "SELECT u.id AS user_id,u.full_name AS user_full_name,u.email AS user_email,u.role AS user_role,u.active AS user_active " +
                "FROM users u LEFT JOIN service_requests r ON r.technician_id=u.id AND r.status NOT IN ('TAMAMLANDI','ONARILAMADI') " +
                "WHERE u.role=? AND u.active=1 GROUP BY u.id,u.full_name,u.email,u.role,u.active ORDER BY COUNT(r.id),u.id LIMIT 1";
        try (Connection connection = DatabaseConnection.open(); PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, UserRole.TECHNICIAN.name());
            try (ResultSet row = statement.executeQuery()) {
                if (!row.next()) return Optional.empty();
                return Optional.of(JdbcRowMapper.technician(row, "user"));
            }
        }
    }

    @Override
    public boolean isUsernameTaken(String username, Long exceptUserId) throws SQLException, IOException {
        return exists("username", username, exceptUserId);
    }

    @Override
    public boolean isEmailTaken(String email, Long exceptUserId) throws SQLException, IOException {
        return exists("email", email, exceptUserId);
    }

    @Override
    public User create(User account, String passwordHash) throws SQLException, IOException {
        String sql = "INSERT INTO users(full_name,username,email,phone,password_hash,role) VALUES(?,?,?,?,?,?)";
        try (Connection connection = DatabaseConnection.open();
             PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            statement.setString(1, account.getFullName());
            statement.setString(2, account.getUsername());
            statement.setString(3, account.getEmail());
            setNullable(statement, 4, account.getPhone());
            statement.setString(5, passwordHash);
            statement.setString(6, account.getRole().name());
            try {
                statement.executeUpdate();
            } catch (SQLIntegrityConstraintViolationException duplicate) {
                throw duplicate(duplicate);
            }
            try (ResultSet keys = statement.getGeneratedKeys()) {
                if (!keys.next()) throw new SQLException("Kullanıcı kimliği üretilemedi.");
                return findById(keys.getLong(1)).orElseThrow(() -> new SQLException("Yeni hesap okunamadı."));
            }
        }
    }

    @Override
    public User updateProfile(User account) throws SQLException, IOException {
        String sql = "UPDATE users SET full_name=?,username=?,email=?,phone=? WHERE id=?";
        try (Connection connection = DatabaseConnection.open(); PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, account.getFullName());
            statement.setString(2, account.getUsername());
            statement.setString(3, account.getEmail());
            setNullable(statement, 4, account.getPhone());
            statement.setLong(5, account.getId());
            try {
                if (statement.executeUpdate() != 1) throw new SQLException("Profil güncellenemedi.");
            } catch (SQLIntegrityConstraintViolationException duplicate) {
                throw duplicate(duplicate);
            }
        }
        return findById(account.getId()).orElseThrow(() -> new SQLException("Profil okunamadı."));
    }

    @Override
    public int updatePasswordHash(long userId, String passwordHash, boolean endSessions) throws SQLException, IOException {
        return JdbcTransaction.run(connection -> {
            String sql = "UPDATE users SET password_hash=?" + (endSessions ? ",session_version=session_version+1" : "") + " WHERE id=?";
            try (PreparedStatement statement = connection.prepareStatement(sql)) {
                statement.setString(1, passwordHash);
                statement.setLong(2, userId);
                if (statement.executeUpdate() != 1) throw new SQLException("Parola güncellenemedi.");
            }
            try (PreparedStatement version = connection.prepareStatement("SELECT session_version FROM users WHERE id=?")) {
                version.setLong(1, userId);
                try (ResultSet row = version.executeQuery()) {
                    if (!row.next()) throw new SQLException("Parola güncellenemedi.");
                    return row.getInt(1);
                }
            }
        });
    }

    private interface Binder {
        void bind(PreparedStatement statement) throws SQLException;
    }

    private Optional<Credentials> credentials(String where, Binder binder) throws SQLException, IOException {
        String sql = "SELECT " + COLUMNS + ",password_hash FROM users WHERE " + where;
        try (Connection connection = DatabaseConnection.open(); PreparedStatement statement = connection.prepareStatement(sql)) {
            binder.bind(statement);
            try (ResultSet row = statement.executeQuery()) {
                if (!row.next()) return Optional.empty();
                return Optional.of(new Credentials(toUser(row), row.getString("password_hash"), row.getInt("session_version")));
            }
        }
    }

    private boolean exists(String column, String value, Long exceptUserId) throws SQLException, IOException {
        // The column name comes from this class only, never from user input.
        String sql = "SELECT 1 FROM users WHERE " + column + "=? AND id<>? LIMIT 1";
        try (Connection connection = DatabaseConnection.open(); PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, value);
            statement.setLong(2, exceptUserId == null ? 0 : exceptUserId);
            try (ResultSet row = statement.executeQuery()) {
                return row.next();
            }
        }
    }

    private static DuplicateValueException duplicate(SQLIntegrityConstraintViolationException ex) {
        String message = String.valueOf(ex.getMessage()).toLowerCase(Locale.ROOT);
        String field = message.contains("username") ? "username" : message.contains("email") ? "email" : "account";
        return new DuplicateValueException(field, ex);
    }

    private static void setNullable(PreparedStatement statement, int index, String value) throws SQLException {
        if (value == null) statement.setNull(index, Types.VARCHAR);
        else statement.setString(index, value);
    }

    private User toUser(ResultSet row) throws SQLException {
        return JdbcRowMapper.account(row);
    }
}

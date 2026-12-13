package com.ekip.servis.dao;

import com.ekip.servis.model.Technician;
import com.ekip.servis.model.User;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Optional;

/** Persistence operations required for users and technician assignment. */
public interface UserDao {
    Optional<User> findById(long id) throws SQLException, IOException;
    Optional<Credentials> findCredentialsByEmail(String email) throws SQLException, IOException;
    Optional<Technician> findFirstActiveTechnician() throws SQLException, IOException;

    /** Sensitive authentication data stays separate from User and all API response types. */
    record Credentials(User user, String passwordHash) {
        public Credentials {
            if (user == null || passwordHash == null || passwordHash.isBlank()) {
                throw new IllegalArgumentException("Kullanıcı ve parola özeti gereklidir.");
            }
        }
    }
}

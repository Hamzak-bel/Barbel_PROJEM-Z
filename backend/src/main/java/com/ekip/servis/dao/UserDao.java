package com.ekip.servis.dao;

import com.ekip.servis.model.Technician;
import com.ekip.servis.model.User;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Optional;

/** Persistence operations for user accounts and technician assignment. */
public interface UserDao {
    Optional<User> findById(long id) throws SQLException, IOException;
    Optional<Credentials> findCredentialsById(long id) throws SQLException, IOException;
    Optional<Credentials> findCredentialsByEmail(String email) throws SQLException, IOException;
    Optional<Credentials> findCredentialsByUsername(String username) throws SQLException, IOException;
    Optional<Technician> findFirstActiveTechnician() throws SQLException, IOException;

    /**
     * The active technician who should receive a new service request: the one with the fewest open
     * requests (not TAMAMLANDI or ONARILAMADI); on a tie the oldest account. With a single
     * technician this is the same as {@link #findFirstActiveTechnician()}.
     */
    default Optional<Technician> findTechnicianForNewRequest() throws SQLException, IOException {
        return findFirstActiveTechnician();
    }

    /** Case-insensitive check; {@code exceptUserId} skips the caller's own row when editing a profile. */
    boolean isUsernameTaken(String username, Long exceptUserId) throws SQLException, IOException;
    boolean isEmailTaken(String email, Long exceptUserId) throws SQLException, IOException;

    /**
     * Inserts a new account with the role of the given user's type.
     *
     * @throws DuplicateValueException when the username or e-mail is already taken
     */
    User create(User account, String passwordHash) throws SQLException, IOException;

    /** Updates the editable profile fields (name, username, e-mail, phone) of {@code account.getId()}. */
    User updateProfile(User account) throws SQLException, IOException;

    /**
     * Stores a new password hash. With {@code endSessions} the session version is raised and returned,
     * which makes every session opened with the old password invalid.
     */
    int updatePasswordHash(long userId, String passwordHash, boolean endSessions) throws SQLException, IOException;

    /** Sensitive authentication data stays separate from User and all API response types. */
    record Credentials(User user, String passwordHash, int sessionVersion) {
        public Credentials {
            if (user == null || passwordHash == null || passwordHash.isBlank()) {
                throw new IllegalArgumentException("Kullanıcı ve parola özeti gereklidir.");
            }
        }

        public Credentials(User user, String passwordHash) {
            this(user, passwordHash, 0);
        }

        /** Keeps the hash out of logs and debugger views. */
        @Override
        public String toString() {
            return "Credentials[user=" + user.getId() + ", sessionVersion=" + sessionVersion + "]";
        }
    }
}

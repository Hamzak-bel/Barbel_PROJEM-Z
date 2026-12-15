-- 004 · Account management: username, phone, updated_at and session_version on users.
--
-- MySQL commits every ALTER TABLE on its own, so this script cannot run as one transaction.
-- Instead every step checks information_schema first and does nothing when it has already
-- been applied. If the script stops half way (power cut, lost connection) simply run it again.
--
-- Usage (choose the database explicitly; nothing here switches database):
--   mysql -u root -p --default-character-set=utf8mb4 servis_db < database/migrations/004-accounts.sql
--
-- Keeps every user id, role, password hash and every foreign key. No rows are deleted.

DELIMITER //
DROP PROCEDURE IF EXISTS barbel_migrate_004 //
CREATE PROCEDURE barbel_migrate_004()
BEGIN
  DECLARE db VARCHAR(64) DEFAULT DATABASE();

  IF db IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Select the target database before running migration 004.';
  END IF;

  -- 1. New columns, nullable first so existing rows can be filled in safely.
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_schema = db AND table_name = 'users' AND column_name = 'username') THEN
    ALTER TABLE users ADD COLUMN username VARCHAR(24) NULL AFTER full_name;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_schema = db AND table_name = 'users' AND column_name = 'phone') THEN
    ALTER TABLE users ADD COLUMN phone VARCHAR(20) NULL AFTER email;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_schema = db AND table_name = 'users' AND column_name = 'session_version') THEN
    -- Raised on every password change; older sessions that still carry the previous value are rejected.
    ALTER TABLE users ADD COLUMN session_version INT NOT NULL DEFAULT 0 AFTER active;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_schema = db AND table_name = 'users' AND column_name = 'updated_at') THEN
    ALTER TABLE users ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      ON UPDATE CURRENT_TIMESTAMP AFTER created_at;
  END IF;

  -- 2. Usernames for existing accounts. The demo accounts get readable names when those are free;
  --    every other account gets user_<id>, which is unique because the id is.
  IF NOT EXISTS (SELECT 1 FROM users WHERE username = 'barbel_musteri') THEN
    UPDATE users SET username = 'barbel_musteri'
      WHERE username IS NULL AND email = 'kullanici@servis.local' AND role = 'USER';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM users WHERE username = 'barbel_teknisyen') THEN
    UPDATE users SET username = 'barbel_teknisyen'
      WHERE username IS NULL AND email = 'teknisyen@servis.local' AND role = 'TECHNICIAN';
  END IF;
  UPDATE users SET username = CONCAT('user_', id) WHERE username IS NULL;

  -- Logins compare e-mail addresses in lower case. The column collation is already case-insensitive,
  -- so lowering cannot create a duplicate.
  UPDATE users SET email = LOWER(TRIM(email)) WHERE BINARY email <> BINARY LOWER(TRIM(email));

  -- 3. Constraints, applied only after every row has a value.
  IF EXISTS (SELECT 1 FROM users WHERE username IS NULL) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Migration 004: some users still have no username.';
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_schema = db AND table_name = 'users' AND column_name = 'username' AND is_nullable = 'YES') THEN
    ALTER TABLE users MODIFY COLUMN username VARCHAR(24) NOT NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.statistics
                 WHERE table_schema = db AND table_name = 'users' AND index_name = 'uq_users_username') THEN
    ALTER TABLE users ADD CONSTRAINT uq_users_username UNIQUE (username);
  END IF;
  -- E-mail uniqueness exists since schema v1; make sure of it on older copies too.
  IF NOT EXISTS (SELECT 1 FROM information_schema.statistics s
                 WHERE s.table_schema = db AND s.table_name = 'users' AND s.column_name = 'email'
                   AND s.non_unique = 0 AND s.seq_in_index = 1
                   AND NOT EXISTS (SELECT 1 FROM information_schema.statistics o
                                   WHERE o.table_schema = s.table_schema AND o.table_name = s.table_name
                                     AND o.index_name = s.index_name AND o.seq_in_index = 2)) THEN
    ALTER TABLE users ADD CONSTRAINT uq_users_email UNIQUE (email);
  END IF;
END //
DELIMITER ;

CALL barbel_migrate_004();
DROP PROCEDURE barbel_migrate_004;

SELECT 'Migration 004 applied' AS result, COUNT(*) AS users,
       SUM(username IS NOT NULL) AS with_username FROM users;

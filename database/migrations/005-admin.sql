-- 005 · Administrator role and the administrator action log.
--
-- MySQL commits every ALTER/CREATE TABLE on its own, so this script cannot run as one transaction.
-- Every step checks information_schema first and does nothing when it has already been applied:
-- if the script stops half way, simply run it again. Requires migration 004.
--
-- Usage (choose the database explicitly; nothing here switches database):
--   mysql -u root -p --default-character-set=utf8mb4 servis_db < database/migrations/005-admin.sql
--
-- No rows are changed or deleted. Existing roles, ids and foreign keys stay as they are.

DELIMITER //
DROP PROCEDURE IF EXISTS barbel_migrate_005 //
CREATE PROCEDURE barbel_migrate_005()
BEGIN
  DECLARE db VARCHAR(64) DEFAULT DATABASE();

  IF db IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Select the target database before running migration 005.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_schema = db AND table_name = 'users' AND column_name = 'session_version') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Apply migration 004-accounts.sql before 005.';
  END IF;

  -- 1. ADMIN joins the role list. Extending an ENUM at the end keeps every stored value.
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_schema = db AND table_name = 'users' AND column_name = 'role'
                   AND column_type LIKE '%''ADMIN''%') THEN
    ALTER TABLE users MODIFY COLUMN role ENUM('USER', 'TECHNICIAN', 'ADMIN') NOT NULL;
  END IF;

  -- 2. What administrators did: who, what, to which record, when. Never passwords, hashes or sessions.
  CREATE TABLE IF NOT EXISTS admin_audit_log (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    admin_user_id BIGINT NOT NULL,
    action VARCHAR(40) NOT NULL,
    target_type VARCHAR(20) NOT NULL,
    target_id BIGINT NOT NULL,
    details VARCHAR(1000) NULL,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    CONSTRAINT fk_audit_admin FOREIGN KEY (admin_user_id) REFERENCES users(id) ON DELETE RESTRICT,
    INDEX idx_audit_created (created_at),
    INDEX idx_audit_target (target_type, target_id)
  ) ENGINE=InnoDB;

  -- 3. Lists of active technicians and customers are filtered by role and state.
  IF NOT EXISTS (SELECT 1 FROM information_schema.statistics
                 WHERE table_schema = db AND table_name = 'users' AND index_name = 'idx_users_role_active') THEN
    ALTER TABLE users ADD INDEX idx_users_role_active (role, active);
  END IF;
END //
DELIMITER ;

CALL barbel_migrate_005();
DROP PROCEDURE barbel_migrate_005;

SELECT 'Migration 005 applied' AS result,
       (SELECT column_type FROM information_schema.columns
         WHERE table_schema = DATABASE() AND table_name = 'users' AND column_name = 'role') AS role_values,
       (SELECT COUNT(*) FROM admin_audit_log) AS audit_rows;

CREATE DATABASE IF NOT EXISTS servis_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE servis_db;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  username VARCHAR(24) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  phone VARCHAR(20) NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('USER', 'TECHNICIAN', 'ADMIN') NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  -- Raised on every password change so that sessions opened earlier stop working.
  session_version INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- The collation is case-insensitive, so "Ali" and "ali" (and two e-mails that differ only
  -- in case) count as the same value.
  CONSTRAINT uq_users_username UNIQUE (username),
  INDEX idx_users_role_active (role, active)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS devices (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  owner_user_id BIGINT NOT NULL,
  device_type VARCHAR(80) NOT NULL,
  brand VARCHAR(100) NOT NULL,
  model VARCHAR(120) NOT NULL,
  serial_number VARCHAR(120) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_devices_owner FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS service_requests (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  device_id BIGINT NOT NULL,
  technician_id BIGINT NOT NULL,
  issue_description TEXT NOT NULL,
  status ENUM('ATANDI', 'İNCELEMEDE', 'ONARIMDA', 'TAMAMLANDI', 'ONARILAMADI') NOT NULL DEFAULT 'ATANDI',
  diagnosis TEXT NULL,
  repair_notes TEXT NULL,
  estimated_cost DECIMAL(10,2) NULL,
  final_cost DECIMAL(10,2) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_requests_device FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE RESTRICT,
  CONSTRAINT fk_requests_technician FOREIGN KEY (technician_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT chk_estimated_cost CHECK (estimated_cost IS NULL OR estimated_cost >= 0),
  CONSTRAINT chk_final_cost CHECK (final_cost IS NULL OR final_cost >= 0),
  INDEX idx_requests_technician_status (technician_id, status),
  INDEX idx_requests_device_created (device_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS service_request_history (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  service_request_id BIGINT NOT NULL,
  changed_by_user_id BIGINT NOT NULL,
  previous_status VARCHAR(32) NULL,
  new_status VARCHAR(32) NOT NULL,
  note TEXT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  FOREIGN KEY (service_request_id) REFERENCES service_requests(id),
  FOREIGN KEY (changed_by_user_id) REFERENCES users(id),
  INDEX idx_history_order (service_request_id, id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payments (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  service_request_id BIGINT NOT NULL UNIQUE,
  amount DECIMAL(10,2) NOT NULL CHECK (amount >= 0),
  payment_status ENUM('PAID') NOT NULL,
  payment_method ENUM('DEMO') NOT NULL,
  transaction_reference CHAR(36) NOT NULL UNIQUE,
  paid_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  FOREIGN KEY (service_request_id) REFERENCES service_requests(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS component_diagnoses (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  service_request_id BIGINT NOT NULL,
  component ENUM('DISPLAY','LID','BEZEL','HINGES','KEYBOARD','TOUCHPAD','TOP_CASE','BOTTOM_CASE','MOTHERBOARD','CPU','GPU','RAM','SSD','COOLING_SYSTEM','HEAT_PIPES','HEATSINK','BATTERY','WIFI_MODULE','SPEAKERS','POWER_CONNECTOR','PORTS','CABLES','OTHER') NOT NULL,
  severity ENUM('LOW','MEDIUM','HIGH') NOT NULL,
  diagnosis_note VARCHAR(1500) NOT NULL,
  repair_action ENUM('INSPECTION','REPAIR','REPLACEMENT','MAINTENANCE','NO_ACTION') NOT NULL,
  diagnosed_by BIGINT NOT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_request_component (service_request_id, component),
  INDEX idx_diagnosis_technician (diagnosed_by, updated_at),
  FOREIGN KEY (service_request_id) REFERENCES service_requests(id),
  FOREIGN KEY (diagnosed_by) REFERENCES users(id)
) ENGINE=InnoDB;

-- What administrators did: who, what, to which record, when. Never passwords, hashes or sessions.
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

CREATE TABLE IF NOT EXISTS service_reviews (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  service_request_id BIGINT NOT NULL UNIQUE,
  rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment VARCHAR(1000) NOT NULL DEFAULT '',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_review_request FOREIGN KEY (service_request_id) REFERENCES service_requests(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

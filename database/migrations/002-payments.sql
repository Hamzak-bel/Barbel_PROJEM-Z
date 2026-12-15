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

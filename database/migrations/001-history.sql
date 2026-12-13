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

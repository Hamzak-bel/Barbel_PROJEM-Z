-- Removes ONLY the records created by backend/scripts/account-e2e.mjs and the browser tests:
-- accounts whose username starts with "e2e_" (or "ui_") AND whose e-mail ends with "@test.local",
-- and the devices, requests, history, diagnoses and payments that belong to them.
-- Demo accounts and every other record stay untouched. Choose the database explicitly:
--   mysql -u root -p servis_db < backend/scripts/account-e2e-cleanup.sql

CREATE TEMPORARY TABLE e2e_users AS
  SELECT id FROM users
  WHERE (username LIKE 'e2e\_%' OR username LIKE 'ui\_%') AND email LIKE '%@test.local' AND role IN ('USER', 'TECHNICIAN');

-- Only requests of test customers. If a test technician still holds a real customer's request, the
-- final DELETE of that technician fails on the foreign key and nothing real is lost.
CREATE TEMPORARY TABLE e2e_requests AS
  SELECT r.id FROM service_requests r JOIN devices d ON d.id = r.device_id WHERE d.owner_user_id IN (SELECT id FROM e2e_users);

START TRANSACTION;
DELETE FROM payments WHERE service_request_id IN (SELECT id FROM e2e_requests);
DELETE FROM component_diagnoses WHERE service_request_id IN (SELECT id FROM e2e_requests);
DELETE FROM service_request_history WHERE service_request_id IN (SELECT id FROM e2e_requests);
DELETE FROM service_requests WHERE id IN (SELECT id FROM e2e_requests);
DELETE FROM devices WHERE owner_user_id IN (SELECT id FROM e2e_users);
DELETE FROM users WHERE id IN (SELECT id FROM e2e_users);
COMMIT;

SELECT 'E2E records removed' AS result,
  (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM devices) AS devices,
  (SELECT COUNT(*) FROM service_requests) AS service_requests,
  (SELECT COUNT(*) FROM service_request_history) AS history,
  (SELECT COUNT(*) FROM payments) AS payments, (SELECT COUNT(*) FROM component_diagnoses) AS diagnoses;
DROP TEMPORARY TABLE e2e_requests;
DROP TEMPORARY TABLE e2e_users;

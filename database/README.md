# MySQL

`schema.sql` creates the MVP schema: `users` → `devices` → `service_requests`.
Apply it with MySQL Workbench or `mysql -u root -p < database/schema.sql`.
Copy `backend/database.local.properties.example` to
`backend/database.local.properties` and enter the existing local MySQL password.
The local file is ignored by Git; no password is stored in source control.

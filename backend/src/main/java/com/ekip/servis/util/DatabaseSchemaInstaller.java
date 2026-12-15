package com.ekip.servis.util;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Properties;
import java.util.Set;
import java.util.TreeSet;

/** Applies the checked-in MVP schema using credentials from the local, ignored config. */
public final class DatabaseSchemaInstaller {
    private DatabaseSchemaInstaller() { }

    public static void main(String[] args) throws IOException, SQLException {
        Properties config = new Properties();
        try (var input = Files.newInputStream(Path.of("backend", "database.local.properties"))) {
            config.load(input);
        }
        String configuredUrl = config.getProperty("db.url");
        if (configuredUrl == null || !configuredUrl.startsWith("jdbc:mysql://")) {
            throw new IllegalArgumentException("db.url must be a MySQL JDBC URL");
        }
        // Connect to the server without selecting the target schema, so CREATE DATABASE works on first run.
        String serverUrl = configuredUrl.replaceFirst("/(?:[^/?]+)?(?=\\?|$)", "/");
        if (args.length > 0 && !args[0].isBlank()) {
            serverUrl = serverUrl.replaceFirst("^(jdbc:mysql://)[^:/?]+", "$1" + args[0]);
        }
        String user = config.getProperty("db.user");
        String password = config.getProperty("db.password", "");
        String sql = Files.readString(Path.of("database", "schema.sql"));

        try (Connection connection = DriverManager.getConnection(serverUrl, user, password);
             Statement statement = connection.createStatement()) {
            int applied = 0;
            for (String command : sql.split(";")) {
                String trimmed = command.trim();
                if (!trimmed.isEmpty()) {
                    statement.execute(trimmed);
                    applied++;
                }
            }
            Set<String> tables = new TreeSet<>();
            try (var result = connection.getMetaData().getTables("servis_db", null, "%", new String[]{"TABLE"})) {
                while (result.next()) tables.add(result.getString("TABLE_NAME"));
            }
            Set<String> expected = Set.of("users", "devices", "service_requests", "service_request_history", "payments", "component_diagnoses", "admin_audit_log", "service_reviews");
            if (!tables.containsAll(expected)) {
                throw new SQLException("Schema verification failed; expected tables are missing.");
            }
            System.out.println("Database schema applied and verified (" + applied + " statements): " + tables);
        }
    }
}

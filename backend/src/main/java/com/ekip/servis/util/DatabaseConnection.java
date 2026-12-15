package com.ekip.servis.util;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Properties;

/** Opens MySQL connections using a local, untracked properties file. */
public final class DatabaseConnection {
    private DatabaseConnection() { }

    /** The local settings file (db.url, db.user, db.password, demo.seed). Never logged. */
    public static Properties settings() throws IOException {
        Properties properties = new Properties();
        try (InputStream input = Files.newInputStream(configPath())) {
            properties.load(input);
        }
        return properties;
    }

    public static Connection open() throws SQLException, IOException {
        Properties properties = settings();
        String url = required(properties, "db.url");
        String user = required(properties, "db.user");
        String password = properties.getProperty("db.password", "");
        // Explicit loading keeps Connector/J registration reliable under Tomcat's webapp classloader.
        try {
            Class.forName("com.mysql.cj.jdbc.Driver");
        } catch (ClassNotFoundException ex) {
            throw new SQLException("MySQL Connector/J is missing from the WAR.", ex);
        }
        return DriverManager.getConnection(url, user, password);
    }

    private static Path configPath() throws IOException {
        String configured = System.getProperty("servis.db.config");
        if (configured == null || configured.isBlank()) configured = System.getenv("SERVIS_DB_CONFIG");
        if (configured != null && !configured.isBlank()) return Path.of(configured);
        Path current = Path.of(System.getProperty("user.dir")).toAbsolutePath();
        while (current != null) {
            Path candidate = current.resolve(Path.of("backend", "database.local.properties"));
            if (Files.isRegularFile(candidate)) return candidate;
            current = current.getParent();
        }
        throw new IOException("backend/database.local.properties was not found from the application working directory.");
    }

    private static String required(Properties properties, String name) {
        String value = properties.getProperty(name);
        if (value == null || value.isBlank()) throw new IllegalStateException("Missing required database setting: " + name);
        return value;
    }
}

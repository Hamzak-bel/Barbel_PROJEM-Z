package com.ekip.servis.util;

import com.ekip.servis.dao.UserDao;
import com.ekip.servis.dao.jdbc.JdbcUserDao;
import com.ekip.servis.model.User;
import com.ekip.servis.model.UserRole;
import jakarta.servlet.ServletContext;
import jakarta.servlet.ServletContextEvent;
import jakarta.servlet.ServletContextListener;
import jakarta.servlet.annotation.WebListener;

import java.net.URI;
import java.sql.Connection;
import java.util.Locale;
import java.util.Properties;
import java.util.Set;

/**
 * Starts the application: builds the shared services, checks that the account migrations (004, 005)
 * have been applied and, in a local presentation setup only, makes sure the three demo accounts exist.
 *
 * <p>Demo passwords come from the environment only when creating a missing account. They are created only when {@code demo.seed=true} is
 * set in database.local.properties, or when that setting is missing and the database runs on this
 * computer (localhost). A deployment with a remote database, or with {@code demo.seed=false}, gets no
 * demo accounts; its first administrator is created with backend\scripts\create-admin.ps1.</p>
 */
@WebListener
public class DemoDataInitializer implements ServletContextListener {
    private static final Set<String> LOCAL_HOSTS = Set.of("localhost", "127.0.0.1", "::1", "[::1]");

    @Override
    public void contextInitialized(ServletContextEvent event) {
        ServletContext context = event.getServletContext();
        ApplicationServices.create().register(context);
        boolean adminReady;
        try (Connection connection = DatabaseConnection.open()) {
            var meta = connection.getMetaData();
            try (var columns = meta.getColumns(connection.getCatalog(), null, "users", "username")) {
                if (!columns.next()) {
                    context.log("users.username is missing: apply database/migrations/004-accounts.sql. Sign-in stays disabled until then.");
                    return;
                }
            }
            try (var tables = meta.getTables(connection.getCatalog(), null, "admin_audit_log", new String[]{"TABLE"})) {
                adminReady = tables.next();
            }
            if (!adminReady) context.log("admin_audit_log is missing: apply database/migrations/005-admin.sql for the administrator panel.");
        } catch (Exception ex) {
            context.log("Database check failed; sign-in stays disabled until the database configuration is fixed.", ex);
            return;
        }
        try {
            if (!demoSeedEnabled(DatabaseConnection.settings())) {
                context.log("Demo accounts are not created (demo.seed is off or the database is not local).");
                return;
            }
            UserDao users = new JdbcUserDao();
            ensure(users, "Demo Kullanıcı", "barbel_musteri", "kullanici@servis.local", "DEMO_USER_PASSWORD", UserRole.USER);
            ensure(users, "Demo Teknisyen", "barbel_teknisyen", "teknisyen@servis.local", "DEMO_TECH_PASSWORD", UserRole.TECHNICIAN);
            if (adminReady) ensure(users, "Demo Yönetici", "barbel_yonetici", "yonetici@servis.local", "DEMO_ADMIN_PASSWORD", UserRole.ADMIN);
            context.log("Demo accounts are ready.");
        } catch (Exception ex) {
            context.log("Demo account initialization failed.", ex);
        }
    }

    /** demo.seed=true/false decides; without the setting only a database on this computer gets demo accounts. */
    static boolean demoSeedEnabled(Properties settings) {
        String flag = settings.getProperty("demo.seed");
        if (flag != null && !flag.isBlank()) return Boolean.parseBoolean(flag.strip());
        String url = settings.getProperty("db.url", "");
        try {
            String host = URI.create(url.replaceFirst("^jdbc:", "")).getHost();
            return host != null && LOCAL_HOSTS.contains(host.toLowerCase(Locale.ROOT));
        } catch (IllegalArgumentException malformed) {
            return false;
        }
    }

    private static void ensure(UserDao users, String name, String username, String email, String passwordKey, UserRole role)
            throws Exception {
        if (users.findCredentialsByEmail(email).isPresent() || users.isUsernameTaken(username, null)) return;
        String password = System.getenv(passwordKey);
        if (password == null || password.isBlank()) {
            throw new IllegalStateException("Set " + passwordKey + " before creating demo accounts.");
        }
        users.create(User.fromRole(null, name, username, email, null, true, null, role), PasswordHasher.hash(password));
    }
}

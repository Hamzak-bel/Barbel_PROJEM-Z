package com.ekip.servis.cli;

import com.ekip.servis.dao.jdbc.JdbcUserDao;
import com.ekip.servis.model.UserRole;
import com.ekip.servis.service.AccountService;
import com.ekip.servis.service.AccountValidationException;
import com.ekip.servis.service.LoginThrottle;

import java.io.Console;

/**
 * Shared terminal part of {@link CreateTechnician} and {@link CreateAdmin}. There is no web endpoint
 * that creates an administrator: whoever can run Java on the project computer and read
 * backend/database.local.properties already controls the database, so the operating system and the
 * MySQL account are the access control.
 *
 * <p>Passwords are typed into the terminal without echo and never appear in command arguments, history
 * or logs. Without an interactive terminal the command stops instead of reading the password another way.</p>
 */
final class StaffCommand {
    private StaffCommand() { }

    static void run(UserRole role) {
        Console console = System.console();
        if (console == null || !isTerminal(console)) {
            System.err.println("Etkileşimli bir terminal bulunamadı. Şifre güvenli biçimde okunamayacağı için işlem durduruldu.");
            System.err.println("Komutu PowerShell veya Komut İstemi penceresinde doğrudan çalıştırın (çıktıyı yönlendirmeden).");
            System.exit(2);
            return;
        }
        var accounts = new AccountService(new JdbcUserDao(), LoginThrottle.forSignIn(), LoginThrottle.forSignIn());
        var prompt = new StaffProvisioning.Prompt() {
            @Override public String line(String label) { return console.readLine("%s: ", label); }
            @Override public char[] secret(String label) {
                char[] value = console.readPassword("%s: ", label);
                return value == null ? new char[0] : value;
            }
            @Override public void say(String message) { console.printf("%s%n", message); }
        };
        try {
            var created = new StaffProvisioning(accounts, prompt, role).run();
            System.exit(created == null ? 1 : 0);
        } catch (AccountValidationException invalid) {
            console.printf("Hesap oluşturulmadı. Bilgileri düzeltip komutu yeniden çalıştırın.%n");
            System.exit(1);
        } catch (Exception failure) {
            // No stack trace: it could print connection details. The message is enough to fix the setup.
            console.printf("Hesap oluşturulamadı: %s%n", failure.getClass().getSimpleName()
                    + " — veritabanı ayarlarını ve migration 005'i kontrol edin.");
            System.exit(3);
        }
    }

    /**
     * Java 22+ returns a Console even when input is redirected; Console.isTerminal() (Java 22) tells the
     * difference. The project targets Java 17, so the method is looked up at run time when available.
     */
    private static boolean isTerminal(Console console) {
        try {
            return (Boolean) Console.class.getMethod("isTerminal").invoke(console);
        } catch (NoSuchMethodException olderJava) {
            return true;   // Java 17–21 return null from System.console() when there is no terminal.
        } catch (ReflectiveOperationException ex) {
            return false;
        }
    }
}

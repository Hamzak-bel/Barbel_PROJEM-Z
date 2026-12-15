package com.ekip.servis.filter;

import com.ekip.servis.service.AccountService;
import com.ekip.servis.util.ApplicationServices;
import com.google.gson.Gson;
import jakarta.servlet.*;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.Map;
import java.util.Set;

/**
 * Guards every API call before it reaches the servlet:
 * <ul>
 *   <li>CSRF: requests that change data must carry the {@code X-BARBEL-Request} header. A page on another
 *   site cannot add a custom header without a CORS preflight, and this API answers no CORS requests.</li>
 *   <li>Authentication: a session is required except for health, sign-in and sign-up.</li>
 *   <li>Session version: after a password change, sessions opened with the old password are ended.</li>
 *   <li>Role checks for customer-only, technician-only and administrator-only ({@code /api/admin/*}) endpoints.
 *   Unknown roles are refused. The services check the role again.</li>
 * </ul>
 */
@WebFilter("/api/*")
public class ApiAuthFilter implements Filter {
    public static final String CSRF_HEADER = "X-BARBEL-Request";
    private static final Set<String> SAFE_METHODS = Set.of("GET", "HEAD", "OPTIONS");
    private final Gson gson = new Gson();
    private AccountService accounts;

    @Override
    public void init(FilterConfig config) {
        accounts = ApplicationServices.from(config.getServletContext()).accounts();
    }

    @Override
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain) throws IOException, ServletException {
        HttpServletRequest request = (HttpServletRequest) req;
        HttpServletResponse response = (HttpServletResponse) res;
        response.setHeader("X-Content-Type-Options", "nosniff");
        String path = request.getRequestURI().substring(request.getContextPath().length());
        String method = request.getMethod();
        if (path.equals("/api/health")) { chain.doFilter(req, res); return; }
        if (!SAFE_METHODS.contains(method) && !"1".equals(request.getHeader(CSRF_HEADER))) {
            deny(response, 403, "İstek doğrulanamadı. Sayfayı yenileyip tekrar deneyin.");
            return;
        }
        if (method.equals("POST") && (path.equals("/api/auth/login") || path.equals("/api/auth/register"))) {
            chain.doFilter(req, res);
            return;
        }
        HttpSession session = request.getSession(false);
        String role;
        Boolean current;
        try {
            role = session == null ? null : (String) session.getAttribute("role");
            if (role == null) { deny(response, 401, "Oturum açmanız gerekiyor."); return; }
            current = current(session, request);
            if (current == null) { deny(response, 500, "İşlem tamamlanamadı. Veritabanı bağlantısını kontrol edin."); return; }
            if (!current) session.invalidate();
        } catch (IllegalStateException alreadyEnded) {
            // A parallel request of the same tab ended this session a moment ago (e.g. /devices and
            // /requests after a password change elsewhere). The answer is the same: signed out.
            current = false;
            role = null;
        }
        if (!current) {
            deny(response, 401, "Oturumunuz sona erdi. Lütfen yeniden giriş yapın.");
            return;
        }
        if (!java.util.List.of("USER", "TECHNICIAN", "ADMIN").contains(role)) { session.invalidate(); deny(response, 403, "Hesap rolü tanınmıyor."); return; }
        if (path.startsWith("/api/admin/") && !role.equals("ADMIN")) { deny(response, 403, "Bu işlem yönetici yetkisi gerektiriyor."); return; }
        if (path.equals("/api/devices") && !role.equals("USER")) { deny(response, 403, "Bu işlem kullanıcı rolü gerektiriyor."); return; }
        if (path.equals("/api/requests") && method.equals("POST") && !role.equals("USER")) { deny(response, 403, "Servis talebini yalnızca kullanıcı açabilir."); return; }
        if (path.matches("/api/requests/\\d+/work") && !role.equals("TECHNICIAN")) { deny(response, 403, "Bu işlem teknisyen rolü gerektiriyor."); return; }
        chain.doFilter(req, res);
    }

    /** The account is still active and its password has not changed since this session began. */
    private Boolean current(HttpSession session, HttpServletRequest request) {
        Object id = session.getAttribute("userId");
        Object version = session.getAttribute("sessionVersion");
        if (!(id instanceof Long userId) || !(version instanceof Integer sessionVersion)) return false;
        try {
            return accounts.isSessionCurrent(userId, sessionVersion);
        } catch (Exception ex) {
            request.getServletContext().log("Session check failed", ex);
            return null;
        }
    }

    private void deny(HttpServletResponse r, int status, String message) throws IOException {
        r.setStatus(status);
        r.setContentType("application/json");
        r.setCharacterEncoding("UTF-8");
        r.getWriter().write(gson.toJson(Map.of("message", message)));
    }
}

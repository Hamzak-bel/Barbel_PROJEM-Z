package com.ekip.servis.controller;

import com.ekip.servis.model.*;
import com.ekip.servis.service.AccountService;
import com.ekip.servis.service.AccountValidationException;
import com.ekip.servis.service.AdminService;
import com.ekip.servis.service.ConflictException;
import com.ekip.servis.service.AuthenticationException;
import com.ekip.servis.service.ComponentDiagnosisService;
import com.ekip.servis.service.PaymentService;
import com.ekip.servis.service.ReviewService;
import com.ekip.servis.service.ServiceApp;
import com.ekip.servis.service.TooManyAttemptsException;
import com.ekip.servis.util.ApplicationServices;
import com.google.gson.*;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.Set;

/**
 * JSON API. Translates HTTP into service calls and service exceptions into status codes; the rules
 * themselves live in the service classes. The signed-in user always comes from the server session,
 * never from an id in the request.
 */
@WebServlet("/api/*")
public class ApiServlet extends HttpServlet {
    private static final Set<String> LOGIN_FIELDS = Set.of("identifier", "email", "password");
    private static final Set<String> REGISTER_FIELDS = Set.of("fullName", "username", "email", "phone", "password", "passwordConfirm");
    private static final Set<String> PROFILE_FIELDS = Set.of("fullName", "username", "email", "phone", "currentPassword");
    private static final Set<String> PASSWORD_FIELDS = Set.of("currentPassword", "newPassword", "newPasswordConfirm");
    private static final Set<String> ADMIN_PROFILE_FIELDS = Set.of("fullName", "username", "email", "phone");
    private static final Set<String> ASSIGN_FIELDS = Set.of("technicianId");

    private ServiceApp app;
    private AccountService accounts;
    private PaymentService payments;
    private ComponentDiagnosisService diagnoses;
    private AdminService admin;
    private ReviewService reviews;
    private record ReviewInput(JsonElement rating, JsonElement comment) {}
    private final Gson gson = new Gson();

    @Override
    public void init() {
        ApplicationServices services = ApplicationServices.from(getServletContext());
        app = services.requests();
        accounts = services.accounts();
        payments = services.payments();
        diagnoses = services.diagnoses();
        admin = services.admin();
        reviews = services.reviews();
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws IOException {
        handle(req, res);
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws IOException {
        handle(req, res);
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse res) throws IOException {
        handle(req, res);
    }

    private void handle(HttpServletRequest req, HttpServletResponse res) throws IOException {
        res.setContentType("application/json");
        res.setCharacterEncoding("UTF-8");
        try {
            Object result = dispatch(req, res);
            res.getWriter().write(gson.toJson(result));
        } catch (TooManyAttemptsException e) {
            res.setHeader("Retry-After", String.valueOf(e.getRetryAfterSeconds()));
            error(res, 429, e.getMessage(), null);
        } catch (AuthenticationException e) {
            error(res, 401, e.getMessage(), null);
        } catch (SecurityException e) {
            error(res, 403, e.getMessage(), null);
        } catch (ConflictException e) {
            error(res, 409, e.getMessage(), null);
        } catch (AccountValidationException.Conflict e) {
            error(res, 409, e.getMessage(), e.getFieldErrors());
        } catch (AccountValidationException e) {
            error(res, 400, e.getMessage(), e.getFieldErrors());
        } catch (NoSuchElementException e) {
            error(res, 404, e.getMessage(), null);
        } catch (JsonParseException e) {
            error(res, 400, "İstek gövdesi geçerli JSON değil.", null);
        } catch (IllegalArgumentException e) {
            error(res, 400, e.getMessage(), null);
        } catch (IllegalStateException e) {
            // Logout can invalidate the session during a servlet session read or update.
            if (req.getSession(false) != null) throw e;
            error(res, 401, "Oturumunuz sona erdi. Lütfen yeniden giriş yapın.", null);
        } catch (Exception e) {
            getServletContext().log("API request failed", e);
            error(res, 500, "İşlem tamamlanamadı. Veritabanı bağlantısını kontrol edin.", null);
        }
    }

    private Object dispatch(HttpServletRequest req, HttpServletResponse res) throws IOException, java.sql.SQLException {
        String path = Optional.ofNullable(req.getPathInfo()).orElse("");
        boolean post = "POST".equals(req.getMethod());
        HttpSession session = req.getSession(false);
        if (post && path.equals("/auth/login")) {
            LoginInput input = body(req, LoginInput.class, LOGIN_FIELDS);
            var signedIn = accounts.authenticate(input.login(), input.password(), req.getRemoteAddr());
            // A new session id after every sign-in: an id planted before sign-in (session fixation) is useless.
            if (session != null) session.invalidate();
            session = req.getSession(true);
            remember(session, signedIn.user(), signedIn.sessionVersion());
            return LoginResponse.from(signedIn.user());
        }
        if (post && path.equals("/auth/register")) {
            RegisterInput in = body(req, RegisterInput.class, REGISTER_FIELDS);
            // No role field exists in RegisterInput: register() always creates a customer (USER) account.
            User created = accounts.register(new AccountService.Registration(in.fullName(), in.username(), in.email(),
                    in.phone(), in.password(), in.passwordConfirm()), req.getRemoteAddr());
            res.setStatus(201);
            return new Registered(created.getUsername(), "Hesabınız başarıyla oluşturuldu, giriş yapabilirsiniz.");
        }
        // A concurrent logout can finish between ApiAuthFilter and dispatch.
        if (session == null) throw new AuthenticationException("Oturumunuz sona erdi. Lütfen yeniden giriş yapın.");
        if (post && path.equals("/auth/logout")) {
            session.invalidate();
            return new Message("Oturum kapatıldı.");
        }
        long id = (Long) session.getAttribute("userId");
        UserRole role = UserRole.valueOf((String) session.getAttribute("role"));
        boolean put = "PUT".equals(req.getMethod());
        if (path.equals("/reviews") && "GET".equals(req.getMethod())) return reviews.report(id, role);
        if (path.matches("/requests/[0-9]+/review")) {
            long key = Long.parseLong(path.split("/")[2]);
            if ("GET".equals(req.getMethod())) return reviews.read(key, id, role);
            if (post || put) {
                var json = body(req, JsonObject.class);
                if (!Set.of("rating", "comment").containsAll(json.keySet()))
                    throw new IllegalArgumentException("Bilinmeyen değerlendirme alanı.");
                var input = gson.fromJson(json, ReviewInput.class);
                var rating = input.rating();
                var comment = input.comment();
                if (rating == null || !rating.isJsonPrimitive() || !rating.getAsJsonPrimitive().isNumber()
                        || !rating.getAsString().matches("[1-5]"))
                    throw new IllegalArgumentException("1–5 yıldız seçin.");
                if (comment != null && (!comment.isJsonPrimitive() || !comment.getAsJsonPrimitive().isString()))
                    throw new IllegalArgumentException("Yorum metin olmalıdır.");
                var result = reviews.save(key, id, role, rating.getAsInt(), comment == null ? "" : comment.getAsString(), put);
                if (post) res.setStatus(201);
                return result;
            }
        }
        if (path.equals("/account")) {
            res.setHeader("Cache-Control", "no-store");
            if ("GET".equals(req.getMethod())) return AccountResponse.from(accounts.profile(id));
        }
        if (put && path.equals("/account/profile")) {
            ProfileInput in = body(req, ProfileInput.class, PROFILE_FIELDS);
            User updated = accounts.updateProfile(id, new AccountService.ProfileChange(in.fullName(), in.username(),
                    in.email(), in.phone(), in.currentPassword()));
            session.setAttribute("name", updated.getFullName());
            session.setAttribute("username", updated.getUsername());
            res.setHeader("Cache-Control", "no-store");
            return AccountResponse.from(updated);
        }
        if (post && path.equals("/account/password")) {
            PasswordInput in = body(req, PasswordInput.class, PASSWORD_FIELDS);
            int version = accounts.changePassword(id, in.currentPassword(), in.newPassword(), in.newPasswordConfirm());
            // Other sessions still carry the old version and are rejected by ApiAuthFilter; this one moves on.
            session.setAttribute("sessionVersion", version);
            req.changeSessionId();
            return new Message("Şifreniz değiştirildi. Diğer cihazlardaki oturumlarınız kapatıldı.");
        }
        // ApiAuthFilter lets only ADMIN sessions reach /api/admin; AdminService checks the account again.
        if (path.startsWith("/admin/")) return admin(req, res, path, id);
        if (path.matches("/requests/[0-9]+/diagnoses") && (put || "GET".equals(req.getMethod()))) {
            long key = Long.parseLong(path.split("/")[2]);
            res.setHeader("Cache-Control", "no-store");
            var result = put ? diagnoses.save(key, id, role, diagnosisInput(req)) : diagnoses.read(key, id, role);
            return new ComponentDiagnosisResponse(result.diagnoses(), result.editable());
        }
        if (put) throw new NoSuchElementException("API adresi bulunamadı.");
        if (path.matches("/requests/[0-9]+/payment")) {
            long key = Long.parseLong(path.split("/")[2]);
            ServiceRequest request = app.request(key, id, role);
            Payment payment = post ? payments.pay(key, id, role, body(req, PaymentInput.class).expected())
                    : payments.find(key);
            if (post) res.setStatus(201);
            res.setHeader("Cache-Control", "no-store");
            return new PaymentResponse(payment, request.getTechnician().getFullName());
        }
        if ("GET".equals(req.getMethod())) {
            if (path.equals("/auth/me"))
                return new SessionResponse(id, role, (String) session.getAttribute("name"), (String) session.getAttribute("username"));
            if (path.equals("/devices")) return app.devices(id).stream().map(DeviceResponse::from).toList();
            if (path.equals("/requests")) return app.requests(id, role).stream().map(RequestResponse::from).toList();
            if (path.matches("/requests/[0-9]+/history"))
                return app.history(Long.parseLong(path.split("/")[2]), id, role);
            if (path.matches("/requests/[0-9]+"))
                return RequestResponse.from(app.request(Long.parseLong(path.substring("/requests/".length())), id, role));
        }
        if (post && path.equals("/devices")) {
            DeviceInput d = body(req, DeviceInput.class);
            long key = app.addDevice(id, d.deviceType(), d.brand(), d.model(), d.serialNumber());
            res.setStatus(201);
            return new Created(key, "Cihaz kaydedildi.");
        }
        if (post && path.equals("/requests")) {
            RequestInput input = body(req, RequestInput.class);
            long key = app.addRequest(id, input.id(), input.issueDescription());
            res.setStatus(201);
            return new Created(key, "Servis talebi oluşturuldu.");
        }
        if (post && path.matches("/requests/[0-9]+/work")) {
            long key = Long.parseLong(path.split("/")[2]);
            WorkInput w = body(req, WorkInput.class);
            return RequestResponse.from(app.updateWork(id, key, w.status(), w.diagnosis(),
                    w.repairNotes(), w.estimatedCost(), w.finalCost()));
        }
        res.setStatus(404);
        return new Message("API adresi bulunamadı.");
    }

    private Object admin(HttpServletRequest req, HttpServletResponse res, String path, long adminId)
            throws IOException, java.sql.SQLException {
        String method = req.getMethod();
        res.setHeader("Cache-Control", "no-store");
        boolean get = "GET".equals(method), post = "POST".equals(method), put = "PUT".equals(method);
        if (get && path.equals("/admin/stats")) return admin.stats(adminId);
        if (get && path.equals("/admin/accounts"))
            return admin.accounts(adminId, req.getParameter("role"), req.getParameter("q"), req.getParameter("active"))
                    .stream().map(AdminAccountResponse::from).toList();
        if (path.matches("/admin/accounts/[0-9]+")) {
            long target = Long.parseLong(path.substring("/admin/accounts/".length()));
            if (put) {
                AdminProfileInput in = body(req, AdminProfileInput.class, ADMIN_PROFILE_FIELDS);
                admin.updateAccount(adminId, target, in.fullName(), in.username(), in.email(), in.phone());
            }
            if (get || put) {
                var detail = admin.account(adminId, target);
                return new AdminAccountDetailResponse(AdminAccountResponse.from(detail.account()),
                        detail.devices().stream().map(AdminDeviceResponse::from).toList(),
                        detail.requests().stream().map(RequestResponse::from).toList());
            }
        }
        if (post && path.matches("/admin/accounts/[0-9]+/status")) {
            long target = Long.parseLong(path.split("/")[3]);
            JsonObject in = object(req, Set.of("active", "transferTo"));
            JsonElement active = in.get("active");
            if (active == null || !active.isJsonPrimitive() || !active.getAsJsonPrimitive().isBoolean())
                throw new IllegalArgumentException("active alanı true veya false olmalı.");
            JsonElement transfer = in.get("transferTo");
            Long transferTo = transfer == null || transfer.isJsonNull() ? null : number(transfer, "transferTo");
            admin.setActive(adminId, target, active.getAsBoolean(), transferTo);
            return AdminAccountResponse.from(admin.account(adminId, target).account());
        }
        if (post && path.equals("/admin/technicians")) {
            RegisterInput in = body(req, RegisterInput.class, REGISTER_FIELDS);
            User created = admin.createTechnician(adminId, new AccountService.Registration(in.fullName(), in.username(),
                    in.email(), in.phone(), in.password(), in.passwordConfirm()));
            res.setStatus(201);
            return new Created(created.getId(), "Teknisyen hesabı oluşturuldu.");
        }
        if (get && path.equals("/admin/requests")) {
            String technician = req.getParameter("technician");
            Long technicianId = technician == null || technician.isBlank() ? null : parseId(technician, "technician");
            return admin.requests(adminId, req.getParameter("status"), technicianId, req.getParameter("q"))
                    .stream().map(RequestResponse::from).toList();
        }
        if (post && path.matches("/admin/requests/[0-9]+/assign")) {
            long request = Long.parseLong(path.split("/")[3]);
            admin.reassign(adminId, request, body(req, AssignInput.class, ASSIGN_FIELDS).id());
            return RequestResponse.from(app.request(request, adminId, UserRole.ADMIN));
        }
        if (get && path.equals("/admin/devices"))
            return admin.devices(adminId, req.getParameter("q")).stream().map(AdminDeviceResponse::from).toList();
        if (get && path.equals("/admin/payments")) return admin.payments(adminId);
        if (get && path.equals("/admin/audit")) return admin.audit(adminId).stream().map(AuditResponse::from).toList();
        throw new NoSuchElementException("API adresi bulunamadı.");
    }

    private JsonObject object(HttpServletRequest req, Set<String> allowed) throws IOException {
        req.setCharacterEncoding("UTF-8");
        JsonElement element = gson.fromJson(req.getReader(), JsonElement.class);
        if (element == null || !element.isJsonObject()) throw new IllegalArgumentException("İstek gövdesi bir JSON nesnesi olmalı.");
        for (String key : element.getAsJsonObject().keySet())
            if (!allowed.contains(key)) throw new IllegalArgumentException("Bu istekte izin verilmeyen alan: " + key);
        return element.getAsJsonObject();
    }

    private static long number(JsonElement value, String field) {
        if (value.isJsonPrimitive() && (value.getAsJsonPrimitive().isNumber() || value.getAsJsonPrimitive().isString()))
            return parseId(value.getAsString(), field);
        throw new IllegalArgumentException(field + " geçerli bir kimlik olmalı.");
    }

    private static long parseId(String value, String field) {
        try {
            long id = Long.parseLong(value.strip());
            if (id > 0) return id;
        } catch (NumberFormatException ignored) {
            // same message as a non-positive id
        }
        throw new IllegalArgumentException(field + " geçerli bir kimlik olmalı.");
    }

    private static void remember(HttpSession session, User user, int sessionVersion) {
        session.setAttribute("userId", user.getId());
        session.setAttribute("role", user.getRole().name());
        session.setAttribute("name", user.getFullName());
        session.setAttribute("username", user.getUsername());
        session.setAttribute("sessionVersion", sessionVersion);
    }

    private java.util.List<ComponentDiagnosisService.Change> diagnosisInput(HttpServletRequest req) throws IOException {
        req.setCharacterEncoding("UTF-8");
        var invalid = new IllegalArgumentException("Geçerli bir diagnoses dizisi gönderin.");
        try {
            JsonElement body = gson.fromJson(req.getReader(), JsonElement.class);
            if (body == null || !body.isJsonObject()) throw invalid;
            var rows = body.getAsJsonObject().get("diagnoses");
            if (rows == null || !rows.isJsonArray()) throw invalid;
            var changes = new java.util.ArrayList<ComponentDiagnosisService.Change>();
            for (var row : rows.getAsJsonArray()) {
                if (!row.isJsonObject()) throw invalid;
                for (String key : java.util.List.of("component","severity","diagnosisNote","repairAction")) {
                    var field = row.getAsJsonObject().get(key);
                    if (field == null || !field.isJsonPrimitive() || !field.getAsJsonPrimitive().isString()) throw invalid;
                }
                changes.add(gson.fromJson(row, ComponentDiagnosisService.Change.class));
            }
            return changes;
        } catch (JsonParseException ex) {
            throw invalid;
        }
    }

    private <T> T body(HttpServletRequest req, Class<T> type) throws IOException {
        req.setCharacterEncoding("UTF-8");
        T value = gson.fromJson(req.getReader(), type);
        return value == null ? gson.fromJson("{}", type) : value;
    }

    /**
     * Account requests accept only their own fields, each a string or null. Anything else, such as a
     * "role" or "id" sent to gain rights or to edit another account, is refused (mass assignment).
     */
    private <T> T body(HttpServletRequest req, Class<T> type, Set<String> allowed) throws IOException {
        req.setCharacterEncoding("UTF-8");
        JsonElement element = gson.fromJson(req.getReader(), JsonElement.class);
        if (element == null || element.isJsonNull()) element = new JsonObject();
        if (!element.isJsonObject()) throw new IllegalArgumentException("İstek gövdesi bir JSON nesnesi olmalı.");
        for (Map.Entry<String, JsonElement> field : element.getAsJsonObject().entrySet()) {
            if (!allowed.contains(field.getKey()))
                throw new IllegalArgumentException("Bu istekte izin verilmeyen alan: " + field.getKey());
            JsonElement value = field.getValue();
            if (!value.isJsonNull() && !(value.isJsonPrimitive() && value.getAsJsonPrimitive().isString()))
                throw new IllegalArgumentException(field.getKey() + " alanı metin olmalı.");
        }
        return gson.fromJson(element, type);
    }

    private void error(HttpServletResponse res, int status, String message, Map<String, String> fields) throws IOException {
        res.setStatus(status);
        res.getWriter().write(gson.toJson(new ErrorResponse(message == null ? "İstek reddedildi." : message, fields)));
    }
}

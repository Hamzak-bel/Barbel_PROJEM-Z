package com.ekip.servis.controller;

import com.ekip.servis.dao.jdbc.*;
import com.ekip.servis.model.*;
import com.ekip.servis.service.ServiceApp;
import com.ekip.servis.service.PaymentService;
import com.google.gson.Gson;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.NoSuchElementException;
import java.util.Optional;

@WebServlet("/api/*")
public class ApiServlet extends HttpServlet {
    private final ServiceApp app = new ServiceApp(new JdbcUserDao(), new JdbcDeviceDao(), new JdbcServiceRequestDao());
    private final PaymentService payments = new PaymentService(new JdbcPaymentDao());
    private final Gson gson = new Gson();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws IOException {
        handle(req, res);
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws IOException {
        handle(req, res);
    }

    private void handle(HttpServletRequest req, HttpServletResponse res) throws IOException {
        res.setContentType("application/json");
        res.setCharacterEncoding("UTF-8");
        try {
            Object result = dispatch(req, res);
            res.getWriter().write(gson.toJson(result));
        } catch (SecurityException e) {
            error(res, 403, e.getMessage());
        } catch (NoSuchElementException e) {
            error(res, 404, e.getMessage());
        } catch (IllegalArgumentException e) {
            error(res, 400, e.getMessage());
        } catch (Exception e) {
            getServletContext().log("API request failed", e);
            error(res, 500, "İşlem tamamlanamadı. Veritabanı bağlantısını kontrol edin.");
        }
    }

    private Object dispatch(HttpServletRequest req, HttpServletResponse res) throws IOException, java.sql.SQLException {
        String path = Optional.ofNullable(req.getPathInfo()).orElse("");
        boolean post = "POST".equals(req.getMethod());
        HttpSession session = req.getSession(false);
        if (post && path.equals("/auth/login")) {
            LoginInput input = body(req, LoginInput.class);
            User user = app.login(input.email(), input.password());
            if (session != null) session.invalidate();
            session = req.getSession(true);
            session.setAttribute("userId", user.getId());
            session.setAttribute("role", user.getRole().name());
            session.setAttribute("name", user.getFullName());
            return new LoginResponse(user.getId(), user.getFullName(), user.getEmail(), user.getRole());
        }
        if (post && path.equals("/auth/logout")) {
            session.invalidate();
            return new Message("Oturum kapatıldı.");
        }
        long id = (Long) session.getAttribute("userId");
        UserRole role = UserRole.valueOf((String) session.getAttribute("role"));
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
            if (path.equals("/auth/me")) return new SessionResponse(id, role, (String) session.getAttribute("name"));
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

    private <T> T body(HttpServletRequest req, Class<T> type) throws IOException {
        req.setCharacterEncoding("UTF-8");
        T value = gson.fromJson(req.getReader(), type);
        return value == null ? gson.fromJson("{}", type) : value;
    }

    private void error(HttpServletResponse res, int status, String message) throws IOException {
        res.setStatus(status);
        res.getWriter().write(gson.toJson(new Message(message == null ? "İstek reddedildi." : message)));
    }
}

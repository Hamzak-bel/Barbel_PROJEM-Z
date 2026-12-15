package com.ekip.servis.util;

import com.ekip.servis.dao.jdbc.JdbcAdminDao;
import com.ekip.servis.dao.jdbc.JdbcComponentDiagnosisDao;
import com.ekip.servis.dao.jdbc.JdbcDeviceDao;
import com.ekip.servis.dao.jdbc.JdbcPaymentDao;
import com.ekip.servis.dao.jdbc.JdbcServiceRequestDao;
import com.ekip.servis.dao.jdbc.JdbcUserDao;
import com.ekip.servis.service.AccountService;
import com.ekip.servis.service.AdminService;
import com.ekip.servis.service.ComponentDiagnosisService;
import com.ekip.servis.service.LoginThrottle;
import com.ekip.servis.service.PaymentService;
import com.ekip.servis.service.ServiceApp;
import com.ekip.servis.service.ReviewService;
import com.ekip.servis.dao.jdbc.JdbcReviewDao;
import jakarta.servlet.ServletContext;

import java.time.Clock;
import java.time.Duration;

/**
 * Composition root: the only place that chooses the JDBC implementations and hands them to the
 * services through their constructors. The servlet and the filter share these instances, so the
 * sign-in limiter counts attempts across all requests.
 */
public record ApplicationServices(ServiceApp requests, AccountService accounts, PaymentService payments,
                                  ComponentDiagnosisService diagnoses, AdminService admin, ReviewService reviews) {
    private static final String ATTRIBUTE = ApplicationServices.class.getName();

    public static ApplicationServices create() {
        JdbcUserDao users = new JdbcUserDao();
        JdbcServiceRequestDao requests = new JdbcServiceRequestDao();
        ServiceApp app = new ServiceApp(users, new JdbcDeviceDao(), requests);
        PaymentService payments = new PaymentService(new JdbcPaymentDao());
        // Per account: 5 wrong passwords in 15 min, then 30 s, doubling up to 15 min.
        // Per client address: a wider budget that also slows down mass sign-ups.
        LoginThrottle perAccount = LoginThrottle.forSignIn();
        LoginThrottle perClient = new LoginThrottle(Clock.systemUTC(), 30, Duration.ofMinutes(15),
                Duration.ofSeconds(30), Duration.ofMinutes(15));
        AccountService accounts = new AccountService(users, perAccount, perClient);
        return new ApplicationServices(app, accounts, payments,
                new ComponentDiagnosisService(app, new JdbcComponentDiagnosisDao(), payments),
                new AdminService(new JdbcAdminDao(), users, requests, accounts), new ReviewService(new JdbcReviewDao()));
    }

    public void register(ServletContext context) {
        context.setAttribute(ATTRIBUTE, this);
    }

    public static ApplicationServices from(ServletContext context) {
        Object value = context.getAttribute(ATTRIBUTE);
        if (value instanceof ApplicationServices services) return services;
        throw new IllegalStateException("Application services are not initialised.");
    }
}

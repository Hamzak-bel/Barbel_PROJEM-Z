package com.ekip.servis.service;

import com.ekip.servis.dao.ReviewDao;
import com.ekip.servis.model.UserRole;
import java.io.IOException;
import java.sql.SQLException;
import java.util.NoSuchElementException;

public final class ReviewService {
    private final ReviewDao dao;

    public ReviewService(ReviewDao dao) {
        this.dao = dao;
    }

    public ReviewDao.Report report(long user, UserRole role) throws SQLException, IOException {
        return switch (role) {
            case TECHNICIAN -> dao.report(user, null);
            case ADMIN -> dao.report(null, null);
            default -> throw new SecurityException("Rapor yetkiniz yok.");
        };
    }

    private ReviewDao.Request check(long id, long user, UserRole role) throws SQLException, IOException {
        if (role != UserRole.USER) throw new SecurityException("Yalnızca müşteriler değerlendirebilir.");
        var request = dao.request(id);
        if (request == null || request.owner() != user)
            throw new NoSuchElementException("Talep bulunamadı.");
        if (!"TAMAMLANDI".equals(request.status()))
            throw new ConflictException("Yalnızca tamamlanan servisler değerlendirilebilir.");
        return request;
    }

    public ReviewDao.Report read(long id, long user, UserRole role) throws SQLException, IOException {
        check(id, user, role);
        return dao.report(null, id);
    }

    public ReviewDao.Report save(long id, long user, UserRole role, int rating, String comment, boolean edit)
            throws SQLException, IOException {
        if (rating < 1 || rating > 5) throw new IllegalArgumentException("1–5 yıldız seçin.");
        if (comment == null) comment = "";
        if (comment.length() > 1000) throw new IllegalArgumentException("Yorum en fazla 1000 karakter olabilir.");
        if (check(id, user, role).reviewed() != edit || !dao.save(id, user, rating, comment.strip(), edit))
            throw new ConflictException("Değerlendirme durumu değişti. Sayfayı yenileyin.");
        return dao.report(null, id);
    }
}

package com.ekip.servis.dao.jdbc;

import com.ekip.servis.dao.ReviewDao;
import com.ekip.servis.model.Review;
import com.ekip.servis.util.DatabaseConnection;
import java.io.IOException;
import java.sql.*;
import java.util.ArrayList;

public final class JdbcReviewDao implements ReviewDao {
    @Override
    public Request request(long requestId) throws SQLException, IOException {
        String sql = """
                SELECT d.owner_user_id, r.status, v.id IS NOT NULL
                FROM service_requests r JOIN devices d ON d.id=r.device_id
                LEFT JOIN service_reviews v ON v.service_request_id=r.id WHERE r.id=?
                """;
        try (var db = DatabaseConnection.open(); var ps = db.prepareStatement(sql)) {
            ps.setLong(1, requestId);
            try (var rs = ps.executeQuery()) {
                return rs.next() ? new Request(rs.getLong(1), rs.getString(2), rs.getBoolean(3)) : null;
            }
        }
    }

    @Override
    public Report report(Long technicianId, Long requestId) throws SQLException, IOException {
        // The left join counts unrated completions in the same snapshot.
        String sql = """
                SELECT r.id, t.id, t.full_name, CONCAT(d.brand,' ',d.model),
                       v.rating,v.comment,v.created_at,v.updated_at,v.is_demo
                FROM service_requests r JOIN devices d ON d.id=r.device_id
                JOIN users t ON t.id=r.technician_id
                LEFT JOIN service_reviews v ON v.service_request_id=r.id
                WHERE r.status='TAMAMLANDI' AND (? IS NULL OR t.id=?) AND (? IS NULL OR r.id=?)
                ORDER BY v.created_at DESC, v.id DESC
                """;
        var reviews = new ArrayList<Review>();
        int completed = 0;
        try (var db = DatabaseConnection.open(); var ps = db.prepareStatement(sql)) {
            ps.setObject(1, technicianId);
            ps.setObject(2, technicianId);
            ps.setObject(3, requestId);
            ps.setObject(4, requestId);
            try (var rs = ps.executeQuery()) {
                while (rs.next()) {
                    completed++;
                    if (rs.getObject(5) != null)
                        reviews.add(new Review(rs.getLong(1), rs.getLong(2), rs.getString(3), rs.getString(4),
                                rs.getInt(5), rs.getString(6), rs.getTimestamp(7).toInstant().toString(),
                                rs.getTimestamp(8).toInstant().toString(), rs.getBoolean(9)));
                }
            }
        }
        return new Report(reviews, completed);
    }

    @Override
    public boolean save(long requestId, long owner, int rating, String comment, boolean edit)
            throws SQLException, IOException {
        // Repeat eligibility in the write itself to guard concurrent changes.
        String sql = (edit ? """
                UPDATE service_reviews v JOIN service_requests r ON r.id=v.service_request_id
                JOIN devices d ON d.id=r.device_id SET v.rating=?, v.comment=?, v.is_demo=FALSE
                """ : """
                INSERT INTO service_reviews(rating, comment, service_request_id)
                SELECT ?,?,r.id FROM service_requests r JOIN devices d ON d.id=r.device_id
                """) + " WHERE r.id=? AND d.owner_user_id=? AND r.status='TAMAMLANDI'";
        try (var db = DatabaseConnection.open(); var ps = db.prepareStatement(sql)) {
            ps.setInt(1, rating);
            ps.setString(2, comment);
            ps.setLong(3, requestId);
            ps.setLong(4, owner);
            return ps.executeUpdate() == 1;
        } catch (SQLIntegrityConstraintViolationException ex) {
            if (ex.getErrorCode() == 1062) return false;
            throw ex;
        }
    }
}

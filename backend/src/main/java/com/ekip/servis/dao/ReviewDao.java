package com.ekip.servis.dao;

import com.ekip.servis.model.Review;
import java.io.IOException;
import java.sql.SQLException;
import java.util.List;

public interface ReviewDao {
    record Request(long owner, String status, boolean reviewed) {}
    record Report(List<Review> reviews, int completed) {}

    Request request(long requestId) throws SQLException, IOException;
    Report report(Long technicianId, Long requestId) throws SQLException, IOException;
    boolean save(long requestId, long owner, int rating, String comment, boolean edit) throws SQLException, IOException;
}

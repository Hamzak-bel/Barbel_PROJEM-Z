package com.ekip.servis.dao.jdbc;

import com.ekip.servis.dao.ServiceRequestDao;
import com.ekip.servis.model.*;
import com.ekip.servis.util.DatabaseConnection;

import java.io.IOException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Types;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public final class JdbcServiceRequestDao implements ServiceRequestDao {
    private static final String SELECT_REQUEST = "SELECT r.id AS request_id,r.device_id,r.technician_id,r.issue_description,r.status,r.diagnosis,r.repair_notes,r.estimated_cost,r.final_cost," +
            "r.created_at AS request_created_at,r.updated_at AS request_updated_at," +
            "d.device_type,d.brand,d.model,d.serial_number,d.created_at AS device_created_at," +
            "c.id AS customer_id,c.full_name AS customer_full_name,c.email AS customer_email,c.active AS customer_active," +
            "t.id AS technician_user_id,t.full_name AS technician_user_full_name,t.email AS technician_user_email,t.active AS technician_user_active,t.role AS technician_user_role " +
            "FROM service_requests r JOIN devices d ON d.id=r.device_id " +
            "JOIN users c ON c.id=d.owner_user_id JOIN users t ON t.id=r.technician_id ";

    @Override
    public ServiceRequest create(ServiceRequest request) throws SQLException, IOException {
        return JdbcTransaction.run(connection -> insert(connection, request));
    }

    private ServiceRequest insert(Connection connection, ServiceRequest request) throws SQLException {
        String sql = "INSERT INTO service_requests(device_id,technician_id,issue_description,status,diagnosis,repair_notes,estimated_cost,final_cost) VALUES(?,?,?,?,?,?,?,?)";
        try (PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            statement.setLong(1, request.getDevice().getId());
            statement.setLong(2, request.getTechnician().getId());
            statement.setString(3, request.getIssueDescription());
            statement.setString(4, request.getStatus().name());
            statement.setString(5, request.getDiagnosis());
            statement.setString(6, request.getRepairNotes());
            setCost(statement, 7, request.getEstimatedCost());
            setCost(statement, 8, request.getFinalCost());
            statement.executeUpdate();
            try (ResultSet keys = statement.getGeneratedKeys()) {
                if (!keys.next()) throw new SQLException("Talep kimliği üretilemedi.");
                append(connection, keys.getLong(1), request.getDevice().getOwner().getId(), null, request.getStatus());
                return new ServiceRequest(keys.getLong(1), request.getDevice(), request.getTechnician(),
                        request.getIssueDescription(), request.getStatus(), request.getDiagnosis(), request.getRepairNotes(),
                        request.getEstimatedCost(), request.getFinalCost(), request.getCreatedAt(), request.getUpdatedAt());
            }
        }
    }

    @Override
    public List<ServiceRequest> findByCustomerId(long customerId) throws SQLException, IOException {
        return list(SELECT_REQUEST + "WHERE d.owner_user_id=? ORDER BY r.updated_at DESC", customerId);
    }

    @Override
    public List<ServiceRequest> findByTechnicianId(long technicianId) throws SQLException, IOException {
        return list(SELECT_REQUEST + "WHERE r.technician_id=? ORDER BY r.updated_at DESC", technicianId);
    }

    @Override
    public Optional<ServiceRequest> findByIdForCustomer(long requestId, long customerId) throws SQLException, IOException {
        return one(SELECT_REQUEST + "WHERE r.id=? AND d.owner_user_id=?", requestId, customerId);
    }

    @Override
    public Optional<ServiceRequest> findByIdForTechnician(long requestId, long technicianId) throws SQLException, IOException {
        return one(SELECT_REQUEST + "WHERE r.id=? AND r.technician_id=?", requestId, technicianId);
    }

    @Override
    public Optional<ServiceRequest> findById(long requestId) throws SQLException, IOException {
        try (Connection connection = DatabaseConnection.open();
             PreparedStatement statement = connection.prepareStatement(SELECT_REQUEST + "WHERE r.id=?")) {
            statement.setLong(1, requestId);
            try (ResultSet row = statement.executeQuery()) {
                return row.next() ? Optional.of(JdbcRowMapper.serviceRequest(row)) : Optional.empty();
            }
        }
    }

    @Override
    public List<ServiceRequest> findAll(RequestStatus status, Long technicianId, Long customerId, String query)
            throws SQLException, IOException {
        StringBuilder sql = new StringBuilder(SELECT_REQUEST).append("WHERE 1=1");
        List<Object> values = new ArrayList<>();
        if (status != null) { sql.append(" AND r.status=?"); values.add(status.name()); }
        if (technicianId != null) { sql.append(" AND r.technician_id=?"); values.add(technicianId); }
        if (customerId != null) { sql.append(" AND d.owner_user_id=?"); values.add(customerId); }
        if (query != null && !query.isBlank()) {
            String like = Like.contains(query);
            sql.append(" AND (CAST(r.id AS CHAR)=? OR c.full_name LIKE ? OR c.username LIKE ? OR c.email LIKE ?")
               .append(" OR d.brand LIKE ? OR d.model LIKE ? OR d.serial_number LIKE ?)");
            values.add(Like.requestNumber(query));
            for (int i = 0; i < 6; i++) values.add(like);
        }
        sql.append(" ORDER BY r.created_at DESC, r.id DESC");
        try (Connection connection = DatabaseConnection.open(); PreparedStatement statement = connection.prepareStatement(sql.toString())) {
            for (int i = 0; i < values.size(); i++) statement.setObject(i + 1, values.get(i));
            try (ResultSet rows = statement.executeQuery()) {
                List<ServiceRequest> requests = new ArrayList<>();
                while (rows.next()) requests.add(JdbcRowMapper.serviceRequest(rows));
                return requests;
            }
        }
    }

    @Override
    public boolean updateWork(ServiceRequest request, RequestStatus previous) throws SQLException, IOException {
        return JdbcTransaction.run(connection -> {
            try (var lock = connection.prepareStatement(
                    "SELECT status,final_cost FROM service_requests WHERE id=? AND technician_id=? FOR UPDATE")) {
                lock.setLong(1, request.getId());
                lock.setLong(2, request.getTechnician().getId());
                try (var row = lock.executeQuery()) {
                    if (!row.next()) return false;
                    if (!previous.name().equals(row.getString("status")))
                        throw new IllegalArgumentException("Durum değişti. Talebi yenileyin.");
                    try (var paid = connection.prepareStatement("SELECT amount FROM payments WHERE service_request_id=?")) {
                        paid.setLong(1, request.getId());
                        try (var payment = paid.executeQuery()) {
                            if (payment.next() && (request.getFinalCost() == null ||
                                    payment.getBigDecimal("amount").compareTo(request.getFinalCost()) != 0))
                                throw new IllegalArgumentException("Ödenmiş servisin nihai tutarı değiştirilemez.");
                        }
                    }
                }
            }
            if (!update(connection, request)) return false;
            if (previous != request.getStatus())
                append(connection, request.getId(), request.getTechnician().getId(), previous, request.getStatus());
            return true;
        });
    }

    static void append(Connection connection, long id, long actor, RequestStatus previous,
                       RequestStatus next) throws SQLException {
        append(connection, id, actor, previous, next, null);
    }

    /** One history row, written on the caller's connection so it commits or rolls back with the change. */
    static void append(Connection connection, long id, long actor, RequestStatus previous,
                       RequestStatus next, String note) throws SQLException {
        try (var statement = connection.prepareStatement(
                "INSERT INTO service_request_history(service_request_id,changed_by_user_id,previous_status,new_status,note) VALUES(?,?,?,?,?)")) {
            statement.setLong(1, id);
            statement.setLong(2, actor);
            statement.setString(3, previous == null ? null : previous.name());
            statement.setString(4, next.name());
            if (note == null) statement.setNull(5, Types.VARCHAR); else statement.setString(5, note);
            statement.executeUpdate();
        }
    }

    @Override
    public List<ServiceRequestHistory> history(long id) throws SQLException, IOException {
        try (var c = DatabaseConnection.open();
             var query = c.prepareStatement("SELECT h.id,h.previous_status,h.new_status,h.note,h.created_at,u.full_name AS actor_name,u.role AS actor_role " +
                     "FROM service_request_history h JOIN users u ON u.id=h.changed_by_user_id WHERE h.service_request_id=? ORDER BY h.id")) {
            query.setLong(1, id);
            List<ServiceRequestHistory> events = new ArrayList<>();
            try (var row = query.executeQuery()) {
                while (row.next()) {
                    String old = row.getString("previous_status");
                    events.add(new ServiceRequestHistory(row.getLong("id"), old == null ? null : RequestStatus.valueOf(old),
                            RequestStatus.valueOf(row.getString("new_status")), row.getString("note"),
                            row.getTimestamp("created_at").toInstant().toString(), row.getString("actor_name"),
                            UserRole.fromDatabase(row.getString("actor_role"))));
                }
            }
            return events;
        }
    }

    private boolean update(Connection connection, ServiceRequest request) throws SQLException {
        String sql = "UPDATE service_requests SET status=?,diagnosis=?,repair_notes=?,estimated_cost=?,final_cost=? WHERE id=? AND technician_id=?";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, request.getStatus().name());
            statement.setString(2, request.getDiagnosis());
            statement.setString(3, request.getRepairNotes());
            setCost(statement, 4, request.getEstimatedCost());
            setCost(statement, 5, request.getFinalCost());
            statement.setLong(6, request.getId());
            statement.setLong(7, request.getTechnician().getId());
            return statement.executeUpdate() == 1;
        }
    }

    private List<ServiceRequest> list(String sql, long id) throws SQLException, IOException {
        try (Connection connection = DatabaseConnection.open(); PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setLong(1, id);
            try (ResultSet rows = statement.executeQuery()) {
                List<ServiceRequest> requests = new ArrayList<>();
                while (rows.next()) requests.add(JdbcRowMapper.serviceRequest(rows));
                return requests;
            }
        }
    }

    private Optional<ServiceRequest> one(String sql, long requestId, long ownerId) throws SQLException, IOException {
        try (Connection connection = DatabaseConnection.open(); PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setLong(1, requestId);
            statement.setLong(2, ownerId);
            try (ResultSet row = statement.executeQuery()) {
                return row.next() ? Optional.of(JdbcRowMapper.serviceRequest(row)) : Optional.empty();
            }
        }
    }

    private static void setCost(PreparedStatement statement, int index, java.math.BigDecimal value) throws SQLException {
        if (value == null) statement.setNull(index, Types.DECIMAL);
        else statement.setBigDecimal(index, value);
    }
}

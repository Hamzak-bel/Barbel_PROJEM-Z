package com.ekip.servis.dao;

import com.ekip.servis.model.*;

import java.io.IOException;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

/** Persistence operations scoped to the customer or assigned technician, plus unscoped reads for administrators. */
public interface ServiceRequestDao {
    ServiceRequest create(ServiceRequest request) throws SQLException, IOException;
    List<ServiceRequest> findByCustomerId(long customerId) throws SQLException, IOException;
    List<ServiceRequest> findByTechnicianId(long technicianId) throws SQLException, IOException;
    Optional<ServiceRequest> findByIdForCustomer(long requestId, long customerId) throws SQLException, IOException;
    Optional<ServiceRequest> findByIdForTechnician(long requestId, long technicianId) throws SQLException, IOException;
    /** Administrator view: any request. */
    Optional<ServiceRequest> findById(long requestId) throws SQLException, IOException;
    /**
     * Administrator view: every request, newest first. Null arguments do not filter; {@code query} matches
     * the request number, customer name/username/e-mail and device brand/model/serial number.
     */
    List<ServiceRequest> findAll(RequestStatus status, Long technicianId, Long customerId, String query) throws SQLException, IOException;
    List<ServiceRequestHistory> history(long id) throws SQLException, IOException;
    boolean updateWork(ServiceRequest request, RequestStatus previous) throws SQLException, IOException;
}

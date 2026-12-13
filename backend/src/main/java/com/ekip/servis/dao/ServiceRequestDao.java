package com.ekip.servis.dao;

import com.ekip.servis.model.*;

import java.io.IOException;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

/** Persistence operations scoped to the customer or assigned technician. */
public interface ServiceRequestDao {
    ServiceRequest create(ServiceRequest request) throws SQLException, IOException;
    List<ServiceRequest> findByCustomerId(long customerId) throws SQLException, IOException;
    List<ServiceRequest> findByTechnicianId(long technicianId) throws SQLException, IOException;
    Optional<ServiceRequest> findByIdForCustomer(long requestId, long customerId) throws SQLException, IOException;
    Optional<ServiceRequest> findByIdForTechnician(long requestId, long technicianId) throws SQLException, IOException;
    List<ServiceRequestHistory> history(long id) throws SQLException, IOException;
    boolean updateWork(ServiceRequest request, RequestStatus previous) throws SQLException, IOException;
}

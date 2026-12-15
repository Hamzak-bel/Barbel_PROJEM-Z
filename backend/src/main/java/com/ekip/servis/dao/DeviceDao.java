package com.ekip.servis.dao;

import com.ekip.servis.model.Device;

import java.io.IOException;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

/** Persistence operations for customer-owned devices. */
public interface DeviceDao {
    Device create(Device device) throws SQLException, IOException;
    List<Device> findByOwnerId(long customerId) throws SQLException, IOException;
    Optional<Device> findOwnedById(long deviceId, long customerId) throws SQLException, IOException;
}

package com.ekip.servis.dao.jdbc;

import com.ekip.servis.dao.DeviceDao;
import com.ekip.servis.model.Customer;
import com.ekip.servis.model.Device;
import com.ekip.servis.util.DatabaseConnection;

import java.io.IOException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public final class JdbcDeviceDao implements DeviceDao {
    private static final String SELECT_DEVICE = "SELECT d.id AS device_id,d.device_type,d.brand,d.model,d.serial_number,d.created_at AS device_created_at," +
            "u.id AS owner_id,u.full_name AS owner_full_name,u.email AS owner_email,u.active AS owner_active " +
            "FROM devices d JOIN users u ON u.id=d.owner_user_id ";

    @Override
    public Device create(Device device) throws SQLException, IOException {
        String sql = "INSERT INTO devices(owner_user_id,device_type,brand,model,serial_number) VALUES(?,?,?,?,?)";
        try (Connection connection = DatabaseConnection.open();
             PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            statement.setLong(1, device.getOwner().getId());
            statement.setString(2, device.getDeviceType());
            statement.setString(3, device.getBrand());
            statement.setString(4, device.getModel());
            statement.setString(5, device.getSerialNumber());
            statement.executeUpdate();
            try (ResultSet keys = statement.getGeneratedKeys()) {
                if (!keys.next()) throw new SQLException("Cihaz kimliği üretilemedi.");
                return new Device(keys.getLong(1), device.getOwner(), device.getDeviceType(), device.getBrand(),
                        device.getModel(), device.getSerialNumber(), device.getCreatedAt());
            }
        }
    }

    @Override
    public List<Device> findByOwnerId(long customerId) throws SQLException, IOException {
        String sql = SELECT_DEVICE + "WHERE d.owner_user_id=? ORDER BY d.created_at DESC";
        try (Connection connection = DatabaseConnection.open(); PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setLong(1, customerId);
            try (ResultSet rows = statement.executeQuery()) {
                List<Device> devices = new ArrayList<>();
                while (rows.next()) devices.add(map(rows));
                return devices;
            }
        }
    }

    @Override
    public Optional<Device> findOwnedById(long deviceId, long customerId) throws SQLException, IOException {
        String sql = SELECT_DEVICE + "WHERE d.id=? AND d.owner_user_id=?";
        try (Connection connection = DatabaseConnection.open(); PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setLong(1, deviceId);
            statement.setLong(2, customerId);
            try (ResultSet row = statement.executeQuery()) {
                return row.next() ? Optional.of(map(row)) : Optional.empty();
            }
        }
    }

    private Device map(ResultSet row) throws SQLException {
        Customer customer = JdbcRowMapper.customer(row, "owner");
        return JdbcRowMapper.device(row, customer);
    }
}

package com.ekip.servis.dao;

import com.ekip.servis.util.DatabaseConnection;

import java.math.BigDecimal;
import java.sql.*;
import java.util.*;

/** Small JDBC repository for the MVP's three tables. Every user value is bound as a parameter. */
public class ServiceRepository {
    public Map<String,Object> findUser(String email) throws Exception {
        try (Connection c=DatabaseConnection.open(); PreparedStatement s=c.prepareStatement("SELECT id,full_name,email,password_hash,role,active FROM users WHERE email=?")) {
            s.setString(1,email); try(ResultSet r=s.executeQuery()){ if(!r.next()) return null; Map<String,Object> m=new LinkedHashMap<>(); m.put("id",r.getLong("id"));m.put("name",r.getString("full_name"));m.put("email",r.getString("email"));m.put("passwordHash",r.getString("password_hash"));m.put("role",r.getString("role"));m.put("active",r.getBoolean("active"));return m; }
        }
    }
    public long createDevice(long owner,String type,String brand,String model,String serial) throws Exception {
        try(Connection c=DatabaseConnection.open();PreparedStatement s=c.prepareStatement("INSERT INTO devices(owner_user_id,device_type,brand,model,serial_number) VALUES(?,?,?,?,?)",Statement.RETURN_GENERATED_KEYS)){
            s.setLong(1,owner);s.setString(2,type);s.setString(3,brand);s.setString(4,model);s.setString(5,serial);s.executeUpdate();try(ResultSet k=s.getGeneratedKeys()){k.next();return k.getLong(1);}
        }
    }
    public List<Map<String,Object>> devices(long owner) throws Exception {
        try(Connection c=DatabaseConnection.open();PreparedStatement s=c.prepareStatement("SELECT id,device_type,brand,model,serial_number,created_at FROM devices WHERE owner_user_id=? ORDER BY created_at DESC")){
            s.setLong(1,owner);try(ResultSet r=s.executeQuery()){List<Map<String,Object>> out=new ArrayList<>();while(r.next()){Map<String,Object> m=new LinkedHashMap<>();m.put("id",r.getLong("id"));m.put("deviceType",r.getString("device_type"));m.put("brand",r.getString("brand"));m.put("model",r.getString("model"));m.put("serialNumber",r.getString("serial_number"));m.put("createdAt",iso(r.getTimestamp("created_at")));out.add(m);}return out;}
        }
    }
    public long createRequest(long device,long tech,String issue) throws Exception {
        try(Connection c=DatabaseConnection.open();PreparedStatement s=c.prepareStatement("INSERT INTO service_requests(device_id,technician_id,issue_description) VALUES(?,?,?)",Statement.RETURN_GENERATED_KEYS)){
            s.setLong(1,device);s.setLong(2,tech);s.setString(3,issue);s.executeUpdate();try(ResultSet k=s.getGeneratedKeys()){k.next();return k.getLong(1);}
        }
    }
    public List<Map<String,Object>> requests(long userId,boolean technician) throws Exception {
        String sql="SELECT r.id,r.device_id,r.technician_id,r.issue_description,r.status,r.diagnosis,r.repair_notes,r.estimated_cost,r.final_cost,r.created_at,r.updated_at,d.device_type,d.brand,d.model,d.serial_number,u.full_name AS customer_name FROM service_requests r JOIN devices d ON d.id=r.device_id JOIN users u ON u.id=d.owner_user_id WHERE "+(technician?"r.technician_id=?":"d.owner_user_id=?")+" ORDER BY r.updated_at DESC";
        try(Connection c=DatabaseConnection.open();PreparedStatement s=c.prepareStatement(sql)){s.setLong(1,userId);try(ResultSet r=s.executeQuery()){List<Map<String,Object>> out=new ArrayList<>();while(r.next())out.add(requestMap(r));return out;}}
    }
    public Map<String,Object> request(long id,long userId,boolean technician) throws Exception {
        String sql="SELECT r.id,r.device_id,r.technician_id,r.issue_description,r.status,r.diagnosis,r.repair_notes,r.estimated_cost,r.final_cost,r.created_at,r.updated_at,d.device_type,d.brand,d.model,d.serial_number,u.full_name AS customer_name FROM service_requests r JOIN devices d ON d.id=r.device_id JOIN users u ON u.id=d.owner_user_id WHERE r.id=? AND "+(technician?"r.technician_id=?":"d.owner_user_id=?");
        try(Connection c=DatabaseConnection.open();PreparedStatement s=c.prepareStatement(sql)){s.setLong(1,id);s.setLong(2,userId);try(ResultSet r=s.executeQuery()){return r.next()?requestMap(r):null;}}
    }
    public boolean ownsDevice(long device,long owner) throws Exception {
        try(Connection c=DatabaseConnection.open();PreparedStatement s=c.prepareStatement("SELECT 1 FROM devices WHERE id=? AND owner_user_id=?")){s.setLong(1,device);s.setLong(2,owner);try(ResultSet r=s.executeQuery()){return r.next();}}
    }
    public long demoTechnicianId() throws Exception {
        try(Connection c=DatabaseConnection.open();PreparedStatement s=c.prepareStatement("SELECT id FROM users WHERE role='TECHNICIAN' AND active=1 ORDER BY id LIMIT 1");ResultSet r=s.executeQuery()){if(!r.next())throw new IllegalStateException("Demo technician is not configured");return r.getLong(1);}
    }
    public void updateWork(long id,long technician,String status,String diagnosis,String notes,BigDecimal estimate,BigDecimal finalCost) throws Exception {
        try(Connection c=DatabaseConnection.open();PreparedStatement s=c.prepareStatement("UPDATE service_requests SET status=?,diagnosis=?,repair_notes=?,estimated_cost=?,final_cost=? WHERE id=? AND technician_id=?")){
            s.setString(1,status);s.setString(2,diagnosis);s.setString(3,notes);if(estimate==null)s.setNull(4,Types.DECIMAL);else s.setBigDecimal(4,estimate);if(finalCost==null)s.setNull(5,Types.DECIMAL);else s.setBigDecimal(5,finalCost);s.setLong(6,id);s.setLong(7,technician);if(s.executeUpdate()!=1)throw new NoSuchElementException("Servis talebi bulunamadı.");
        }
    }
    private Map<String,Object> requestMap(ResultSet r)throws SQLException{
        Map<String,Object> m=new LinkedHashMap<>();m.put("id",r.getLong("id"));m.put("deviceId",r.getLong("device_id"));m.put("technicianId",r.getLong("technician_id"));m.put("issueDescription",r.getString("issue_description"));m.put("status",r.getString("status"));m.put("diagnosis",r.getString("diagnosis"));m.put("repairNotes",r.getString("repair_notes"));m.put("estimatedCost",r.getBigDecimal("estimated_cost"));m.put("finalCost",r.getBigDecimal("final_cost"));m.put("createdAt",iso(r.getTimestamp("created_at")));m.put("updatedAt",iso(r.getTimestamp("updated_at")));m.put("deviceType",r.getString("device_type"));m.put("brand",r.getString("brand"));m.put("model",r.getString("model"));m.put("serialNumber",r.getString("serial_number"));m.put("customerName",r.getString("customer_name"));return m;
    }
    private static String iso(Timestamp timestamp){return timestamp==null?null:timestamp.toInstant().toString();}
}

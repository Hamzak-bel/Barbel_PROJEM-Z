package com.ekip.servis.util;

import jakarta.servlet.ServletContextEvent;
import jakarta.servlet.ServletContextListener;
import jakarta.servlet.annotation.WebListener;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;

@WebListener
public class DemoDataInitializer implements ServletContextListener {
    @Override public void contextInitialized(ServletContextEvent event){
        try(Connection c=DatabaseConnection.open()){
            ensureAccount(c,"Demo Kullanıcı","kullanici@servis.local","Kullanici123!","USER");
            ensureAccount(c,"Demo Teknisyen","teknisyen@servis.local","Teknisyen123!","TECHNICIAN");
            event.getServletContext().log("Demo accounts are ready.");
        }catch(Exception ex){event.getServletContext().log("Demo account initialization failed; login stays disabled until database configuration is fixed.",ex);}
    }
    private void ensureAccount(Connection c,String name,String email,String password,String role)throws Exception{
        try(PreparedStatement check=c.prepareStatement("SELECT id FROM users WHERE email=?")){check.setString(1,email);try(ResultSet r=check.executeQuery()){if(r.next())return;}}
        try(PreparedStatement insert=c.prepareStatement("INSERT INTO users(full_name,email,password_hash,role) VALUES(?,?,?,?)")){insert.setString(1,name);insert.setString(2,email);insert.setString(3,PasswordHasher.hash(password));insert.setString(4,role);insert.executeUpdate();}
    }
}

package com.ekip.servis.controller;

import com.ekip.servis.service.LegacyService;
import com.google.gson.Gson;
import com.google.gson.reflect.TypeToken;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.lang.reflect.Type;
import java.util.*;

@WebServlet("/api/*")
public class ApiServlet extends HttpServlet {
    private final LegacyService app=new LegacyService();
    private final Gson gson=new Gson();
    private static final Type BODY_TYPE=new TypeToken<Map<String,Object>>(){}.getType();
    @Override protected void doGet(HttpServletRequest req,HttpServletResponse res)throws IOException{handle(req,res);}
    @Override protected void doPost(HttpServletRequest req,HttpServletResponse res)throws IOException{handle(req,res);}
    private void handle(HttpServletRequest req,HttpServletResponse res)throws IOException{
        res.setContentType("application/json");res.setCharacterEncoding("UTF-8");
        String path=Optional.ofNullable(req.getPathInfo()).orElse("");HttpSession session=req.getSession(false);
        try{
            Object payload;
            if(path.equals("/health")&&req.getMethod().equals("GET")){payload=Map.of("status","ok","application","servis","message","Java API bağlantısı çalışıyor.");}
            else if(path.equals("/auth/login")&&req.getMethod().equals("POST")){
                Map<String,Object> credentials=body(req);
                Map<String,Object> user=app.login(credentials.get("email")==null?null:String.valueOf(credentials.get("email")),credentials.get("password")==null?null:String.valueOf(credentials.get("password")));
                if(session!=null)session.invalidate();session=req.getSession(true);session.setAttribute("userId",((Number)user.get("id")).longValue());session.setAttribute("role",user.get("role"));session.setAttribute("name",user.get("name"));payload=user;
            }else if(path.equals("/auth/logout")&&req.getMethod().equals("POST")){if(session!=null)session.invalidate();payload=Map.of("message","Oturum kapatıldı.");}
            else if(path.equals("/auth/me")&&req.getMethod().equals("GET")){payload=userInfo(session);}
            else if(path.equals("/devices")&&req.getMethod().equals("GET")){payload=app.devices(userId(session));}
            else if(path.equals("/devices")&&req.getMethod().equals("POST")){long id=app.addDevice(userId(session),body(req));res.setStatus(201);payload=Map.of("id",id,"message","Cihaz kaydedildi.");}
            else if(path.equals("/requests")&&req.getMethod().equals("GET")){boolean tech=isTech(session);payload=app.requests(userId(session),tech);}
            else if(path.equals("/requests")&&req.getMethod().equals("POST")){long id=app.addRequest(userId(session),body(req));res.setStatus(201);payload=Map.of("id",id,"message","Servis talebi oluşturuldu.");}
            else if(path.matches("/requests/\\d+")&&req.getMethod().equals("GET")){long id=Long.parseLong(path.substring("/requests/".length()));payload=app.request(id,userId(session),isTech(session));}
            else if(path.matches("/requests/\\d+/work")&&req.getMethod().equals("POST")){long id=Long.parseLong(path.split("/")[2]);payload=app.updateWork(userId(session),id,body(req));}
            else{res.setStatus(404);payload=Map.of("message","API adresi bulunamadı.");}
            res.getWriter().write(gson.toJson(payload));
        }catch(SecurityException e){res.setStatus(403);writeError(res,e.getMessage());}
        catch(NoSuchElementException e){res.setStatus(404);writeError(res,e.getMessage());}
        catch(IllegalArgumentException e){res.setStatus(400);writeError(res,e.getMessage());}
        catch(Exception e){getServletContext().log("API request failed",e);res.setStatus(500);writeError(res,"İşlem tamamlanamadı. Veritabanı bağlantısını kontrol edin.");}
    }
    private Map<String,Object> body(HttpServletRequest req)throws IOException{req.setCharacterEncoding("UTF-8");Map<String,Object> value=gson.fromJson(req.getReader(),BODY_TYPE);return value==null?Collections.emptyMap():value;}
    private long userId(HttpSession s){return (Long)s.getAttribute("userId");}
    private boolean isTech(HttpSession s){return "TECHNICIAN".equals(s.getAttribute("role"));}
    private Map<String,Object> userInfo(HttpSession s){return Map.of("id",userId(s),"role",s.getAttribute("role"),"name",s.getAttribute("name"));}
    private void writeError(HttpServletResponse r,String message)throws IOException{r.setContentType("application/json");r.getWriter().write(gson.toJson(Map.of("message",message==null?"İstek reddedildi.":message)));}
}

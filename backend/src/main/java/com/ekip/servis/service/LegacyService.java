package com.ekip.servis.service;

import com.ekip.servis.dao.ServiceRepository;
import com.ekip.servis.model.RequestStatus;
import com.ekip.servis.util.PasswordHasher;

import java.math.BigDecimal;
import java.util.*;

public class LegacyService {
    private final ServiceRepository repository = new ServiceRepository();
    public Map<String,Object> login(String email,String password)throws Exception{
        if(email==null||password==null)throw new IllegalArgumentException("E-posta ve parola gerekli.");
        Map<String,Object> user=repository.findUser(email.trim().toLowerCase(Locale.ROOT));
        if(user==null||!Boolean.TRUE.equals(user.get("active"))||!PasswordHasher.verify(password,(String)user.get("passwordHash")))throw new SecurityException("E-posta veya parola hatalı.");
        user.remove("passwordHash");user.remove("active");return user;
    }
    public List<Map<String,Object>> devices(long owner)throws Exception{return repository.devices(owner);}
    public long addDevice(long owner,Map<String,Object> body)throws Exception{
        String type=text(body,"deviceType"),brand=text(body,"brand"),model=text(body,"model"),serial=text(body,"serialNumber");
        return repository.createDevice(owner,type,brand,model,serial);
    }
    public long addRequest(long owner,Map<String,Object> body)throws Exception{
        long device=number(body,"deviceId");String issue=text(body,"issueDescription");
        if(!repository.ownsDevice(device,owner))throw new SecurityException("Bu cihaz için işlem yapma yetkiniz yok.");
        return repository.createRequest(device,repository.demoTechnicianId(),issue);
    }
    public List<Map<String,Object>> requests(long id,boolean technician)throws Exception{return repository.requests(id,technician);}
    public Map<String,Object> request(long requestId,long id,boolean technician)throws Exception{
        Map<String,Object> result=repository.request(requestId,id,technician);if(result==null)throw new NoSuchElementException("Servis talebi bulunamadı.");return result;
    }
    public Map<String,Object> updateWork(long technician,long requestId,Map<String,Object> body)throws Exception{
        Map<String,Object> current=request(requestId,technician,true);
        RequestStatus before=RequestStatus.valueOf((String)current.get("status"));RequestStatus next=parseStatus(text(body,"status"));
        if(before!=next&&!before.canTransitionTo(next))throw new IllegalArgumentException("Bu durum geçişine izin verilmiyor.");
        BigDecimal estimate=money(body.get("estimatedCost")),finalCost=money(body.get("finalCost"));
        repository.updateWork(requestId,technician,next.name(),optional(body,"diagnosis"),optional(body,"repairNotes"),estimate,finalCost);
        return request(requestId,technician,true);
    }
    private static String text(Map<String,Object>b,String k){String v=optional(b,k);if(v==null||v.isBlank())throw new IllegalArgumentException(k+" alanı gerekli.");return v.trim();}
    private static String optional(Map<String,Object>b,String k){Object v=b.get(k);return v==null?null:String.valueOf(v).trim();}
    private static RequestStatus parseStatus(String value){return "INCELEMEDE".equals(value)?RequestStatus.İNCELEMEDE:RequestStatus.valueOf(value);}
    private static long number(Map<String,Object>b,String k){try{Object value=b.get(k);return value instanceof Number n?n.longValue():Long.parseLong(String.valueOf(value));}catch(Exception e){throw new IllegalArgumentException(k+" geçerli değil.");}}
    private static BigDecimal money(Object value){if(value==null||String.valueOf(value).isBlank())return null;try{BigDecimal n=new BigDecimal(String.valueOf(value));if(n.signum()<0)throw new NumberFormatException();return n;}catch(NumberFormatException ex){throw new IllegalArgumentException("Maliyet sıfır veya daha büyük olmalı.");}}
}

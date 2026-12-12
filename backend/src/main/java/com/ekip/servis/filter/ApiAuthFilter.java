package com.ekip.servis.filter;

import com.google.gson.Gson;
import jakarta.servlet.*;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.Map;

@WebFilter("/api/*")
public class ApiAuthFilter implements Filter {
    private final Gson gson=new Gson();
    @Override public void doFilter(ServletRequest req,ServletResponse res,FilterChain chain)throws IOException,ServletException{
        HttpServletRequest request=(HttpServletRequest)req;HttpServletResponse response=(HttpServletResponse)res;
        String path=request.getRequestURI().substring(request.getContextPath().length());
        if(path.equals("/api/health")||(path.equals("/api/auth/login")&&request.getMethod().equals("POST"))){chain.doFilter(req,res);return;}
        HttpSession session=request.getSession(false);String role=session==null?null:(String)session.getAttribute("role");
        if(role==null){deny(response,401,"Oturum açmanız gerekiyor.");return;}
        if(path.equals("/api/devices")&&!role.equals("USER")){deny(response,403,"Bu işlem kullanıcı rolü gerektiriyor.");return;}
        if(path.equals("/api/requests")&&request.getMethod().equals("POST")&&!role.equals("USER")){deny(response,403,"Servis talebini yalnızca kullanıcı açabilir.");return;}
        if(path.matches("/api/requests/\\d+/work")&&!role.equals("TECHNICIAN")){deny(response,403,"Bu işlem teknisyen rolü gerektiriyor.");return;}
        chain.doFilter(req,res);
    }
    private void deny(HttpServletResponse r,int status,String message)throws IOException{r.setStatus(status);r.setContentType("application/json");r.setCharacterEncoding("UTF-8");r.getWriter().write(gson.toJson(Map.of("message",message)));}
}

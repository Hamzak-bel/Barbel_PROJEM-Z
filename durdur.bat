@echo off
setlocal EnableExtensions EnableDelayedExpansion
rem ============================================================
rem  BARBEL - baslat.bat ile acilan backend ve frontend'i kapatir
rem ============================================================
title BARBEL Durdur
echo.
echo ==^> BARBEL durduruluyor

call :stopport 8080 Backend
call :stopport 5173 Frontend

rem baslat.bat'in actigi pencereleri de kapat
taskkill /F /T /FI "WINDOWTITLE eq BARBEL Backend*"  >nul 2>&1
taskkill /F /T /FI "WINDOWTITLE eq BARBEL Frontend*" >nul 2>&1

echo.
echo   BARBEL durduruldu.
echo.
ping -n 4 127.0.0.1 >nul
exit /b 0

:stopport
set "FOUND="
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /R /C:":%1 .*LISTENING"') do (
    if not "%%p"=="0" (
        taskkill /F /T /PID %%p >nul 2>&1
        set "FOUND=1"
    )
)
if defined FOUND (echo     %2 ^(port %1^) kapatildi.) else (echo     %2 ^(port %1^) zaten calismiyordu.)
exit /b 0

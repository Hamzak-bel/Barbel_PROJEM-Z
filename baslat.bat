@echo off
setlocal EnableExtensions EnableDelayedExpansion
rem ============================================================
rem  BARBEL - projeyi baslatir (backend + frontend)
rem  Cift tiklayin veya proje kokunde: baslat.bat
rem ============================================================
title BARBEL Baslat
cd /d "%~dp0"
set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"

if not defined CATALINA_HOME set "CATALINA_HOME=%ROOT%\.tools\apache-tomcat-10.1.63"
set "DB_CONFIG=%ROOT%\backend\database.local.properties"
rem kurulum.bat Maven'i .tools altina indirir; PATH'te Maven yoksa onu kullan.
where mvn >nul 2>&1 || if exist "%ROOT%\.tools\apache-maven-3.10.3\bin\mvn.cmd" set "PATH=%ROOT%\.tools\apache-maven-3.10.3\bin;%PATH%"

echo.
echo ==^> Kontroller
where java >nul 2>&1 || (call :fail "Java bulunamadi. JDK 17+ kurup PATH'e ekleyin." & exit /b 1)
where mvn  >nul 2>&1 || (call :fail "Maven bulunamadi. Maven 3.9+ kurup PATH'e ekleyin." & exit /b 1)
where npm  >nul 2>&1 || (call :fail "Node.js / npm bulunamadi." & exit /b 1)
if not exist "%CATALINA_HOME%\bin\catalina.bat" (call :fail "Tomcat bulunamadi: %CATALINA_HOME%" & exit /b 1)
if not exist "%DB_CONFIG%" (call :fail "Eksik dosya: backend\database.local.properties  (database.local.properties.example dosyasindan kopyalayip MySQL sifresini yazin)" & exit /b 1)
echo     Java, Maven, npm, Tomcat ve veritabani ayari tamam.

call :checkport 8080 Backend || exit /b 1
call :checkport 5173 Frontend || exit /b 1

echo.
echo ==^> Backend derleniyor (mvn package)
call mvn -q -f "%ROOT%\backend\pom.xml" package -DskipTests
if errorlevel 1 (call :fail "Maven derlemesi basarisiz. Yukaridaki hatayi inceleyin." & exit /b 1)

echo ==^> WAR Tomcat'e kopyalaniyor
if exist "%CATALINA_HOME%\webapps\servis" rmdir /s /q "%CATALINA_HOME%\webapps\servis"
copy /y "%ROOT%\backend\target\servis.war" "%CATALINA_HOME%\webapps\servis.war" >nul
if errorlevel 1 (call :fail "servis.war kopyalanamadi." & exit /b 1)

if not exist "%ROOT%\frontend\node_modules" (
    echo ==^> Frontend bagimliliklari kuruluyor (npm ci)
    call npm --prefix "%ROOT%\frontend" ci
    if errorlevel 1 (call :fail "npm ci basarisiz." & exit /b 1)
)

echo.
echo ==^> Backend penceresi aciliyor (Tomcat, port 8080)
set "JAVA_OPTS=-Dservis.db.config=%DB_CONFIG%"
start "BARBEL Backend" /D "%CATALINA_HOME%\bin" cmd /k catalina.bat run

echo ==^> Frontend penceresi aciliyor (Vite, port 5173)
start "BARBEL Frontend" /D "%ROOT%\frontend" cmd /k npm run dev

echo ==^> Backend'in hazir olmasi bekleniyor (en fazla 90 sn)
set /a WAITED=0
:wait
curl -s -f -m 2 -o nul http://localhost:8080/servis/api/health >nul 2>&1 && goto ready
set /a WAITED+=2
if !WAITED! geq 90 goto timeout
ping -n 3 127.0.0.1 >nul
goto wait

:ready
echo.
echo ============================================================
echo   BARBEL calisiyor
echo.
echo   Uygulama : http://localhost:5173
echo   Backend  : http://localhost:8080/servis/api/health
echo.
echo   Kapatmak icin: durdur.bat
echo ============================================================
echo.
pause
exit /b 0

:timeout
echo.
echo [UYARI] Backend 90 saniyede yanit vermedi.
echo         "BARBEL Backend" penceresindeki hatayi kontrol edin
echo         (MySQL calisiyor mu? database.local.properties dogru mu?).
echo         Frontend: http://localhost:5173
echo.
pause
exit /b 1

rem ---------- yardimci bolumler ----------
:checkport
set "PORTPID="
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /R /C:":%1 .*LISTENING"') do set "PORTPID=%%p"
if not defined PORTPID exit /b 0
echo.
echo [UYARI] %1 portu kullanimda (PID !PORTPID!). %2 baslatilamaz.
choice /C EH /M "Bu islem kapatilsin mi? (E=Evet, H=Hayir)"
if errorlevel 2 (call :fail "%1 portu dolu, baslatma iptal edildi. Once durdur.bat calistirin." & exit /b 1)
taskkill /F /T /PID !PORTPID! >nul 2>&1
ping -n 3 127.0.0.1 >nul
echo     PID !PORTPID! kapatildi.
exit /b 0

:fail
echo.
echo [HATA] %~1
echo.
pause
exit /b 1

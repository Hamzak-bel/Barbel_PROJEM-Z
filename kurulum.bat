@echo off
rem ============================================================
rem  BARBEL - yeni bilgisayarda ilk kurulum
rem  Cift tiklayin. Gerekli programlari kurar, veritabanini hazirlar.
rem ============================================================
title BARBEL Kurulum
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0kurulum.ps1"
echo.
pause

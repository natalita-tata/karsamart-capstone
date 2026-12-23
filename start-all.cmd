@echo off
title KarsaMart Launcher
echo ============================================
echo   Menjalankan KarsaMart (Backend + Frontend)
echo ============================================
echo.
echo [1/2] Menjalankan Backend API di http://127.0.0.1:8000 ...
start "KarsaMart Backend" cmd /k "cd /d %~dp0Server && npm run dev"
timeout /t 2 /nobreak >nul
echo [2/2] Menjalankan Frontend Vite di http://localhost:5173 ...
start "KarsaMart Frontend" cmd /k "cd /d %~dp0Client && npm run dev"
echo.
echo Selesai. Buka browser ke http://localhost:5173
echo Pastikan layanan MongoDB aktif di mongodb://localhost:27017
echo.
pause

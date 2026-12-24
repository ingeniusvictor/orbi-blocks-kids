@echo off
title Orbi Blocks Kids - Servidor Local
echo ===================================================
echo   Iniciando servidor local de Orbi Blocks Kids...
echo ===================================================
cd /d "%~dp0"
timeout /t 2 /nobreak >nul
start http://localhost:5173
npm run dev
pause

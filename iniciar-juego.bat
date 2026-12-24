@echo off
title Orbi Blocks Kids - Servidor Local
echo ===================================================
echo   Iniciando servidor local de Orbi Blocks Kids...
echo ===================================================
cd /d "c:\Users\ingvm.SPEEDFORCE\antigravity\Orbi-Blocks-Kids-v4-2026-07-24-67fbc"
timeout /t 2 /nobreak >nul
start http://localhost:5173
npm run dev
pause

@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 兔南畅购商城 - 一键部署上云
echo.
echo  ========================================
echo    兔南畅购商城 TUNAN CHANGGOU MALL  一键部署上云
echo  ========================================
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\deploy.ps1"
echo.
pause

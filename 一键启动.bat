@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 兔南畅购商城 - 本地启动
echo.
echo  ========================================
echo    兔南畅购商城 TUNAN CHANGGOU MALL  一键启动
echo  ========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [错误] 未检测到 Node.js，请安装 Node.js 22 或更高版本后重试。
  pause
  exit /b 1
)

if not exist node_modules (
  echo [1/3] 正在安装依赖...
  call npm install
  if errorlevel 1 goto fail
) else (
  echo [1/3] 依赖已就绪
)

echo [2/3] 正在构建前端...
call npm run build
if errorlevel 1 goto fail

echo [3/3] 正在启动商城...
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:3001'"
node server/index.js
goto end

:fail
echo.
echo [失败] 启动失败，请查看上方错误信息。
pause

:end

@echo off
setlocal
cd /d "%~dp0"

echo ================================================
echo   TOUGH GUY MIKE - 3D Retro Beat 'Em Up
echo ================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not on PATH.
  echo Please install Node.js 18+ from https://nodejs.org/ and try again.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
  echo.
)

echo Starting Vite dev server and opening your browser...
call npm run dev -- --open
if errorlevel 1 (
  echo [ERROR] Failed to start dev server.
  pause
  exit /b 1
)

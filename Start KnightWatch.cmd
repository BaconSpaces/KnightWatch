@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Node.js 20.12 or newer is required.
 pause
 exit /b 1
)
node launch.js
if errorlevel 1 pause

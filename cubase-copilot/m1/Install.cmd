@echo off
rem Runs the Copilot installer without changing the system's PowerShell execution policy.
rem chcp 65001 keeps folder names with Hebrew or other non-ASCII characters intact.
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Install-Copilot.ps1"
echo.
pause

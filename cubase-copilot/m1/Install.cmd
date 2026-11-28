@echo off
rem Runs the Copilot installer without changing the system's PowerShell execution policy.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Install-Copilot.ps1"
echo.
pause

@echo off
rem Starts the music model (ACE-Step API, port 8001) and the Vortex Forge engine (port 7865), unless they already run.
rem Keep both windows (minimized) open while you work in Cubase.
set ACE=%LOCALAPPDATA%\VortexForge\ACE-Step-1.5
if exist "%SystemDrive%\VortexForge\ACE-Step-1.5" set ACE=%SystemDrive%\VortexForge\ACE-Step-1.5
set PYTHONUTF8=1
if exist "%ACE%\.venv\Scripts\python.exe" (
    start "ACE-Step music model" /min /D "%ACE%" cmd /k ""%ACE%\.venv\Scripts\python.exe" "%~dp0acestep_api.py" --host 127.0.0.1 --port 8001"
) else (
    echo ACE-Step not found. Run Setup-ACEStep.ps1 first, or set FORGE_PROVIDER=mock to try the plugin without it.
    pause
)
netstat -an | findstr /c:"127.0.0.1:7865 " | findstr LISTENING >nul || start "Vortex Forge engine" /min /D "%~dp0" cmd /k ""%~dp0vortex-forge-engine.exe""

@echo off
rem Starts the Vortex Forge engine (port 7865), unless it already runs. Keep its window (minimized) open while you work in Cubase.
set HOME_DIR=%LOCALAPPDATA%\VortexForge
if exist "%SystemDrive%\VortexForge\app" set HOME_DIR=%SystemDrive%\VortexForge
if not exist "%HOME_DIR%\models" if exist "%HOME_DIR%\ACE-Step-1.5\.venv\Scripts\python.exe" (
    rem An older install: ACE-Step's own server (port 8001), in a second window.
    start "ACE-Step music model" /min /D "%HOME_DIR%\ACE-Step-1.5" cmd /k "set PYTHONUTF8=1&& "%HOME_DIR%\ACE-Step-1.5\.venv\Scripts\python.exe" "%~dp0acestep_api.py" --host 127.0.0.1 --port 8001"
)
netstat -an | findstr /c:"127.0.0.1:7865 " | findstr LISTENING >nul || start "Vortex Forge engine" /min /D "%~dp0" cmd /k ""%~dp0vortex-forge-engine.exe""

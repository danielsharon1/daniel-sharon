@echo off
rem Starts the music model (ACE-Step API, port 8001) and the Vortex Forge engine (port 7865).
rem Keep both windows open while you work in Cubase.
set ACE=%LOCALAPPDATA%\VortexForge\ACE-Step-1.5
if exist "%ACE%\start_api_server.bat" (
    start "ACE-Step music model" /D "%ACE%" cmd /k start_api_server.bat
) else (
    echo ACE-Step not found. Run Setup-ACEStep.ps1 first, or set FORGE_PROVIDER=mock to try the plugin without it.
)
start "Vortex Forge engine" /D "%~dp0" cmd /k vortex-forge-engine.exe

# Installs the Vortex Forge VST3 into the standard VST3 folder Cubase scans.
# Run: right-click > "Run with PowerShell" (it asks for administrator rights once).
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path

if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
        [Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Start-Process powershell -Verb RunAs -ArgumentList "-ExecutionPolicy Bypass -File `"$($MyInvocation.MyCommand.Path)`""
    exit
}

$src = Join-Path $here "Vortex Forge.vst3"
$dst = Join-Path $env:CommonProgramFiles "VST3\Vortex Forge.vst3"
if (-not (Test-Path $src)) { throw "Vortex Forge.vst3 not found next to this script." }
if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }
Copy-Item -Recurse $src $dst
Write-Host "Installed: $dst" -ForegroundColor Green
Write-Host "Next: run Setup-ACEStep.ps1 once (downloads the music model), then Start-VortexForge.bat."
Write-Host "In Cubase: Studio > VST Plug-in Manager > Rescan, then insert 'Vortex Forge' on an audio track."
Read-Host "Press Enter to close"

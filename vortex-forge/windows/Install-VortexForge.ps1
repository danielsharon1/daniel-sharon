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

# The engine, the music model's launcher and a Start-menu entry (Cubase Copilot starts Vortex Forge through it too).
# A profile folder with a Hebrew (or other non-English) name breaks Python packages, so the files go to C:\VortexForge then.
$root = if ($env:LOCALAPPDATA -match "[^\x00-\x7F]") { "$env:SystemDrive\VortexForge" } else { Join-Path $env:LOCALAPPDATA "VortexForge" }
$app = Join-Path $root "app"
New-Item -ItemType Directory -Force $app | Out-Null
Get-Process vortex-forge-engine -ErrorAction SilentlyContinue | Stop-Process -Force    # or its file can't be replaced
foreach ($f in "vortex-forge-engine.exe", "vortex-forge-mcp.exe", "acestep_api.py", "Start-VortexForge.bat") {
    $p = Join-Path $here $f
    if ((Test-Path $p) -and $here -ne $app) { Copy-Item -Force $p $app }
}
if (Test-Path "$here\acestep.cpp") { Copy-Item -Recurse -Force "$here\acestep.cpp" $root }    # the music model's program
# What hum-to-MIDI hears with (GAME, MIT licence) and plays on (GeneralUser GS): 75 MB, too big for the repository.
$assets = Join-Path $app "assets"
New-Item -ItemType Directory -Force $assets | Out-Null
$ProgressPreference = "SilentlyContinue"    # drawing the progress bar makes downloads ten times slower
[Net.ServicePointManager]::SecurityProtocol = "Tls12"
try {
    if (-not (Test-Path "$assets\GeneralUser-GS.sf2")) {
        Write-Host "Downloading the instrument sounds..."
        Invoke-WebRequest -UseBasicParsing "https://raw.githubusercontent.com/mrbumpy409/GeneralUser-GS/684543d5e5efaef08d02be50dcda8d552478fa60/GeneralUser-GS.sf2" -OutFile "$assets\sf2.part"
        Move-Item "$assets\sf2.part" "$assets\GeneralUser-GS.sf2"
    }
    if (-not (Test-Path "$assets\notes\encoder.onnx")) {
        Write-Host "Downloading the model that turns humming into notes..."
        Invoke-WebRequest -UseBasicParsing "https://github.com/openvpi/GAME/releases/download/v1.0.3/GAME-1.0.3-small-onnx.zip" -OutFile "$assets\notes.zip"
        Expand-Archive -Force "$assets\notes.zip" "$assets\unpacked"
        New-Item -ItemType Directory -Force "$assets\notes" | Out-Null
        Get-ChildItem -Recurse -File "$assets\unpacked" | Sort-Object { $_.Name -eq "encoder.onnx" } | Move-Item -Force -Destination "$assets\notes"
        Remove-Item -Recurse -Force "$assets\notes.zip", "$assets\unpacked"
    }
} catch {
    Write-Warning "Couldn't download them ($_). Hum-to-MIDI works without, less exactly; run this again to retry."
}
$lnk = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath("Programs")) "Start Vortex Forge.lnk"))
$lnk.TargetPath = Join-Path $app "Start-VortexForge.bat"
$lnk.WorkingDirectory = $app
$lnk.WindowStyle = 7
$lnk.Save()
Write-Host "Next: run Setup-ACEStep.ps1 once (downloads the music model), then 'Start Vortex Forge' from the Start menu."
Write-Host "In Cubase: Studio > VST Plug-in Manager > Rescan, then insert 'Vortex Forge' on an audio track."
Read-Host "Press Enter to close"

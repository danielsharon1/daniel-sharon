# One-time setup of the ACE-Step 1.5 music model (open source, MIT) that Vortex Forge uses.
# Needs: an NVIDIA GPU (4 GB+ VRAM; 8 GB+ recommended), ~15 GB free disk, internet.
$ErrorActionPreference = "Stop"
# A profile folder with a Hebrew (or other non-English) name breaks Python packages, so the files go to C:\VortexForge then.
$root = if ($env:LOCALAPPDATA -match "[^\x00-\x7F]") { "$env:SystemDrive\VortexForge" } else { Join-Path $env:LOCALAPPDATA "VortexForge" }
$ace  = Join-Path $root "ACE-Step-1.5"
New-Item -ItemType Directory -Force $root | Out-Null

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "Installing Git..."; winget install --id Git.Git -e --silent --accept-package-agreements --accept-source-agreements
    $env:Path += ";$env:ProgramFiles\Git\cmd"
}
if (-not (Get-Command uv -ErrorAction SilentlyContinue)) {
    Write-Host "Installing uv (Python package manager)..."
    powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
    $env:Path += ";$env:USERPROFILE\.local\bin"
}

if (Test-Path (Join-Path $ace ".git")) { git -C $ace pull --ff-only } else { git clone https://github.com/ACE-Step/ACE-Step-1.5.git $ace }
Push-Location $ace
uv sync
if ($LASTEXITCODE -ne 0) { throw "uv sync failed" }
# uv writes ACE-Step's folder into a .pth file as UTF-8, which Python 3.12 reads in the Windows code page: a relative path is safe.
Get-ChildItem ".venv\Lib\site-packages\_editable_impl_*.pth" | Set-Content -Encoding ascii -Value "..\..\.."
Pop-Location
Write-Host "ACE-Step is ready in $ace" -ForegroundColor Green
Write-Host "The model weights (several GB) download the first time Start-VortexForge.bat runs."
Read-Host "Press Enter to close"

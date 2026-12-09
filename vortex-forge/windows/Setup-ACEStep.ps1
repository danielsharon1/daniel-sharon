# One-time download of the ACE-Step 1.5 XL music model (open source, MIT) that Vortex Forge uses: 4.1 GB.
# Needs: a graphics card with 4 GB of memory or more, and its current driver.
$ErrorActionPreference = "Stop"
# The same folder Install-VortexForge.ps1 uses.
$root = if ($env:LOCALAPPDATA -match "[^\x00-\x7F]") { "$env:SystemDrive\VortexForge" } else { Join-Path $env:LOCALAPPDATA "VortexForge" }
$models = Join-Path $root "models"
New-Item -ItemType Directory -Force $models | Out-Null
foreach ($f in "vae-BF16.gguf", "Qwen3-Embedding-0.6B-Q8_0.gguf", "acestep-v15-xl-sftturbo50-Q4_K_M.gguf") {
    if (Test-Path "$models\$f") { continue }
    Write-Host "Downloading $f..."
    # -C - carries on where a broken download stopped
    curl.exe -L --fail --retry 10 --retry-all-errors -C - -o "$models\$f.part" "https://huggingface.co/Serveurperso/ACE-Step-1.5-GGUF/resolve/main/$f"
    if ($LASTEXITCODE -ne 0) { throw "The download stopped. Run this again: it carries on from there." }
    Move-Item "$models\$f.part" "$models\$f"
}
Write-Host "The music model is ready in $models" -ForegroundColor Green
Read-Host "Press Enter to close"

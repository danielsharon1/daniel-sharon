<#
.SYNOPSIS
  Serves a project folder through Claude Code Remote Control, so it can be used from the Claude mobile app.

.DESCRIPTION
  By default opens a new PowerShell window that runs "claude remote-control" in the folder.
  With -InPlace it runs in the current console instead (used by that new window and by the
  "Claude Projects HQ" startup shortcut).
  Compatible with Windows PowerShell 5.1 and PowerShell 7+.

.EXAMPLE
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File start-remote.ps1 -Path "C:\Users\me\Projects\vortex-sample-pack" -Name "VORTEX Sample Pack"
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$Path,
    [string]$Name = '',
    [switch]$InPlace,
    [switch]$Minimized,
    [switch]$Force
)

Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'

if (-not (Test-Path -LiteralPath $Path -PathType Container)) {
    throw "Folder not found: $Path"
}
$folder = (Resolve-Path -LiteralPath $Path).ProviderPath
# A trailing backslash would escape the closing quote on the child command line.
if ($folder.Length -gt 3) { $folder = $folder.TrimEnd('\') }

if (-not $Name) { $Name = Split-Path -Leaf $folder }
$Name = ($Name -replace '[\r\n\t"`$]', ' ').Trim()

$claude = Get-Command claude -ErrorAction SilentlyContinue
if (-not $claude) {
    throw "Claude Code CLI ('claude') was not found in PATH. Install Claude Code, open a new terminal and check with: claude --version"
}

if ($InPlace) {
    try { $Host.UI.RawUI.WindowTitle = "Claude Remote Control - $Name" } catch { }
    Set-Location -LiteralPath $folder
    Write-Host "Serving '$folder' as '$Name' through Remote Control. Close this window to stop."
    & $claude.Source remote-control --name $Name
    return
}

# Do not start a second server for a folder that already has one (unless -Force).
if (-not $Force) {
    $needle = '-Path "' + $folder + '"'
    $running = $null
    try {
        $running = @(Get-CimInstance Win32_Process -Filter "Name = 'powershell.exe'" -ErrorAction Stop |
            Where-Object {
                $_.CommandLine -and
                $_.CommandLine.IndexOf('start-remote.ps1', [System.StringComparison]::OrdinalIgnoreCase) -ge 0 -and
                $_.CommandLine.IndexOf('-InPlace', [System.StringComparison]::OrdinalIgnoreCase) -ge 0 -and
                $_.CommandLine.IndexOf($needle, [System.StringComparison]::OrdinalIgnoreCase) -ge 0
            })
    }
    catch {
        $running = $null
    }
    if ($running -and $running.Count -gt 0) {
        [pscustomobject]@{
            started = $false
            path    = $folder
            name    = $Name
            note    = 'A Remote Control window for this folder is already open. If the phone does not show it, close that window and run again (or use -Force).'
        } | ConvertTo-Json -Compress
        return
    }
}

$argLine = '-NoExit -NoProfile -ExecutionPolicy Bypass -File "{0}" -Path "{1}" -Name "{2}" -InPlace' -f $PSCommandPath, $folder, $Name
$windowStyle = 'Normal'
if ($Minimized) { $windowStyle = 'Minimized' }
Start-Process -FilePath 'powershell.exe' -ArgumentList $argLine -WorkingDirectory $folder -WindowStyle $windowStyle

[pscustomobject]@{
    started = $true
    path    = $folder
    name    = $Name
    note    = 'A new PowerShell window runs claude remote-control. It appears in the Claude app under Code.'
} | ConvertTo-Json -Compress

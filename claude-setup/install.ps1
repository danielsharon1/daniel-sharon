<#
.SYNOPSIS
  One-time setup of the default project workflow for Claude Code on Windows.

.DESCRIPTION
  1. Creates the projects root (default %USERPROFILE%\Projects) with PROJECTS.md and _archive.
  2. Installs the new-project skill into %USERPROFILE%\.claude\skills\new-project.
  3. Adds the default-workflow block to %USERPROFILE%\.claude\CLAUDE.md (replaces only that block on reinstall).
  4. Sets "remoteControlAtStartup": true in %USERPROFILE%\.claude\settings.json, so every Claude Code CLI session connects to Remote Control.
  5. Adds a "Claude Projects HQ" shortcut to the Windows Startup folder. At login it serves the projects root through Remote Control, so new projects can be started from the phone.
     Its sessions use -HQPermissionMode (default: auto), stored in <ProjectsRoot>\.claude\remote-control.json.
  6. Starts Projects HQ now.

  Files it changes are backed up first to %USERPROFILE%\.claude\backups\claude-setup-<timestamp>.
  Safe to run again: it updates the skill and replaces its own block and shortcut.

.EXAMPLE
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File install.ps1

.EXAMPLE
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File install.ps1 -ProjectsRoot "D:\Projects" -NoStartup
#>
[CmdletBinding()]
param(
    [string]$ProjectsRoot = '',
    [ValidateSet('default', 'acceptEdits', 'auto', 'bypassPermissions')]
    [string]$HQPermissionMode = 'auto',
    [switch]$NoStartup,
    [switch]$NoAutoRemoteControl,
    [switch]$NoLaunch
)

Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'

if ([System.Environment]::OSVersion.Platform -ne [System.PlatformID]::Win32NT) {
    throw 'This installer is for Windows.'
}

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
function Read-TextFile([string]$Path) { return [System.IO.File]::ReadAllText($Path) }
function Write-TextFile([string]$Path, [string]$Content) { [System.IO.File]::WriteAllText($Path, $Content, $Utf8NoBom) }
function Write-Step([string]$Text) { Write-Host "[claude-setup] $Text" }
function Test-ValidJson([string]$Text) {
    try { $null = $Text | ConvertFrom-Json; return $true } catch { return $false }
}

$here = $PSScriptRoot
$userHome = $env:USERPROFILE
$claudeDir = Join-Path $userHome '.claude'
$backupDir = Join-Path $claudeDir ('backups\claude-setup-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))

function Backup-Item([string]$Path) {
    if (Test-Path -LiteralPath $Path) {
        New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
        Copy-Item -LiteralPath $Path -Destination $backupDir -Recurse -Force
        Write-Step "Backed up $Path"
    }
}

$skillSource = Join-Path $here 'skills\new-project'
if (-not (Test-Path -LiteralPath (Join-Path $skillSource 'SKILL.md'))) {
    throw "Skill source not found at $skillSource. Run install.ps1 from inside the claude-setup folder."
}

if (-not $ProjectsRoot) { $ProjectsRoot = Join-Path $userHome 'Projects' }
$ProjectsRoot = [System.IO.Path]::GetFullPath($ProjectsRoot)
if ($ProjectsRoot.Length -gt 3) { $ProjectsRoot = $ProjectsRoot.TrimEnd('\') }
if ($ProjectsRoot -match 'OneDrive') {
    Write-Warning "The projects root is inside OneDrive. Syncing git folders and dependencies through OneDrive often causes conflicts; a local folder such as $userHome\Projects is safer."
}

New-Item -ItemType Directory -Path $claudeDir -Force | Out-Null

# --- 1. Projects root ---------------------------------------------------------
New-Item -ItemType Directory -Path $ProjectsRoot -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $ProjectsRoot '_archive') -Force | Out-Null
$registryPath = Join-Path $ProjectsRoot 'PROJECTS.md'
if (-not (Test-Path -LiteralPath $registryPath)) {
    Write-TextFile $registryPath "# Projects`n`n| Project | Type | Created | Status | Description |`n|---|---|---|---|---|`n"
}
Write-Step "Projects root: $ProjectsRoot"

# Permission mode for Projects HQ sessions. Keep an existing choice unless -HQPermissionMode is passed.
$hqModeDir = Join-Path $ProjectsRoot '.claude'
$hqModeFile = Join-Path $hqModeDir 'remote-control.json'
if ($PSBoundParameters.ContainsKey('HQPermissionMode') -or -not (Test-Path -LiteralPath $hqModeFile)) {
    New-Item -ItemType Directory -Path $hqModeDir -Force | Out-Null
    Write-TextFile $hqModeFile ([pscustomobject]@{ permissionMode = $HQPermissionMode } | ConvertTo-Json)
    Write-Step "Projects HQ permission mode: $HQPermissionMode"
}

# --- 2. Skill -----------------------------------------------------------------
$skillTarget = Join-Path $claudeDir 'skills\new-project'
Backup-Item $skillTarget
if (Test-Path -LiteralPath $skillTarget) { Remove-Item -LiteralPath $skillTarget -Recurse -Force }
New-Item -ItemType Directory -Path (Split-Path -Parent $skillTarget) -Force | Out-Null
Copy-Item -LiteralPath $skillSource -Destination $skillTarget -Recurse
# Files downloaded from the internet carry a "blocked" mark; clear it on the copies.
Get-ChildItem -LiteralPath $skillTarget -Recurse -File | Unblock-File
Write-TextFile (Join-Path $skillTarget 'config.json') ([pscustomobject]@{ projectsRoot = $ProjectsRoot } | ConvertTo-Json)
Write-Step "Installed skill: $skillTarget"

# --- 3. Global CLAUDE.md block ------------------------------------------------
$beginMarker = '<!-- BEGIN claude-setup:new-project'
$endMarker = '<!-- END claude-setup:new-project -->'
$block = (Read-TextFile (Join-Path $here 'global\CLAUDE.md')).Replace('{{PROJECTS_ROOT}}', $ProjectsRoot).Trim()
$memoryPath = Join-Path $claudeDir 'CLAUDE.md'
$memory = $block + "`n"
if (Test-Path -LiteralPath $memoryPath) {
    $current = Read-TextFile $memoryPath
    if ($current.Trim()) {
        Backup-Item $memoryPath
        $pattern = [regex]::Escape($beginMarker) + '.*?' + [regex]::Escape($endMarker)
        $blockRegex = New-Object System.Text.RegularExpressions.Regex($pattern, [System.Text.RegularExpressions.RegexOptions]::Singleline)
        if ($blockRegex.IsMatch($current)) {
            # '$' is special in .NET replacement strings; '$$' is a literal '$'.
            $memory = $blockRegex.Replace($current, $block.Replace('$', '$$'), 1)
        }
        else {
            $memory = $current.TrimEnd() + "`n`n" + $block + "`n"
        }
    }
}
Write-TextFile $memoryPath $memory
Write-Step "Updated $memoryPath"

# --- 4. Remote Control for every CLI session ----------------------------------
if ($NoAutoRemoteControl) {
    Write-Step 'Skipped remoteControlAtStartup (-NoAutoRemoteControl).'
}
else {
    $settingsPath = Join-Path $claudeDir 'settings.json'
    $fresh = "{`n  `"remoteControlAtStartup`": true`n}`n"
    $keyPattern = '"remoteControlAtStartup"\s*:\s*(true|false)'
    $newSettings = $null
    if (-not (Test-Path -LiteralPath $settingsPath)) {
        $newSettings = $fresh
    }
    else {
        $raw = Read-TextFile $settingsPath
        if (-not $raw.Trim() -or $raw.Trim() -match '^\{\s*\}$') {
            $newSettings = $fresh
        }
        elseif (-not (Test-ValidJson $raw)) {
            Write-Warning "$settingsPath is not valid JSON, so it was left unchanged. In Claude Code run /config and turn on 'Enable Remote Control for all sessions'."
        }
        elseif ($raw -match $keyPattern) {
            $newSettings = [regex]::Replace($raw, $keyPattern, '"remoteControlAtStartup": true')
        }
        else {
            # Insert the key right after the opening brace; keeps the rest of the file as it is.
            $openBrace = New-Object System.Text.RegularExpressions.Regex('^\s*\{')
            $newSettings = $openBrace.Replace($raw, "{`n  `"remoteControlAtStartup`": true,", 1)
        }
    }
    if ($null -ne $newSettings) {
        if (Test-ValidJson $newSettings) {
            Backup-Item $settingsPath
            Write-TextFile $settingsPath $newSettings
            Write-Step "Set remoteControlAtStartup = true in $settingsPath"
        }
        else {
            Write-Warning "Could not update $settingsPath safely; left unchanged. In Claude Code run /config and turn on 'Enable Remote Control for all sessions'."
        }
    }
}

# --- 5. Startup shortcut: Projects HQ -----------------------------------------
$startRemote = Join-Path $skillTarget 'scripts\start-remote.ps1'
if ($NoStartup) {
    Write-Step 'Skipped the Startup shortcut (-NoStartup).'
}
else {
    $shortcutPath = Join-Path ([Environment]::GetFolderPath('Startup')) 'Claude Projects HQ.lnk'
    $shell = New-Object -ComObject WScript.Shell
    $shortcut = $shell.CreateShortcut($shortcutPath)
    $shortcut.TargetPath = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
    $shortcut.Arguments = '-NoExit -NoProfile -ExecutionPolicy Bypass -File "{0}" -Path "{1}" -Name "Projects HQ" -InPlace' -f $startRemote, $ProjectsRoot
    $shortcut.WorkingDirectory = $ProjectsRoot
    $shortcut.WindowStyle = 7
    $shortcut.Description = 'Serves the projects folder through Claude Code Remote Control at login.'
    $shortcut.Save()
    Write-Step "Startup shortcut: $shortcutPath"
}

# --- 6. Start Projects HQ now -------------------------------------------------
$claudeCmd = Get-Command claude -ErrorAction SilentlyContinue
if (-not $claudeCmd) {
    Write-Warning "Claude Code CLI ('claude') was not found in PATH, so Projects HQ was not started. Install Claude Code, then run: powershell -ExecutionPolicy Bypass -File `"$startRemote`" -Path `"$ProjectsRoot`" -Name `"Projects HQ`""
}
elseif ($NoLaunch) {
    Write-Step 'Skipped starting Projects HQ (-NoLaunch).'
}
else {
    $result = & $startRemote -Path $ProjectsRoot -Name 'Projects HQ'
    Write-Step "Projects HQ: $result"
}

Write-Host ''
Write-Host 'Done. Remaining one-time steps:'
Write-Host '  1. In the Projects HQ window, if it asks "Enable Remote Control? (y/n)", answer y.'
Write-Host '  2. Claude Desktop app: Settings > Claude Code > turn on "Connect new sessions to Remote Control".'
Write-Host '  3. Chrome fallback for logins: install and sign in to the Claude in Chrome extension, then in Claude Code run /chrome and choose "Enabled by default".'
Write-Host '  4. On the phone: Claude app > Code > open "Projects HQ" and say "new project".'
if (Test-Path -LiteralPath $backupDir) { Write-Host "Backups: $backupDir" }

<#
.SYNOPSIS
  Creates a new project folder under the standard projects root and registers it in PROJECTS.md.

.DESCRIPTION
  Used by the new-project Claude Code skill. Never overwrites an existing folder.
  Compatible with Windows PowerShell 5.1 and PowerShell 7+.
  Prints one JSON line describing the result.

.EXAMPLE
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File new-project.ps1 -Name vortex-sample-pack -Title "VORTEX Sample Pack" -Type music -Description "Psytrance sample pack for sale"
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$Name,
    [string]$Title = '',
    [ValidateSet('app', 'plugin', 'automation', 'music', 'content', 'business', 'research', 'other')]
    [string]$Type = 'other',
    [string]$Description = '',
    [string]$Root = '',
    # Permission mode for Remote Control sessions of this project; stored in .claude\remote-control.json.
    [ValidateSet('default', 'acceptEdits', 'auto', 'bypassPermissions')]
    [string]$PermissionMode = 'default',
    [switch]$NoGit,
    [switch]$StartRemoteControl
)

Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Write-TextFile([string]$Path, [string]$Content) {
    [System.IO.File]::WriteAllText($Path, $Content, $Utf8NoBom)
}

function Get-CleanText([string]$Text) {
    # Single line, no characters that break Markdown tables or command lines.
    if ($null -eq $Text) { return '' }
    return (($Text -replace '[\r\n\t]+', ' ') -replace '["|`]', '').Trim()
}

function Get-ProjectsRoot {
    if ($Root) { return $Root }
    $configPath = Join-Path (Split-Path -Parent $PSScriptRoot) 'config.json'
    if (Test-Path -LiteralPath $configPath) {
        $config = [System.IO.File]::ReadAllText($configPath) | ConvertFrom-Json
        if ($config.PSObject.Properties['projectsRoot'] -and $config.projectsRoot) {
            return [string]$config.projectsRoot
        }
    }
    $userHome = $env:USERPROFILE
    if (-not $userHome) { $userHome = $HOME }
    return (Join-Path $userHome 'Projects')
}

# --- Validate input -----------------------------------------------------------
if ($Name.Length -gt 50 -or $Name -cnotmatch '^[a-z0-9]+(-[a-z0-9]+)*$') {
    throw "Invalid project name '$Name'. Use kebab-case English: lowercase letters, digits and single hyphens, up to 50 characters (e.g. vortex-sample-pack)."
}

$Title = Get-CleanText $Title
if (-not $Title) {
    $Title = (Get-Culture).TextInfo.ToTitleCase($Name.Replace('-', ' '))
}
$Description = Get-CleanText $Description

$rootPath = [System.IO.Path]::GetFullPath((Get-ProjectsRoot))
$projectPath = Join-Path $rootPath $Name

if (Test-Path -LiteralPath $projectPath) {
    throw "Project folder already exists: $projectPath. Nothing was changed."
}

# --- Create folders and files -------------------------------------------------
$created = (Get-Date).ToString('yyyy-MM-dd')

New-Item -ItemType Directory -Path $rootPath -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $rootPath '_archive') -Force | Out-Null
New-Item -ItemType Directory -Path $projectPath | Out-Null
New-Item -ItemType Directory -Path (Join-Path $projectPath 'docs') | Out-Null
New-Item -ItemType Directory -Path (Join-Path $projectPath '.claude') | Out-Null

Write-TextFile (Join-Path $projectPath '.claude\remote-control.json') ([pscustomobject]@{ permissionMode = $PermissionMode } | ConvertTo-Json)

$descriptionLine = $Description
if (-not $descriptionLine) { $descriptionLine = 'TODO: one-line description.' }

Write-TextFile (Join-Path $projectPath 'README.md') @"
# $Title

$descriptionLine

- Type: $Type
- Created: $created
- Brief: [docs/BRIEF.md](docs/BRIEF.md)
"@

Write-TextFile (Join-Path $projectPath 'CLAUDE.md') @"
# $Title

$descriptionLine

Intake is not written yet. The full brief belongs in docs/BRIEF.md.

## Working rules
- Talk to Daniel in Hebrew; code, docs and commit messages in English.
- Record significant decisions in docs/DECISIONS.md.
"@

Write-TextFile (Join-Path $projectPath 'docs\BRIEF.md') @"
# $Title - Brief

Created: $created

TODO: intake answers, MVP, risks and open questions.
"@

Write-TextFile (Join-Path $projectPath 'docs\DECISIONS.md') @"
# Decision log

| Date | Decision | Why |
|---|---|---|
"@

Write-TextFile (Join-Path $projectPath '.gitignore') @"
# Secrets
.env
.env.*
!.env.example
.claude/settings.local.json

# OS and editors
.DS_Store
Thumbs.db
desktop.ini
.vscode/
.idea/

# Dependencies and builds
node_modules/
.venv/
venv/
__pycache__/
*.pyc
dist/
build/
out/
*.log
"@

# --- Git ----------------------------------------------------------------------
$gitStatus = 'skipped'
if (-not $NoGit) {
    if (Get-Command git -ErrorAction SilentlyContinue) {
        & git -c init.defaultBranch=main -C $projectPath init -q
        if ($LASTEXITCODE -eq 0) {
            # Older git ignores init.defaultBranch; this names the first branch main on any version.
            & git -C $projectPath symbolic-ref HEAD refs/heads/main
            $gitStatus = 'initialized'
        }
        else {
            $gitStatus = 'git init failed'
        }
    }
    else {
        $gitStatus = 'git not found'
    }
}

# --- Register in PROJECTS.md --------------------------------------------------
$registryPath = Join-Path $rootPath 'PROJECTS.md'
$registryHeader = "# Projects`n`n| Project | Type | Created | Status | Description |`n|---|---|---|---|---|`n"
if (-not (Test-Path -LiteralPath $registryPath)) {
    Write-TextFile $registryPath $registryHeader
}
$existing = [System.IO.File]::ReadAllText($registryPath)
$row = "| [$Title](./$Name/) | $Type | $created | active | $Description |`n"
if ($existing.Length -gt 0 -and -not $existing.EndsWith("`n")) { $row = "`n" + $row }
[System.IO.File]::AppendAllText($registryPath, $row, $Utf8NoBom)

# --- Optional: Remote Control -------------------------------------------------
$remoteControl = 'not started'
if ($StartRemoteControl) {
    & (Join-Path $PSScriptRoot 'start-remote.ps1') -Path $projectPath -Name $Title -PermissionMode $PermissionMode | Out-Null
    $remoteControl = 'started'
}

[pscustomobject]@{
    path           = $projectPath
    name           = $Name
    title          = $Title
    type           = $Type
    permissionMode = $PermissionMode
    git            = $gitStatus
    registry       = $registryPath
    remoteControl  = $remoteControl
} | ConvertTo-Json -Compress

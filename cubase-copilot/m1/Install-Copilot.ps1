# Cubase Copilot installer (Windows). Run through Install.cmd.
# - Reports installed and running Cubase versions, and writes them to the app's config.js
# - Checks the loopMIDI ports: "Copilot MCU To/From Cubase" (Cubase 11+, Mackie Control)
#   and "Copilot To/From Cubase" (MIDI Remote bridge, Cubase 13.0.50+)
# - Offers to install loopMIDI with winget if it is missing (asks first)
# - Copies the app, the MIDI Remote script, and creates a desktop shortcut (Edge app window)
# - Installs the speech model (whisper, free) for the plug-in's mic
# It changes nothing inside Cubase's own settings.

$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
function Say($text, $color = 'Gray') { Write-Host $text -ForegroundColor $color }

Say "`n=== Cubase Copilot 0.7 ===`n" 'Yellow'

# 1) Cubase versions
$cubases = @()
foreach ($base in @("$env:ProgramFiles\Steinberg")) {
  if (Test-Path $base) {
    Get-ChildItem $base -Directory -Filter 'Cubase*' | ForEach-Object {
      $exe = Get-ChildItem $_.FullName -Filter 'Cubase*.exe' -ErrorAction SilentlyContinue | Select-Object -First 1
      if ($exe) { $cubases += [pscustomobject]@{ Folder = $_.Name; Version = $exe.VersionInfo.ProductVersion; Exe = $exe.FullName } }
    }
  }
}
Get-Process -Name 'Cubase*' -ErrorAction SilentlyContinue | ForEach-Object {
  try { $p = $_.MainModule.FileName; if ($p -and -not ($cubases | Where-Object { $_.Exe -eq $p })) { $vi = (Get-Item $p).VersionInfo; $cubases += [pscustomobject]@{ Folder = (Split-Path (Split-Path $p -Parent) -Leaf); Version = $vi.ProductVersion; Exe = $p } } } catch {}
}
if ($cubases.Count -eq 0) { Say "Cubase was not found under $env:ProgramFiles\Steinberg." 'Red' }
else { $cubases | ForEach-Object { Say ("Found: {0}  version {1}" -f $_.Folder, $_.Version) 'Green' } }
$major = ($cubases | ForEach-Object { [int](($_.Version -split '\.')[0]) } | Measure-Object -Maximum).Maximum
if ($major -and $major -lt 13) { Say "Mode: Mackie Control (Cubase $major). Upgrading to 13.0.50+ later unlocks the full MIDI Remote mode." 'Yellow' }

# loopMIDI
$loop = Get-Process -Name 'loopMIDI' -ErrorAction SilentlyContinue
$loopExe = @("${env:ProgramFiles(x86)}\Tobias Erichsen\loopMIDI\loopMIDI.exe", "$env:ProgramFiles\Tobias Erichsen\loopMIDI\loopMIDI.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $loopExe) {
  Say "`nloopMIDI is not installed." 'Red'
  $ans = Read-Host "Install loopMIDI now with winget (free for personal use)? [y/N]"
  if ($ans -match '^[yY]') { winget install -e --id TobiasErichsen.loopMIDI --accept-package-agreements --accept-source-agreements }
} elseif (-not $loop) { Say "`nStarting loopMIDI..." ; Start-Process $loopExe }

# 2) MIDI ports (WinMM names, the same ones Cubase and Edge see)
Add-Type -Namespace Copilot -Name WinMM -MemberDefinition @'
[System.Runtime.InteropServices.StructLayout(System.Runtime.InteropServices.LayoutKind.Sequential, CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
public struct MIDIINCAPS { public ushort wMid; public ushort wPid; public uint vDriverVersion; [System.Runtime.InteropServices.MarshalAs(System.Runtime.InteropServices.UnmanagedType.ByValTStr, SizeConst = 32)] public string szPname; public uint dwSupport; }
[System.Runtime.InteropServices.StructLayout(System.Runtime.InteropServices.LayoutKind.Sequential, CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
public struct MIDIOUTCAPS { public ushort wMid; public ushort wPid; public uint vDriverVersion; [System.Runtime.InteropServices.MarshalAs(System.Runtime.InteropServices.UnmanagedType.ByValTStr, SizeConst = 32)] public string szPname; public ushort wTechnology; public ushort wVoices; public ushort wNotes; public ushort wChannelMask; public uint dwSupport; }
[System.Runtime.InteropServices.DllImport("winmm.dll")] public static extern uint midiInGetNumDevs();
[System.Runtime.InteropServices.DllImport("winmm.dll")] public static extern uint midiOutGetNumDevs();
[System.Runtime.InteropServices.DllImport("winmm.dll", CharSet = System.Runtime.InteropServices.CharSet.Unicode)] public static extern uint midiInGetDevCaps(System.UIntPtr id, ref MIDIINCAPS caps, uint size);
[System.Runtime.InteropServices.DllImport("winmm.dll", CharSet = System.Runtime.InteropServices.CharSet.Unicode)] public static extern uint midiOutGetDevCaps(System.UIntPtr id, ref MIDIOUTCAPS caps, uint size);
'@
$ins = @(); $outs = @()
for ($i = 0; $i -lt [Copilot.WinMM]::midiInGetNumDevs(); $i++) { $c = New-Object Copilot.WinMM+MIDIINCAPS; [void][Copilot.WinMM]::midiInGetDevCaps([UIntPtr][uint32]$i, [ref]$c, [Runtime.InteropServices.Marshal]::SizeOf($c)); $ins += $c.szPname }
for ($i = 0; $i -lt [Copilot.WinMM]::midiOutGetNumDevs(); $i++) { $c = New-Object Copilot.WinMM+MIDIOUTCAPS; [void][Copilot.WinMM]::midiOutGetDevCaps([UIntPtr][uint32]$i, [ref]$c, [Runtime.InteropServices.Marshal]::SizeOf($c)); $outs += $c.szPname }
Say "`nMIDI inputs:  $($ins -join ', ')"
Say "MIDI outputs: $($outs -join ', ')"
function Has($n) { return [bool](($ins + $outs) | Where-Object { $_ -eq $n -or $_ -like "$n*" }) }
$need = @('Copilot MCU To Cubase', 'Copilot MCU From Cubase')
if ($major -ge 13) { $need += @('Copilot To Cubase', 'Copilot From Cubase') }
$missing = $need | Where-Object { -not (Has $_) }
$loopA = $ins | Where-Object { $_ -match 'loopback' -and $_ -match '\(A\)|\bA$' } | Select-Object -First 1
$loopB = $ins | Where-Object { $_ -match 'loopback' -and $_ -match '\(B\)|\bB$' } | Select-Object -First 1
$portsJson = ''
if ($missing -and $loopA -and $loopB -and ($outs -contains $loopA)) {
  Say "`nFound a built-in Windows MIDI loopback: '$loopA' <-> '$loopB'. Using it instead of loopMIDI." 'Green'
  Say "In Cubase, set Mackie Control MIDI Input and Output to: $loopB" 'Yellow'
  $portsJson = (ConvertTo-Json -InputObject ([ordered]@{ mcuIn = $loopA; mcuOut = $loopA }) -Compress)
  $missing = $missing | Where-Object { $_ -notlike 'Copilot MCU*' }
}
if ($missing) {
  Say "`nMissing loopMIDI ports: $($missing -join ', ')" 'Red'
  Say "Open loopMIDI, type each name exactly in 'New port-name' and press +. Then run Install.cmd again." 'Red'
} else { Say "`nAll needed Copilot MIDI ports exist." 'Green' }

# 3) Copy the MIDI Remote script (shared by all Cubase versions)
$docs = [Environment]::GetFolderPath('MyDocuments')
$scriptDir = Join-Path $docs 'Steinberg\Cubase\MIDI Remote\Driver Scripts\Local\Copilot\Bridge'
New-Item -ItemType Directory -Force -Path $scriptDir | Out-Null
Copy-Item (Join-Path $here 'cubase-script\Copilot\Bridge\Copilot_Bridge.js') $scriptDir -Force
Say "`nMIDI Remote script installed: $scriptDir\Copilot_Bridge.js" 'Green'

# 3b) Install the Copilot VST3 plugin (chat window inside Cubase), if the package contains it.
$vstZip = @((Join-Path $here 'Copilot-VST3.zip'), (Join-Path $here 'dist\Copilot-VST3.zip')) | Where-Object { Test-Path $_ } | Select-Object -First 1
if ($vstZip) {
  $vstDir = Join-Path $env:CommonProgramFiles 'VST3'
  Say "`nInstalling the Copilot VST3 plugin into $vstDir ..." 'Yellow'
  $installed = $false
  # Many studio PCs already allow writing there; only ask Windows for permission when needed.
  try { Expand-Archive -LiteralPath $vstZip -DestinationPath $vstDir -Force -ErrorAction Stop; $installed = $true } catch { }
  if (-not $installed) {
    # quotes doubled: a ' in a folder name must not end the string in this elevated command
    $cmd = "Expand-Archive -LiteralPath '$($vstZip -replace "'", "''")' -DestinationPath '$($vstDir -replace "'", "''")' -Force"
    try {
      $p = Start-Process powershell -Verb RunAs -Wait -PassThru -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', $cmd)
    } catch { Say "Plugin install was cancelled or failed: $($_.Exception.Message)" 'Red' }
  }
  if (Test-Path (Join-Path $vstDir 'Copilot.vst3\Contents\x86_64-win\Copilot.vst3')) { Say "Copilot.vst3 installed. Restart Cubase so it finds the plugin." 'Green' }
  else { Say "Copilot.vst3 was not installed. Copy the Copilot.vst3 folder from Copilot-VST3.zip into $vstDir by hand." 'Red' }
} else { Say "`nNo Copilot-VST3.zip next to the installer; skipping the plugin." 'Gray' }

# 3c) The speech model (whisper, MIT, free): installed with the plug-in so the mic tells Hebrew from English with no
#     step for the user. Same file, place and check as plugin/Source/SpeechService.cpp; the plug-in fetches it itself
#     in the background if this step couldn't.
$modelDir = Join-Path $env:APPDATA 'CubaseCopilot\models'
$model = Join-Path $modelDir 'ggml-small-q8_0.bin'
$modelSha = '49c8fb02b65e6049d5fa6c04f81f53b867b5ec9540406812c643f177317f779f'
if ((Test-Path $model) -and (Get-Item $model).Length -eq 264464607) { Say "`nSpeech model already installed." 'Green' }
else {
  Say "`nInstalling the speech model (264 MB, once)..." 'Yellow'
  New-Item -ItemType Directory -Force -Path $modelDir | Out-Null
  $part = "$model.part"
  try {
    $ProgressPreference = 'SilentlyContinue'   # Invoke-WebRequest is many times slower with its progress bar
    Invoke-WebRequest -UseBasicParsing -Uri 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q8_0.bin' -OutFile $part
    if ((Get-FileHash -Algorithm SHA256 $part).Hash.ToLower() -ne $modelSha) { throw 'the file did not pass its check' }
    Move-Item -Force $part $model
    Say "Speech model installed." 'Green'
  } catch {
    Remove-Item -Force $part -ErrorAction SilentlyContinue
    Say "Speech model not installed now ($($_.Exception.Message)). The plug-in will get it by itself later." 'Yellow'
  }
}

# 4) Copy the app and create a desktop shortcut (Edge app window)
$appDir = Join-Path $env:LOCALAPPDATA 'CubaseCopilot'
New-Item -ItemType Directory -Force -Path $appDir | Out-Null
Copy-Item (Join-Path $here 'app\Copilot.html') $appDir -Force
$appFile = Join-Path $appDir 'Copilot.html'
$list = @($cubases | ForEach-Object { [ordered]@{ folder = $_.Folder; version = $_.Version } })
$json = if ($list.Count -gt 0) { ConvertTo-Json -InputObject $list -Compress } else { '[]' }
if ($list.Count -eq 1 -and $json -notmatch '^\[') { $json = "[$json]" }
$portsPart = if ($portsJson) { ", ports: $portsJson" } else { '' }
Set-Content -Path (Join-Path $appDir 'config.js') -Value "window.COPILOT_ENV = { cubase: $json$portsPart };" -Encoding UTF8
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
$url = 'file:///' + ($appFile -replace '\\', '/')
$desktop = [Environment]::GetFolderPath('Desktop')
$lnk = Join-Path $desktop 'Cubase Copilot.lnk'
$shell = New-Object -ComObject WScript.Shell
$sc = $shell.CreateShortcut($lnk)
if ($edge) { $sc.TargetPath = $edge; $sc.Arguments = "--app=`"$url`" --window-size=430,780" } else { $sc.TargetPath = $appFile }
$sc.WorkingDirectory = $appDir
$sc.Save()
Say "App installed: $appFile" 'Green'
Say "Desktop shortcut: $lnk" 'Green'

Say "`nNext:" 'Yellow'
Say " 1. Keep loopMIDI running. If Cubase was open while the ports were created, restart Cubase."
Say " 2. Cubase 11/12: Studio > Studio Setup > + > Mackie Control. MIDI Input = 'Copilot MCU To Cubase', MIDI Output = 'Copilot MCU From Cubase'. Apply."
Say "    Then assign F1-F8 in its User Commands (table in README.he.md) and untick the Copilot ports under MIDI Port Setup > 'In All MIDI Inputs'."
Say " 3. Restart Cubase. In the Stereo Out channel, put 'Copilot' (Tools) in the last insert slot: its window is the chat. (Or use the 'Cubase Copilot' desktop shortcut.)"
Say " 4. In the app: second tab (diagnostics) > run the automatic check > copy the report.`n"

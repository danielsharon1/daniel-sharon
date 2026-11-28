# Cubase Copilot M1 installer (Windows). Run through Install.cmd.
# - Reports installed Cubase versions
# - Checks that the two loopMIDI ports exist
# - Copies the MIDI Remote script and the app
# - Creates a desktop shortcut that opens the app as a small Edge window
# It changes nothing inside Cubase's own settings.

$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
function Say($text, $color = 'Gray') { Write-Host $text -ForegroundColor $color }

Say "`n=== Cubase Copilot - test build (M1) ===`n" 'Yellow'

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
if ($cubases.Count -eq 0) { Say "Cubase was not found under $env:ProgramFiles\Steinberg." 'Red' }
else { $cubases | ForEach-Object { Say ("Found: {0}  version {1}" -f $_.Folder, $_.Version) 'Green' } }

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
$need = @('Copilot To Cubase', 'Copilot From Cubase')
$missing = $need | Where-Object { $n = $_; -not (($ins + $outs) | Where-Object { $_ -like "*$n*" }) }
if ($missing) {
  Say "`nMissing loopMIDI ports: $($missing -join ', ')" 'Red'
  Say "Open loopMIDI, type each name exactly in 'New port-name' and press +. Then run Install.cmd again." 'Red'
} else { Say "`nBoth Copilot MIDI ports exist." 'Green' }

# 3) Copy the MIDI Remote script (shared by all Cubase versions)
$docs = [Environment]::GetFolderPath('MyDocuments')
$scriptDir = Join-Path $docs 'Steinberg\Cubase\MIDI Remote\Driver Scripts\Local\Copilot\Bridge'
New-Item -ItemType Directory -Force -Path $scriptDir | Out-Null
Copy-Item (Join-Path $here 'cubase-script\Copilot\Bridge\Copilot_Bridge.js') $scriptDir -Force
Say "`nMIDI Remote script installed: $scriptDir\Copilot_Bridge.js" 'Green'

# 4) Copy the app and create a desktop shortcut (Edge app window)
$appDir = Join-Path $env:LOCALAPPDATA 'CubaseCopilot'
New-Item -ItemType Directory -Force -Path $appDir | Out-Null
Copy-Item (Join-Path $here 'app\Copilot.html') $appDir -Force
$appFile = Join-Path $appDir 'Copilot.html'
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
Say " 2. Open Cubase and a project (use a copy for testing). The script loads by itself when it sees the ports."
Say " 3. Double-click 'Cubase Copilot' on the desktop and allow MIDI access (including SysEx)."
Say " 4. In the app: open the second tab (diagnostics) > run the automatic check > copy the report.`n"

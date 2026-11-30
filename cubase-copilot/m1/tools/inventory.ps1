# Read-only plug-in inventory from Cubase 11's own caches (no input to Cubase).
# Output: CSV with format, name, vendor, category, cid, hidden, path.
#   format   VST3 | VST2
#   category VST3 SubCategories (e.g. "Instrument|Synth", "Fx|Reverb"); VST2 subCategory ("Instrument", "Fx", "Fx|Reverb", ...)
#   hidden   "yes" for a VST2 whose cid equals the cid of a VST3 audio class: Cubase shows only the VST3 then
#            (checked against the Add Track > Instrument selector in live run 20: all 11 such VST2 were hidden, all others listed)
# Sources (all under %APPDATA%\Steinberg\Cubase 11_64):
#   Cubase Pro VST3 Cache\vst3plugins.xml   every VST3 in the VST3 folders (UTF-8, no BOM)
#   Cubase Pro Module Cache.xml             Cubase's built-in Steinberg VST3 set; class Vendor is often "" (UTF-8, no BOM)
#   Vst2xPlugin Infos Cubase.xml            scanned VST2 (UTF-8, no BOM); entries with an empty Vst2xPlugInfo are non-plug-in DLLs
param(
  [string]$CubaseDir = (Join-Path $env:APPDATA 'Steinberg\Cubase 11_64'),
  [string]$Out = (Join-Path (Get-Location) 'inventory.csv')
)
$rows = New-Object System.Collections.Generic.List[object]
$seen3 = @{}

# VST3 from the VST3 folder cache
$f3 = Join-Path $CubaseDir 'Cubase Pro VST3 Cache\vst3plugins.xml'
if (Test-Path $f3) {
  [xml]$c = Get-Content $f3 -Raw -Encoding UTF8
  foreach ($p in $c.plugins.plugin) {
    foreach ($cl in $p.class) {
      if ($cl.category -ne 'Audio Module Class') { continue }
      $cid = "$($cl.cid)".ToUpper(); if ($seen3.ContainsKey($cid)) { continue }; $seen3[$cid] = $cl.name
      $rows.Add([pscustomobject]@{ format = 'VST3'; name = $cl.name; vendor = $(if ($cl.vendor) { $cl.vendor } else { $p.vendor }); category = $cl.subCategories; cid = $cid; hidden = ''; path = $p.path })
    }
  }
}

# VST3 built into Cubase (module cache): flat "Class NN - Field" values per module item
$fm = Join-Path $CubaseDir 'Cubase Pro Module Cache.xml'
if (Test-Path $fm) {
  [xml]$m = Get-Content $fm -Raw -Encoding UTF8
  foreach ($it in $m.ModuleManager.list.item) {
    $grp = ($it.string | Where-Object { $_.name -eq 'Group' }).value
    $vals = @{}; foreach ($s in @($it.member.string) + @($it.member.int)) { if ($s) { $vals[$s.name] = $s.value } }
    $modVendor = $vals['Vendor']
    foreach ($k in @($vals.Keys | Where-Object { $_ -match '^Class \d+ - Category$' })) {
      if ($vals[$k] -ne 'Audio Module Class') { continue }
      $n = $k -replace ' - Category$', ''
      $cid = "$($vals["$n - CID"])".ToUpper(); if ($seen3.ContainsKey($cid)) { continue }; $seen3[$cid] = $vals["$n - Name"]
      $v = $vals["$n - Vendor"]; if (-not $v) { $v = $(if ($modVendor) { $modVendor } else { 'Steinberg' }) }
      $rows.Add([pscustomobject]@{ format = 'VST3'; name = $vals["$n - Name"]; vendor = $v; category = $vals["$n - SubCategories"]; cid = $cid; hidden = ''; path = $grp })
    }
  }
}

# VST2
$f2 = Join-Path $CubaseDir 'Vst2xPlugin Infos Cubase.xml'
if (Test-Path $f2) {
  [xml]$x = Get-Content $f2 -Raw -Encoding UTF8
  foreach ($it in $x.Vst2xPlugins.list.item) {
    $info = $it.member.member; if (-not $info -or $info.ChildNodes.Count -eq 0) { continue }
    $v = @{}; foreach ($s in $info.string) { $v[$s.name] = $s.value }
    if (-not $v['name']) { continue }
    $cid = "$($v['cid'])".ToUpper()
    $rows.Add([pscustomobject]@{ format = 'VST2'; name = $v['name']; vendor = $v['vendor']; category = $v['subCategory']; cid = $cid; hidden = $(if ($seen3.ContainsKey($cid)) { 'yes' } else { '' }); path = (($it.string | Where-Object { $_.name -eq 'Group' }).value -replace '^Vst2xPlug\\', '') })
  }
}

$rows | Sort-Object format, category, name | Export-Csv $Out -NoTypeInformation -Encoding UTF8
"rows: $($rows.Count)  (VST3 $(@($rows | Where-Object format -eq 'VST3').Count), VST2 $(@($rows | Where-Object format -eq 'VST2').Count), VST2 hidden by a VST3 with the same cid: $(@($rows | Where-Object hidden -eq 'yes').Count))  -> $Out"

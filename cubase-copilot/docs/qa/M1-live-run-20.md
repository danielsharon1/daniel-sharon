# M1 live run 20: synths (step 1 of the step-by-step pass) and the plug-in inventory

Date: 2026-11-30, about 20:05–20:30 local time (log and watcher clock 18:21–18:28 UTC). Codex processes are present but idle (≈0 s CPU over 6 s, running since 26/11). Quit with Don't Save, installed the 89af164 build from `m1/dist/Copilot-VST3.zip` (c479682) plus Copilot.html, restarted (eLicenser OK, PACE "Little Radiator V5" popup closed), Create Empty, Copilot on Stereo Out. Rules as before: no PrintWindow on Copilot, EDIT never with SHIFT, nothing saved, licensing prompts left alone, MCU check only after the answer. The harness is user-like (one real click per send, no forced foreground) with a 100 ms window watcher (UTC). Plug-in editors were moved aside (SetWindowPos, not closed) to read the chat.

## A. Inventory
See **[M1-plugin-inventory.md](M1-plugin-inventory.md)**. Short version:
- 555 entries from Cubase's caches: 326 VST3 (Steinberg's built-in set plus the VST3 folder) and 229 VST2.
- 65 instrument entries, and 54 of them are listed in the Add Track → Instrument selector. I checked by opening it from the Project menu, scrolling the whole list and cancelling, with nothing loaded.
- No Waves plug-in is in any cache, so Cubase doesn't offer Waves. Soundtoys (PACE) is present, and its activation popup appears at every start.
- **Where both a VST2 and a VST3 of a synth are listed under different names, Cubase's search picks the VST2 first:** "Serum" loaded **Serum_x64** (VST2) and "Zebra2" loaded **Zebra2(x64)** (VST2), even though the VST3 "Serum" and "Zebra2" are in the list.
- `%APPDATA%\CubaseCopilot\requests-to-teach.jsonl` (90 bytes, 30/11 12:24 local) holds one line: `{"at":"2026-11-30T10:24:08.250Z","text":"תכין לי קפה","reason":"not-understood"}`. **That's a test line** (my unknown-request check from an earlier run). The in-app list "בקשות שעוד לא למדתי (1)" shows the same single entry: "2026-11-30 10:24 תכין לי קפה". **Nothing from this run was added** (see B, "זברה").

## B. Synths (fresh empty project; Copilot on Stereo Out)

| # | Request | Chat answer (verbatim) | INSTRUMENT read-back (MCU, SELECT strip → INSTRUMENT) | Track | Editor | Time (sent → editor in front) |
|---|---|---|---|---|---|---|
| 1 | תפתח סינת | "נוצר ערוץ HALi01 (1 ערוצים)." / "פתחתי HALion Sonic SE בערוץ HALi01." | "User On HALion Sonic SE" / "Instrument HALion Sonic SE 01- Instr" | HALion Sonic SE 01 (LCD HALi01) | "01 - HALion Sonic SE" in front | ≈ 3–4 s (Add Track gone after 1.9 s; log addInstrument ok at +4.4 s) |
| 2 | תפתח רטרולוג | "נוצר ערוץ Retr01 (2 ערוצים)." / "פתחתי Retrologue בערוץ Retr01." | "User On Retrologue" / "Retrologue 01- Instr" | Retrologue 01 | "02 - Retrologue" in front | 2.9 s |
| 3 | תפתח סינת Serum | "נוצר ערוץ Seru01 (3 ערוצים)." / "פתחתי Serum_x64 בערוץ Seru01." | "User On Serum_x64" / "Serum_x64 01- Instr" | Serum_x64 01 | "03 - Serum_x64" in front; no licensing window | 4.4 s |
| 4 | תפתח סינת Zebra2 | "נוצר ערוץ Zebr01 (4 ערוצים)." / "פתחתי Zebra2(x64) בערוץ Zebr01." | "User On Zebra2(x64)" / "Zebra2(x64) 01- Instr" | Zebra2(x64) 01 | "04 - Zebra2(x64)" in front; no licensing window | 2.3 s |
| 5 | תפתח סינת Pendulate | "נוצר ערוץ Pend01 (5 ערוצים)." / "פתחתי Pendulate בערוץ Pend01." | "User On Pendulate" / "Pendulate 01- Instr" | Pendulate 01 | "05 - Pendulate" in front | 2.2 s |
| 6 | **תפתח סינת זברה** (Hebrew, not in Copilot's list) | **"נוצר ערוץ HALi02 (6 ערוצים)." / "פתחתי HALion Sonic SE בערוץ HALi02."** | "User On HALion Sonic SE" / "HALion Sonic SE 02- Instr" | HALion Sonic SE 02 | "06 - HALion Sonic SE" in front | 2.2 s |
| 7 | **תפתח סינת ויטל** (Hebrew; Vital is not installed) | "נוצר ערוץ FabF01 (7 ערוצים)." / **"ביקשת Vital, אבל ב-Cubase אין אינסטרומנט בשם הזה, והחיפוש שלו טען את הקרוב ביותר: FabFilter One. להשאיר אותו?"** with the buttons "להשאיר את FabFilter One" / "להסיר את הערוץ" | (track removed by step 8) | FabFilter One 01 | "07 - FabFilter One" in front | 2.3 s |
| 8 | בטל | "ביטלתי: הוספת ערוץ." | LCD names afterwards: "HALi01 Retr01 Seru01 Zebr01 Pend01 HALi02" (FabF01 gone) | — | the FabFilter One editor closed with the track | — |

Log lines (diagnostics tab), all successful; there were no failure lines in this run:
```
18:23:01.001 native Add Track 473x330 @120 · click 1 sent · selector open
18:23:04.613 native fillAddTrack addInstrument HALion Sonic SE → {"ok":true,"named":false}
18:24:00.020 native fillAddTrack addInstrument Retrologue → {"ok":true,"named":false}
18:24:45.890 native fillAddTrack addInstrument Serum → {"ok":true,"named":false}
18:25:32.906 native fillAddTrack addInstrument zebra2 → {"ok":true,"named":false}
18:26:20.236 native fillAddTrack addInstrument pendulate → {"ok":true,"named":false}
18:27:04.214 native fillAddTrack addInstrument HALion Sonic SE → {"ok":true,"named":false}     ← "זברה"
18:27:31.805 native fillAddTrack addInstrument Vital → {"ok":true,"named":false}               ← "ויטל"
```
Each Add Track: dialog 473×330 → instrument selector open → dialog closed within ≈2 s.

## Findings (for the fix step)
1. **"זברה" isn't recognised and silently falls back to the default HALion Sonic SE.** There's no "I didn't recognise זברה" message, and it isn't added to the to-teach list. The user thinks they got Zebra. Compare "ויטל", which Copilot did transliterate to Vital and handled well (it said Cubase has none, named the closest match, and asked whether to keep it).
2. **VST2 is picked over VST3** when both are listed (Serum → Serum_x64, Zebra2 → Zebra2(x64)). That is Cubase's search order (the VST2 entries sit in the "Other" folder above "Synth"). If VST3 is preferred, Copilot could type the exact VST3 name and pick the "///" entry, or use the inventory to choose.
3. After "בטל" removed FabF01, the question card's buttons ("להשאיר את FabFilter One" / "להסיר את הערוץ") stay active in the chat. Pressing them now refers to a removed track. Minor.
4. Track names take the plug-in's name with suffixes: "Serum_x64 01", "Zebra2(x64) 01", so the LCD shows "Seru01" and "Zebr01".
5. Pendulate exists as both VST2 and VST3. The editor title "05 - Pendulate" doesn't say which one loaded.

## End state
Plug-in editors closed (windows: Copilot, MixConsole, Project). Cubase is on the unsaved Untitled1 with HALion Sonic SE 01, Retrologue 01, Serum_x64 01, Zebra2(x64) 01, Pendulate 01 and HALion Sonic SE 02. Stereo Out has Copilot only. The Copilot window is open on the chat tab.

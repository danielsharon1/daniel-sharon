# M1 live run 21: build 4a42384 (f703c37), synths by Hebrew name from the installed-plug-in list

Date: 2026-11-30, about 20:45–21:10 local time (log and watcher clock 18:48–19:09 UTC). Codex processes are present but idle (≈0 s CPU over 6 s, running since 26/11). Quit with Don't Save, installed 4a42384 (Copilot.vst3 5,794,816 bytes, 18:48:58 UTC) plus Copilot.html, restarted (eLicenser OK, PACE popup closed), Create Empty, Copilot on Stereo Out. Rules as before: no PrintWindow on Copilot, EDIT never with SHIFT, nothing saved, licensing prompts left alone, MCU checks only after answers. The harness is user-like (one real click per send) with a 100 ms window watcher (UTC). Editors were moved aside (not closed) to read the chat.

**Harness incident (mine, not Copilot's), before the test:** on my first attempt to load Copilot, my click on the MixConsole "Inserts" rack collapsed it, because the rack was already open. The selector didn't open, so my "Copilot" keystrokes went into the MixConsole and fired Cubase key commands: the full Add Track dialog opened, the EQ rack expanded, and a spectrum popup appeared. I closed the dialog (nothing added) and restarted Cubase with Don't Save on a fresh empty project. The whole run below is on that fresh project. My load script now types only after checking that the plug-in selector is the foreground window.

## 1. Plug-in list and load time
```
19:03:32.553 # driver: mackie
19:03:32.802 plugins 54 instruments, 387 effects · C:\Users\…\AppData\Roaming\Steinberg\Cubase 11_64\Cubase Pro VST3 Cache\vst3plugins.xml · …\Cubase Pro Module Cache.xml · …\Vst2xPlugin Infos Cubase.xml
```
- 54 instruments, the same number I counted in the Add Track selector in run 20. 387 effects.
- **Cubase didn't freeze.** I double-clicked Copilot in the insert selector at 19:03:30.584 and pinged Cubase's project window with WM_NULL (SendMessageTimeout) every 100 ms for 15 s from 19:03:31.340. There were 135 replies and no timeouts. The slowest was 235 ms (the first ping, during the plug-in's instantiation); all others were under 100 ms, including across the "plugins" line at 32.802.

## 2. Synths by Hebrew name (all on the first request)

| Request | Chat answer (verbatim) | MCU INSTRUMENT read-back | Track | Editor in front | Sent → editor in front |
|---|---|---|---|---|---|
| תפתח סינת זברה | "נוצר ערוץ Zebr01 (1 ערוצים)." / "פתחתי Zebra2(x64) בערוץ Zebr01." | "User On Zebra2(x64)" / "Zebra2(x64) 01- Instr" | Zebr01 | yes, "01 - Zebra2(x64)" | 2.3 s |
| תפתח סינת קונטקט | "נוצר ערוץ Kont01 (2 ערוצים)." / "פתחתי Kontakt בערוץ Kont01." | "User On Kontakt" / "Kontakt 01- Instr" | Kont01 | yes, "02 - Kontakt"; **no NI activation window** | 13.3 s (Add Track done in 1.8 s; Kontakt's own load is slow) |
| תפתח סינת מיני קורג | "נוצר ערוץ mini01 (3 ערוצים)." / "פתחתי miniKORG בערוץ mini01." | "User On miniKORG" / "miniKORG 01- Instr" | mini01 | yes, "03 - miniKORG" | 5.6 s |
| תפתח סינת ספקטור | "נוצר ערוץ Spec01 (4 ערוצים)." / "פתחתי Spector בערוץ Spec01." | "User On Spector" / "Spector 01- Instr" | Spec01 | yes, "04 - Spector" | 2.1 s |
| תפתח פיאנוטק (no "סינת") | "נוצר ערוץ Pian01 (5 ערוצים)." / "פתחתי Pianoteq 8 STAGE בערוץ Pian01." | "User On Pianoteq 8 STAGE" / "Pianoteq 8 STAGE 01- Instr" | Pian01 | yes, "05 - Pianoteq 8 STAGE" | 2.6 s |

Log, in order: `addInstrument Zebra2`, `Kontakt`, `miniKORG`, `Spector`, `Pianoteq 8 STAGE`, each `{"ok":true,"named":false}` after `Add Track 473x330 @120 · click 1 sent · selector open`.
Note: "זברה" resolved to the name "Zebra2", but **Cubase's search still loads the VST2 Zebra2(x64)** (run 20 finding 2). If the VST3 is wanted, Copilot has to pick the "///" entry. Whether miniKORG loaded as VST2 or VST3 can't be told from the window title; Kontakt, Spector and Pianoteq exist only once in the selector.

## 3. Not installed / unknown

| Request | Answer | Add Track? | Action | Result |
|---|---|---|---|---|
| תפתח סינת ויטל | "לא מצאתי אינסטרומנט בשם "Vital" בפלאגינים שמותקנים אצלך. התכוונת לאחד מאלה?" with the buttons **Hybrid_x64 / One / Twin 3 / HALion Sonic SE (ברירת המחדל) / ביטול** | **none** (the watcher saw no window) | clicked "ביטול" | "בסדר, לא פתחתי כלום."; buttons greyed out; nothing created |
| תפתח סינת בלבלבל | "לא מצאתי אינסטרומנט בשם "בלבלבל" בפלאגינים שמותקנים אצלך. התכוונת לאחד מאלה?" with **Analog Lab V / Velvet_x64 / LABS / HALion Sonic SE (ברירת המחדל) / ביטול** | none until the click | clicked the first, **Analog Lab V** (19:08:14.434) | Add Track 15.2 → closed 16.9, the editor "06 - Analog Lab V" at 23.6 (9.2 s after the click); "נוצר ערוץ Anal01 (6 ערוצים)." / "פתחתי Analog Lab V בערוץ Anal01."; MCU "User On Analog Lab V"; no Arturia activation window |

`requests-to-teach.jsonl` now holds:
```
{"at":"2026-11-30T10:24:08.250Z","text":"תכין לי קפה","reason":"not-understood"}        ← old test line
{"at":"2026-11-30T19:07:19.665Z","text":"תפתח סינת ויטל","reason":"unknown-instrument"}
{"at":"2026-11-30T19:07:52.557Z","text":"תפתח סינת בלבלבל","reason":"unknown-instrument"}
```
The in-app list shows "בקשות שעוד לא למדתי (3)".

Log around the button click:
```
19:08:15.138 focus Cubase took the focus right after a click: taking it back
19:08:15.649 native Add Track 473x330 @120 · click 1 sent · selector open
19:08:19.812 native fillAddTrack addInstrument Analog Lab V → {"ok":true,"named":false}
```
The focus guard fired because the Add Track dialog Copilot itself opened took the focus right after my click on the button. That's a false trigger, but it didn't disturb the flow. Consider ignoring focus changes Copilot causes itself.

## 4. Undo
"בטל" → **"ביטלתי: הוספת ערוץ."**. Anal01 and its editor are gone. LCD names: "Zebr01 Kont01 mini01 Spec01 Pian01".

## End state
Plug-in editors closed (windows: Copilot, MixConsole, Project). Cubase is on the unsaved Untitled1 with Zebra2(x64) 01, Kontakt 01, miniKORG 01, Spector 01 and Pianoteq 8 STAGE 01. Stereo Out has Copilot only. The Copilot window is open on the chat tab.

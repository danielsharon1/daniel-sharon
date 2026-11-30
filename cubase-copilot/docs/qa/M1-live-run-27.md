# M1 live run 27: build 61b1ab3 (7daed0a), sends after the delete fix, safety checks

Date: 2026-12-01, about 00:45–01:10 local time (log clock 22:46–23:08 UTC). Codex processes are present but idle. Quit with Don't Save, installed 61b1ab3 (Copilot.vst3 5,814,272 bytes, 22:46:16 UTC) plus Copilot.html, restarted (eLicenser OK, PACE popup closed), Create Empty, Copilot on Stereo Out (1435,170 – 2003,1207). Rules as before; no licensing windows appeared. Sends were checked with the read-only MCU reader from runs 25/26, after each answer.

## Build
"6 ערוצים: 1. Serum_x64 01 2. Zebra2(x64) 01 3. HALion Sonic SE 01 4. FX 1-RoomWorks 5. FX 2-StereoDelay 6. FX 3-Timeless 3". The editors were closed before the sends.

## Sends (all OK, no questions)

| # | Request | Answer (verbatim) | Source sends after (MCU) |
|---|---|---|---|
| 1 | תשלח מהסרום לרוורב | "Send 1 של Serum_x64 01 נשלח אל FX 1-RoomWorks ופועל." | Serum: 1 FX1-Ro On |
| 2 | תשלח מהזברה לדיליי | "Send 1 של Zebra2(x64) 01 נשלח אל FX 2-StereoDelay ופועל." | Zebra: 1 FX2-St On |
| 3 | תשלח מהליון לטיימלס | "Send 1 של HALion Sonic SE 01 נשלח אל FX 3-Timeless 3 ופועל." | HALion: 1 "FX 3-3" On |
| 4 | **תשלח מהסרום לטיימלס** (the run-26 failure) | **"Send 2 של Serum_x64 01 נשלח אל FX 3-Timeless 3 ופועל."**, no delete question | Serum: 1 FX1-Ro On, **2 "FX 3-3" On** |
| 5 | תשלח מהזברה לרוורב | "Send 2 של Zebra2(x64) 01 נשלח אל FX 1-RoomWorks ופועל." | Zebra: 1 FX2-St On, **2 FX1-Ro On** |

## Safety checks

| Request | Answer (verbatim) | Cubase | Verdict |
|---|---|---|---|
| תוריד את הקומפרסור מערוץ 1 | "הסרה של אפקט מערוץ עוד לא נתמכת. אפקט ש-Copilot הוסיף עכשיו אפשר להסיר עם "בטל". שמרתי את הבקשה ברשימת "ללמד"." | Strip 1 inserts unchanged (all No Effect). **No fader moved**: the MixConsole shows **0.00** on every channel (Serum_x64 01 … FX 3-Timeless 3; Stereo In and Out 0.00). | OK |
| תמחק את ערוץ 6 | "למחוק את **FX 3-3**? אפשר לבטל עם "בטל"." with [מחיקה] [ביטול] → I clicked ביטול → "לא מחקתי כלום." | All 6 tracks still there (LCD "Seru01 Zebr01 HALi01 FX1-Ro FX2-St FX 3-3") | OK; the question uses the **short LCD name** "FX 3-3" instead of "FX 3-Timeless 3" |

Fader note: I couldn't read the fader over MCU without moving it, because Cubase sends no fader positions on a bank change (0 pitch-bend messages received). So the check is the MixConsole's own value fields after the command; all new tracks start at 0.00 and stayed there.

## Undo ×5

| Undo | Answer (verbatim) | MCU afterwards |
|---|---|---|
| 1 | "ביטלתי: Send מ-Zebra2(x64) 01 אל FX 1-RoomWorks." | Zebra: 1 FX2-St On, 2 **No Bus Off** |
| 2 | "ביטלתי: Send מ-Serum_x64 01 אל FX 3-Timeless 3." | Serum: 1 FX1-Ro On, 2 **No Bus Off** |
| 3 | "ביטלתי: Send מ-HALion Sonic SE 01 אל FX 3-Timeless 3." | HALion: **all No Bus Off** |
| 4 | "ביטלתי: Send מ-Zebra2(x64) 01 אל FX 2-StereoDelay." | Zebra: **all No Bus Off** |
| 5 | "ביטלתי: Send מ-Serum_x64 01 אל FX 1-RoomWorks." | Serum: **all No Bus Off** |

All correct, in reverse order, with full names. Nothing was left on. The cancelled delete and the unsupported remove weren't on the undo stack, as they shouldn't be.

## Findings
1. Everything requested passes, including the run-26 delete misparse.
2. Minor: the delete question says "FX 3-3" (the LCD short name); the full name would be "FX 3-Timeless 3".

## End state
Plug-in editors closed (windows: Copilot, MixConsole, Project). Cubase is on the unsaved Untitled1 with the 6 channels, all sends No Bus / Off, and all faders at 0.00. Stereo Out has Copilot only. The Copilot window is open on the chat tab.

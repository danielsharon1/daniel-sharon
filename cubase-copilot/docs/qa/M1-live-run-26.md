# M1 live run 26: build 335a569 (4bba8d4), sends with Hebrew names, delay preference, full names

Date: 2026-12-01, about 00:15–00:35 local time (log clock 22:17–22:34 UTC). Codex processes are present but idle. The first quit attempt didn't close Cubase (Ctrl+Q evidently went to the Copilot web view; no dialog was open), and the second went through with Don't Save. Installed 335a569 (Copilot.vst3 5,813,248 bytes, 22:17:10 UTC) plus Copilot.html, restarted (eLicenser OK, PACE popup closed), Create Empty, Copilot on Stereo Out. Rules as before; no licensing windows appeared. Sends were verified with the same read-only MCU reader as run 25 (page 4 bus, page 2 On/Off; NAME/VALUE pressed an even number of times; V-Pots untouched), after each answer.

## Build
The same six channels as run 25: "6 ערוצים: 1. Serum_x64 01 2. Zebra2(x64) 01 3. HALion Sonic SE 01 4. FX 1-RoomWorks 5. FX 2-StereoDelay 6. FX 3-Timeless 3". The editors were closed before the sends.

## Sends

| # | Request | Answer (verbatim) | Source sends after (MCU) | Verdict |
|---|---|---|---|---|
| a | תשלח מהסרום לרוורב | "Send 1 של Serum_x64 01 נשלח אל FX 1-RoomWorks ופועל." (note: "נקרא בחזרה מ-Cubase (FX 1-1)") | Serum: **1 FX1-Ro On** | OK, full names |
| b | תשלח מהזברה לדיליי | "Send 1 של Zebra2(x64) 01 נשלח אל FX 2-StereoDelay ופועל." | Zebra: **1 FX2-St On** | **OK: no question (fixed)** |
| c | תשלח מהליון לטיימלס | "Send 1 של HALion Sonic SE 01 נשלח אל FX 3-Timeless 3 ופועל." | HALion: **1 "FX 3-3" On** (the LCD's 6-character name for FX 3-Timeless 3) | **OK (fixed)**, exactly as expected |
| d | **תשלח מהסרום לטיימלס** | **"למחוק את Seru01? אפשר לבטל עם "בטל"."** with [מחיקה] [ביטול] | Serum unchanged (1 FX1-Ro On, 2 No Bus) | **FAIL: taken as a DELETE request.** I clicked ביטול → "לא מחקתי כלום."; all 6 tracks still there (MCU LCD "Seru01 Zebr01 HALi01 FX1-Ro FX2-St FX 3-3"). |
| e | תשלח מהזברה לרוורב | "Send 2 של Zebra2(x64) 01 נשלח אל FX 1-RoomWorks ופועל." | Zebra: 1 FX2-St On, **2 FX1-Ro On** | OK (second slot) |

### Bug: "מהסרום" read as "remove"
In run 25 "תשלח מהסרום לרוורב" and "תשלח מהסרום לדיליי" worked, and here (a) "תשלח מהסרום לרוורב" worked too. But "**תשלח מהסרום לטיימלס**" produced a delete confirmation for Seru01. Most likely the destination didn't resolve on the send path, and the text then fell through to the delete intent, which matches **"הסר"** (remove) inside "מ**הסר**ום". Copilot only asked; nothing was deleted. This should be fixed before it can ever reach a delete without asking:
- (1) Once "תשלח"/"שלח" is present, never fall through to delete. Answer with "לא הבנתי לאן לשלוח" instead.
- (2) Match "הסר" only as a whole word or a known verb form (הסר/תסיר/להסיר), not inside a channel name.
- (3) Find out why "לטיימלס" resolved in (c) but not in (d). Maybe the second send slot on Serum, or the order of checks.

## Undo
d never happened, so only four sends were on the stack. **I sent "בטל" ×4, not ×5**; a fifth would have reached the track creations (FX 3-Timeless 3).

| Undo | Answer (verbatim) | MCU afterwards |
|---|---|---|
| 1 | "ביטלתי: Send מ-Zebra2(x64) 01 אל FX 1-RoomWorks." | Zebra: 1 FX2-St On, **2 No Bus Off** (e) |
| 2 | "ביטלתי: Send מ-HALion Sonic SE 01 אל FX 3-Timeless 3." | HALion: **all No Bus Off** (c) |
| 3 | "ביטלתי: Send מ-Zebra2(x64) 01 אל FX 2-StereoDelay." | Zebra: **all No Bus Off** (b) |
| 4 | "ביטלתי: Send מ-Serum_x64 01 אל FX 1-RoomWorks." | Serum: **all No Bus Off** (a) |

All correct, in order e, c, b, a, with full names. No send was left on.

## End state
Plug-in editors closed (windows: Copilot, MixConsole, Project). Cubase is on the unsaved Untitled1 with Serum_x64 01, Zebra2(x64) 01, HALion Sonic SE 01, FX 1-RoomWorks, FX 2-StereoDelay and FX 3-Timeless 3, all sends No Bus / Off. Stereo Out has Copilot only. The Copilot window is open on the chat tab.

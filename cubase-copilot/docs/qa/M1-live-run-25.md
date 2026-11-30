# M1 live run 25: build 065f98f (8790e33), sends between synths and FX channels

Date: 2026-11-30/12-01, about 23:45–00:05 local time (log clock 21:42–22:03 UTC). Codex processes are present but idle. Quit with Don't Save, installed 065f98f (Copilot.vst3 5,812,736 bytes, 21:42:14 UTC) plus Copilot.html, restarted (eLicenser OK, PACE popup closed), Create Empty, Copilot on Stereo Out (opened the closed INSERTS rack, then Enter in the selector). Rules as before; no licensing windows appeared.
**Send checks:** a read-only MCU reader (`sends.ps1`): bank fully left, SELECT strip n, LAST (sends) → page 4 (bus names) and page 2 (On/Off). NAME/VALUE was pressed an even number of times, V-Pots were never touched, and it ended in PAN. It ran only after each answer. **I didn't check the Inspector Sends**, because that would need clicks in the Project window's Inspector. MCU is the only verification.

## 1. Project built through the chat

| Request | First answer line | Track |
|---|---|---|
| תפתח סינת סרום | (editor at 2.5 s) | **Serum_x64 01** (VST2, Cubase's first search hit, as in runs 20/21) |
| תפתח סינת זברה | (editor at 2.3 s) | Zebra2(x64) 01 |
| תפתח סינת | (editor at 3.7 s) | HALion Sonic SE 01 |
| תפתח ריוורב | — | FX 1-RoomWorks |
| תפתח דיליי | — | FX 2-StereoDelay |
| תפתח ערוץ אפקט עם טיימלס | "נוצר ערוץ FX 3-Timeless 3 (6 ערוצים)." / "פתחתי Timeless 3 בערוץ האפקט FX 3-Timeless 3." | FX 3-Timeless 3 (the command ended with Copilot in front: noRoom) |

"אילו ערוצים יש?" → **"6 ערוצים: 1. Serum_x64 01 2. Zebra2(x64) 01 3. HALion Sonic SE 01 4. FX 1-RoomWorks 5. FX 2-StereoDelay 6. FX 3-Timeless 3"**.
The baseline read of strip 1: all 8 sends "No Bus", all Off.

## 2. Sends

| # | Request | Answer (verbatim) | Source sends after (MCU: bus page 4 / on page 2) | Verdict |
|---|---|---|---|---|
| a | תשלח מהסרום לרוורב | "Send 1 של Seru01 נשלח אל FX 1-1 ופועל." | Serum_x64 01: **1 FX1-Ro On**, 2–8 No Bus Off | OK |
| b | תשלח מהזברה לדיליי | **"לאיזה ערוץ לשלוח?"** [FX 2-StereoDelay] [FX 3-Timeless 3] → I clicked FX 2-StereoDelay → "Send 1 של Zebr01 נשלח אל FX 2-2 ופועל." | Zebra2(x64) 01: **1 FX2-St On** | OK after an extra question (Timeless 3 also counts as a delay) |
| c | תשלח מהסרום לדיליי | the same question → FX 2-StereoDelay → "Send 2 של Seru01 נשלח אל FX 2-2 ופועל." | Serum: 1 FX1-Ro On, **2 FX2-St On** | OK (second slot) after the same extra question |
| d | **תשלח מהליון לטיימלס** | **"לא הבנתי מאיזה ערוץ לשלוח. אפשר לכתוב את השם כמו ב-Cubase או את המספר, למשל: תשלח מערוץ 3 ל-FX1-1"** plus the channel list | HALion Sonic SE 01: all No Bus / Off (nothing done) | **FAIL**: "מהליון" isn't matched to "HALion Sonic SE 01" (the destination "טיימלס" was never reached) |
| e | תשלח מהסינת לרוורב | "מאיזה ערוץ לשלוח?" [Serum_x64 01] [Zebra2(x64) 01] [HALion Sonic SE 01] → I clicked HALion Sonic SE 01 → "Send 1 של HALi01 נשלח אל FX 1-1 ופועל." | HALion: **1 FX1-Ro On** | OK (asked as expected) |
| f | תשלח מערוץ 2 לערוץ 4 | "Send 2 של Zebr01 נשלח אל FX 1-1 ופועל." | Zebra: 1 FX2-St On, **2 FX1-Ro On** | OK |

## 3. Undo ×3 (d never happened, so the expected order is f, e, c)

| Undo | Answer | MCU afterwards |
|---|---|---|
| 1 | "ביטלתי: Send מ-Zebr01." | Zebra: 1 FX2-St On, **2 No Bus Off** (f removed) |
| 2 | "ביטלתי: Send מ-HALi01." | HALion: **all No Bus Off** (e removed) |
| 3 | "ביטלתי: Send מ-Seru01." | Serum: 1 FX1-Ro On, **2 No Bus Off** (c removed) |

All correct and in order. No send was left on after its undo, and no wrong source or destination appeared.

## Findings
1. **"מהליון" isn't recognised** as HALion Sonic SE 01 (d). Synth matching knew "הליון" in run 20, but the send source matcher doesn't (maybe because of the "מ" prefix plus a name longer than the Hebrew word).
2. **The extra question for "לדיליי"** (b, c): Timeless 3 is counted as a delay next to StereoDelay. The question is reasonable, but the request expected StereoDelay directly. Maybe prefer the FX channel whose effect is Cubase's own default for the category (StereoDelay), or the one whose name contains "Delay".
3. **Send answers and undos use the short LCD names** ("Seru01", "Zebr01", "HALi01", "FX 1-1", "FX 2-2") while everything else now uses full names. "FX 1-1" in particular is unclear; "FX 1-RoomWorks" would read better.
4. The Serum synth is the VST2 "Serum_x64" (known from runs 20/21).

## End state
Plug-in editors closed (windows: Copilot, MixConsole, Project). Cubase is on the unsaved Untitled1 with Serum_x64 01 (send 1 → FX 1-RoomWorks On), Zebra2(x64) 01 (send 1 → FX 2-StereoDelay On), HALion Sonic SE 01 (no sends), FX 1-RoomWorks, FX 2-StereoDelay and FX 3-Timeless 3. Stereo Out has Copilot only. The Copilot window is open on the chat tab.

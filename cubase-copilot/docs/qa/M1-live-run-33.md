# M1 live run 33: build 64c652a (code 9e96a54, plugin 0.8.0), metronome and tempo

Date: 2026-12-01, about 13:28–13:50 local time (UTC 11:28–11:50). Daniel idle (75 s at the start); Codex idle. Quit with Don't Save (the run-32 project), installed 64c652a (Copilot.vst3 5,881,344 bytes), restarted, Create Empty, Copilot on Stereo Out. Nothing saved. State is read with PrintWindow of the project window (button-background boxes at client (W−256, H−13) for Click and (W/2+432, H−17) for Tempo Track, threshold 140 on my scale). Times come from Copilot's log ("sent" is my harness).

Start state: Click ON, tempo 120, Tempo Track ON, both windows maximized, **MixConsole in front of the project window**. From step 2 onwards the project window was in front (Copilot raises it).

## Metronome (maximized)

| # | Request | Answer (verbatim) | Cubase | Time | Verdict |
|---|---|---|---|---|---|
| 1 | המטרונום דולק? | "המטרונום דולק." (נקרא מכפתור ה-Click ב-Cubase) | ON, unchanged | <1 s | OK |
| 2 | תכבה את המטרונום | "המטרונום כבוי." (אומת בכפתור ה-Click ב-Cubase) | **OFF** | <1 s | OK (MixConsole was in front before) |
| 3 | תכבה את המטרונום | "המטרונום כבר כבוי." | OFF, no change | <1 s | OK |
| 4 | בטל | "ביטלתי: כיבוי המטרונום." | **ON** | <1 s | OK |
| 5 | (pointer parked on the Click button; input focused by a click first, then the pointer moved; text typed by keyboard) תכבה את המטרונום | "המטרונום כבוי." | OFF | <1 s | **OK**: the hover didn't fool the read |
| 6 | בלי מטרונום | "המטרונום כבר כבוי." | OFF | <1 s | OK |
| 6 | תדליק קליק | "המטרונום דולק." | ON | <1 s | OK |

Log example (step 12): `Click button at 3184,1376: brightness 151` ×3, then `brightness 78` and `metronome key C: true → false`. On Copilot's scale ON = 151 and OFF = 78; mine reads 203 / 89.

## Tempo (maximized)

| # | Request | Answer | Cubase | Time | Verdict |
|---|---|---|---|---|---|
| 7 | מה הטמפו? | "הטמפו עכשיו 120 BPM." (נקרא משדה הטמפו ב-Cubase) | 120, Edit closed afterwards | ~1 s | OK |
| 8 | תגביר את ה-bpm של הטראק ל123 | "הטמפו: 120 → 123 BPM." (אומת בשדה הטמפו של Cubase · ה-Tempo Track פעיל, אז השינוי נכתב בו) | **123.000** | ~1 s | OK |
| 8 | (Ctrl-click Tempo Track) | — | "Tempo Track Editor - Untitled1": Tempo Track active, Ramp, value **123.000** (the one event at bar 1) | — | OK; closed |
| 9 | תוריד את הטמפו ב-3 | "הטמפו: 123 → 120 BPM." | 120.000 | ~1 s (log `tempo field: 123.000 (set 120)` / `120.000 (cancel)`) | OK |
| 9 | תעלה את הטמפו ב-2.5 | "הטמפו: 120 → 122.5 BPM." | **122.500** | ~1 s | OK |
| 10 | בטל | "ביטלתי: טמפו 122.5." | 120.000 | ~1 s | OK |
| 11 | תשנה את הטמפו ל-500 | "ב-Cubase הטמפו הוא בין 30 ל-300 BPM, ו-500 מחוץ לטווח." | 120, unchanged | <1 s | OK |
| 12 | תכבה את המטרונום ותשנה את הטמפו ל-128 | "המטרונום כבוי." + "הטמפו: 120 → 128 BPM." | OFF, 128 | ~1.5 s for both | OK |
| 12 | תדליק את המטרונום / תשנה את הטמפו ל-120 | "המטרונום דולק." / "הטמפו: 128 → 120 BPM." | ON / 120 | <1 s each | OK |

I didn't see any Edit left open, any window left behind, or any stray change after a tempo step.

## 13. Project window not maximized

**a. 1920×1060 at (300,150)** (client 1902×1051). The transport bar sits at screen x ≈ 1700–2200, y ≈ 1175, **under the Copilot window** (1435–2003 × 170–1207).

| Request | Answer | Cubase | Log | Verdict |
|---|---|---|---|---|
| תכבה את המטרונום | **"המטרונום כבר כבוי."** | **ON** (unchanged) | `Click button at 1646,1038: brightness 124` | **FAIL**: misread. My PrintWindow at the same point: 189 (ON). |
| תגביר את ה-bpm של הטראק ל123 | "לא הצלחתי לפתוח את שדה הטמפו בחלון הפרויקט. צריך שה-Transport Bar יוצג בתחתית חלון הפרויקט." | 120 | `Tempo Track button at 1383,1034: brightness 243`, `tempo field did not open (try 1)`, `(try 2)` | Honest failure. The field is covered by Copilot's own window, so a real double-click can't reach it. |

**b. 1400×1000 at (0,100)** (client 1382×991; not covered by Copilot). **At this width Cubase hides the time display and the whole tempo section.** The bar shows only: settings, record mode, AQ, locators, lock, cycle/stop/play/record, then Click (x≈1126), Precount, click settings (≈1190), meter, gear.

| Request | Answer | Cubase | Log | Verdict |
|---|---|---|---|---|
| תכבה את המטרונום | **"המטרונום כבר כבוי."** | **ON** | `Click button at 1126,978: brightness 124` | **FAIL**: same misread |
| תגביר את ה-bpm של הטראק ל123 | "לא הצלחתי לפתוח את שדה הטמפו…" | 120, but **"Metronome Setup" opened twice** (watcher: fg Metronome Setup at 11:45:45.8 and 11:45:47.3) | `Tempo Track button at 1123,974: brightness 243` (that point is really the **Click** button), `tempo field did not open (try 1/2)` | **FAIL, side effect**: the double-click at W/2+503 landed on the click-settings button. I closed the dialog without changes. |

**Findings for the anchors:**
1. **The ON/OFF threshold is too high for non-maximized windows.** Copilot reads ON as 151 when maximized but 124 at both narrow sizes; OFF is 78. A threshold around 100–110, or comparing with the Precount button next to it, would work.
2. **The tempo section disappears when the window is narrow** (seen at 1382 px; present at 1902). Before double-clicking, check that the field is there, for example by testing the WM_GETTEXT number after opening, or by looking for the "4/4" box. Never click blindly at W/2+503: it hit the click-settings button.
3. **The Copilot window can cover the transport bar.** Reading by PrintWindow avoids that for the Click state, but the tempo double-click needs the field visible. Options: move or minimize Copilot briefly, use F2 (the floating "Transport Panel", 1543×65, tempo at panel client (1120,32)), or say so plainly.
4. The "C" key path itself works whenever the project window has focus.

## Harness note
In my first hover attempt (step 5) the text went to the Cubase window instead of the chat input, because the WebView had no focus. The space in it started **Play**, and the transport ran from about 11:35:45 to 11:38:30 UTC. Steps 6–8 therefore ran while Cubase was playing, and still worked. I stopped it with MCU Stop ×2 (position back to 0). Nothing else changed: the tracks, the tempo and the Click were all as expected. Step 5 was then repeated properly (click the input first, then move the pointer).

## End state
Project window maximized. Metronome ON, tempo 120.000, Tempo Track ON; the Tempo Track Editor and Metronome Setup are closed; the transport is stopped at 0. Copilot is open on the chat. The project is empty and unsaved.

# M1 live run 34: build 131204b (code 9419ff1 + ec4c883)

Date: 2026-12-01, about 14:05–14:50 local time (UTC 12:05–12:50). Daniel idle (about 18 minutes at the start); Codex idle. Quit with Don't Save, installed 131204b (Copilot.vst3 5,890,560 bytes), restarted, Create Empty, Copilot on Stereo Out. Nothing saved. Times come from Copilot's log ("sent" is my harness); "<1 s" means the log shows the action within a second of sending.

## A. Run-32 items

| # | Request | Answer (verbatim) | Real result | Log | Verdict |
|---|---|---|---|---|---|
| 1 | תפתח ווקאל / תפתח ערוץ ווקאל חדש | "נוצר ערוץ Vocal (1 ערוצים)." / "נוצר ערוץ Vocal 2 (2 ערוצים)." | Vocal, Vocal 2 | — | OK |
| 1 | (track 2 renamed to "Vocal" by hand, then 10 s wait) תבחר את ערוץ 2 | **"Vocal: select = On"** | track 2 selected | — | **OK (fixed)**: the new name is used |
| 2 | תוסיך אפקט דילאי לערוץ הנבחר (track 2 selected) | "פתחתי StereoDelay ב-Insert 1 של Vocal." | StereoDelay on **track 2** | `target selected "Vocal": 2 match, select LED on 1` | **OK (fixed)** |
| 2 | בטל | "ביטלתי: StereoDelay ב-Vocal." | removed | — | OK |
| 2 | (track 1 selected **with the mouse**) תוסיך אפקט דילאי לערוץ הנבחר | "פתחתי StereoDelay ב-Insert 1 של Vocal." | StereoDelay on **track 1** | `target selected "Vocal": 2 match, select LED on 0` | **OK (fixed)** |
| 2 | בטל | "ביטלתי: StereoDelay ב-Vocal." | removed | — | OK |
| 3 | תשים דיליי על ערוץ 1 → תטען עליו את הפריסט "Ping Pong" | **"טענתי ב-StereoDelay את הפריסט Ping Pong."** (מתוך הפריסטים של Cubase) | header "Ping Pong"; Results open 12:16:17.0 → closed 12:16:21.4 | `preset loaded (the field shows another name)`, `preset "Ping Pong" → Vocal: Ins. 1 - StereoDelay: {"ok":true}` | **OK (fixed)**, ~4.5 s |
| 3 | תפתח רטרולוג ותטען עליו את הפריסט "Tiger Blood" | "נוצר ערוץ Retrologue 01 (3 ערוצים).", "פתחתי Retrologue…", **"טענתי ב-Retrologue את הפריסט Tiger Blood."** | header and Retrologue display "Tiger Blood" | `preset "Tiger Blood" → 01 - Retrologue: {"ok":true}` | **OK (fixed)**, ~9 s including Add Track |
| 4 | תשים ולהאלה דיליי **על הרטרולוג** | "לא מצאתי ערוץ שהשם שלו מתאים ל"דיליי". על איזה ערוץ לשים?" [Vocal · ערוץ 1][Retrologue 01][Vocal · ערוץ 3] | nothing | — | **new minor issue**: "על הרטרולוג" (ה + Hebrew transliteration) isn't matched, and "דיליי" is taken as the channel. The buttons now show "Vocal · ערוץ N". |
| 4 | תשים ולהאלה דיליי על ערוץ 2 | "פתחתי ValhallaDelay ב-Insert 1 של Retrologue 01." | Valhalla on Retrologue 01 (track 2: Cubase put it between the Vocals) | — | OK |
| 4 | תגביר את הפידבק של הולהאלה ל-80 | **"ValhallaDelay ב-Retrologue 01: Feedback 70.0 % → 79.4 %"** | Feedback 79.4 % on Retrologue's Valhalla | `params ValhallaDelay Feedbac {"abs":80} → {"ok":true,"before":"70.0 %","after":"79.4 %"}` at 12:21:29.8 | **OK (fixed)**, ~26 s (the full parameter-page read takes most of it) |
| 5 | תשתיק → typed **ערוץ 2** | "על איזה ערוץ להשתיק? …" → "Retrologue 01: mute = On" | Retrologue 01 (track 2) **M lit** | — | **OK (fixed)** |
| 5 | בטל | "ביטלתי: mute." | M off | — | OK |
| 5 | תשתיק → typed **Retrologue 01** | "Retrologue 01: mute = On" | M lit | — | **OK (fixed)**; then בטל, OK |
| 6 | תפתח ערוץ אפקט ריוורב → תעיף את ערוץ הריוורב | "נוצר ערוץ FX 1-RoomWorks (4 ערוצים)." … / **"למחוק את FX 1-RoomWorks? אפשר לבטל עם "בטל"."** [מחיקה][ביטול] | — | — | **OK (fixed)**: "ריוורב" now finds the FX channel |
| 6 | (clicked מחיקה) | **"שלחתי מחיקה, אבל לא ראיתי שינוי ברשימת הערוצים."** | channel **deleted** (MCU names: Vocal Retr01 Vocal) | — | **FAIL (still)**: false negative |
| 7 | תפתח סינת הליון → תפתח ערוץ אפקט ריוורב → **תשלח את הליון לרוורב** | "Send 1 של HALion Sonic SE 01 נשלח אל FX 1-RoomWorks ופועל." | HALion sends: slot 1 **FX1-Ro, On** | — | **OK (fixed)**: "הליון" is now the source |

## B. Run-33 items: metronome threshold and the Transport Panel

| # | Window | Request | Answer | Cubase | Log / watcher | Verdict |
|---|---|---|---|---|---|---|
| 8 | 1920×1060 at (300,150), bar under Copilot | תכבה את המטרונום | "המטרונום כבוי." | **OFF** | — | **OK (fixed)** |
| 8 | same | תדליק את המטרונום | "המטרונום דולק." | ON | — | OK |
| 8 | same | תשנה את הטמפו ל-123 | "הטמפו: 120 → 123 BPM." | **123.000** | `the tempo field in Cubase Pro Project - Untitled1 is covered by another window`, `Transport Panel opened ("clear")`, `tempo field (Transport Panel): 120.000 (set 123)`; then a second open for the check. Watcher: panel in front 12:33:13.8 and 14.9, gone at 15.2 | **OK**, ~2 s, panel closed afterwards |
| 8 | same | תשנה את הטמפו ל-120 | "הטמפו: 123 → 120 BPM." | 120.000 | same pattern | OK |
| 9 | 1400×1000 at (0,100), no tempo section in the bar | תכבה / תדליק את המטרונום | "המטרונום כבוי." / "המטרונום דולק." | OFF / ON | `Click button at 1126,978: brightness 124` → `71`, `metronome key C: true → false` | **OK (fixed)** |
| 9 | same | תשנה את הטמפו ל-123 / ל-120 | "הטמפו: 120 → 123 BPM." / "123 → 120" (אומת בשדה הטמפו של Cubase) | panel opened and closed; 123 then 120 | `Transport Panel opened ("clear")`, `tempo field (Transport Panel): …` | **OK (fixed)**: **no Metronome Setup** |
| 10 | 1400×1000, panel opened by hand (F2) | תשנה את הטמפו ל-123, then ל-120 | "הטמפו: 120 → 123 BPM." / "123 → 120" | panel shows 123.000 then 120.000 and **stays open** | `Transport Panel already open ("clear")`, `tempo field (Transport Panel): 120.000 (set 123)` | **OK**, <1 s. I closed the panel afterwards. |
| 11 | maximized | metronome off/on, tempo 121 then 120 | "המטרונום כבוי." / "דולק." / "הטמפו: 120 → 121 BPM." (ה-Tempo Track פעיל…) / "121 → 120" | as answered | `Click button at 3184,1376: brightness 78 … 151`, `tempo field (Transport Bar): 120.000 (set 121)` | OK, no regression |

Small note: with the window narrowed, the panel is opened twice per tempo request (once to set, once to check). Each open is about 0.3 s and the panel always closed, so it's only a visible flicker.

## Summary
- **Fixed in this build:**
  - selected-channel targeting with duplicate names (both by command and by mouse);
  - the new name after a hand rename;
  - preset success reports (effect and instrument);
  - Valhalla on the channel where it was placed;
  - typed answers to channel questions ("ערוץ 2" or a name);
  - FX channel found by "ריוורב";
  - a send with "הליון" as the source;
  - the metronome read in narrow windows;
  - tempo via the Transport Panel when the bar is covered or narrow (no Metronome Setup any more).
- **Still open:**
  1. After a confirmed delete, the answer is "שלחתי מחיקה, אבל לא ראיתי שינוי ברשימת הערוצים." although the channel is gone.
  2. Minor: "תשים ולהאלה דיליי על הרטרולוג" isn't matched ("דיליי" is read as the channel name).

## End state
Quit with Don't Save, restarted on a fresh empty unsaved project, Copilot on Stereo Out on the chat. Project window maximized, Click ON, tempo 120.000, Tempo Track ON, Transport Panel closed, editors closed.

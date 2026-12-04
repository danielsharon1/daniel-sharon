# M1 live run 42: build 20886c3 (after 237ddc1): Cubase menu, Mackie master buttons, key commands

Date: 2026-12-04, about 09:05–10:05 local time. Daniel idle (5 minutes at the start; I'd paused an earlier attempt when he was active); Codex idle. Nothing saved. Results checked in Cubase itself: dialogs in the window list, the Edit menu's Undo/Redo labels, the MixConsole, the transport bar and the Markers window, all by PrintWindow.

## 0. Setup problems before the run (environment)

1. After the PC restart, Cubase sat on the Steinberg Hub with no project. Ctrl+Q didn't quit from the Hub; WM_CLOSE to the "SmtgMain Cubase11" frame window did (nothing was open).
2. **loopMIDI was running but had created no ports.** Both "Copilot MCU To/From Cubase" were in its registry list but missing from Windows. Copilot answered **every** request with "אין חיבור ל-Cubase. צריך ש-loopMIDI פועל…", **menu items included**, although they don't need MIDI (WM_COMMAND).
   - Fix: kill and restart loopMIDI (the ports appeared), then restart Cubase.
   - Suggestions: run menu/key-command requests without the MCU connection, and say plainly "loopMIDI has no ports; restart loopMIDI".
3. On the earlier attempt a "Cubase Pro" 719×466 window appeared over Create Empty once; my harness closed it with Escape.

## A. Menu (WM_COMMAND)

| # | Request | Answer (verbatim) | Cubase | Log | Verdict |
|---|---|---|---|---|---|
| 1 | תפתח את הגדרות הפרויקט | "פתחתי את Project Setup ← Project. ההגדרות בחלון הזה נבחרות בו." | "Project Setup" opened | `menu Project > Project Setup... (id 401) → {"ok":true,"result":"sent"}` | OK |
| 1 | תפתח את ההעדפות | "פתחתי את Preferences ← Edit…" | Preferences | `menu Edit > Preferences... (id 297)` | OK |
| 1 | תפתח את הסטודיו סטאפ | "פתחתי את Studio Setup ← Studio…" | Studio Setup | `(id 1209)` | OK |
| 1 | תייצא את השיר | "פתחתי את Audio Mixdown ← Export ← File…" | Export Audio Mixdown | `File > Export > Audio Mixdown...` | OK |
| 1 | תפתח את הגדרות המטרונום | "פתחתי את Metronome Setup ← Transport…" | Metronome Setup | — | OK |
| 2 | שלא ישאל אותי כשמוחקים טרק | "פתחתי את Preferences ← Edit. ההגדרה נמצאת ב: Preferences ← Editing ← Display Warning before Deleting Non-Empty Tracks. את הערך בוחרים שם (את החלונות האלה Copilot עוד לא יודע למלא לבד)." | Preferences opened **on the last-used page (Transport)**, not on Editing | — | OK (it would be nicer to open the Editing page) |
| 3 | תעשה זום אאוט | "בוצע: Edit ← Zoom ← Zoom Out." | zoomed out | — | OK |
| 3 | תפתח את המדיה ביי | "בוצע: Media ← MediaBay." | MediaBay opened (closed with WM_CLOSE) | — | OK |
| 3 | תחזור להתחלה | "בוצע: Transport ← Transport Commands ← Go to Project Start." | cursor at 0 | `id 1083` | OK |
| 3 | תפתח את עורך הטמפו | "בוצע: Project ← Tempo Track." | Tempo Track Editor opened | `id 365` | OK |
| 5 | תפעיל פרי רול | "בוצע: Transport ← Pre-roll & Post-roll ← Use Pre-roll." (+ "היא מחליפה מצב, ו-Cubase לא מחזיר אם עכשיו דלוק או כבוי") | Transport ▸ Pre-roll & Post-roll ▸ **Use Pre-roll ✓** (checked in the visible menu) | `id 1131` | OK |
| 5 | בטל | "ביטלתי: Use Pre-roll." | Use Pre-roll **unchecked**; the Edit undo list untouched | `id 1131` again | OK |
| 6 | פרויקט חדש | "להריץ ב-Cubase את File ← New Project? זו פעולה שמוחקת, סוגרת או מחליפה משהו." [להריץ][ביטול] → ביטול → "לא הרצתי כלום." | no new project | — | OK |
| 7 | תפתח Beat Calculator | "פתחתי את Project ← Beat Calculator…" | "Beat Calculator" opened (closed with WM_CLOSE) | `id 368` | OK |

### A4. Edits with undo: **one serious FAIL**

Setup: Audio 01 (Copilot), plus an imported 4-note MIDI file (File ▸ Import ▸ MIDI File → "create new project?" No → Win32 #32770 open dialog). The import made HALion Sonic SE + an **unnamed MIDI track** + "SysEx Data".
- The unnamed MIDI track was **invisible to Copilot**: "3 ערוצים: Audio 01, HSSEMa, SysExD". Its LCD name is blank.
- I named it "Keys" by hand, after which it was "3. Keys".

| Request | Answer | Cubase (Edit menu top item after) | Verdict |
|---|---|---|---|
| תפתח תיקייה | "בוצע: Project ← Add Track ← Folder." | **only the Add Track dialog opened** (Folder); nothing was added. Still open after 15 s, so my harness pressed Cancel. | **FAIL**: "בוצע" but the item only opens a dialog |
| בטל | "ביטלתי: Folder." | Edit ▸ Undo ran on whatever was on top: **"Set Track Name" undone** (my rename) | **FAIL: undid an unrelated user action** |
| תוסיף ערוץ מרקרים | "בוצע: Project ← Add Track ← Marker." | again only the Add Track dialog (Cancel) | **FAIL** |
| בטל | "ביטלתי: Marker." | **"Import MIDI" undone**: the Keys and SysEx tracks disappeared (Undo now "Add Track", Redo "Import MIDI") | **FAIL: user data removed** |
| (restore) | — | Edit ▸ Redo ×2 via WM_COMMAND (id 183) brought both back. Ctrl+Shift+Z by SendInput didn't redo; it changed the track heights instead. | — |
| תעשה קוונטייז לערוץ 3 | "בוצע: Edit ← Quantize ב-Keys." | **"Undo Quantize"** | OK (log: `Edit > Select > All on Selected Tracks (id 229)`, then `Edit > Quantize (id 241)`) |
| בטל | "ביטלתי: Quantize." | Redo Quantize / Undo Set Track Name | OK |
| תשכפל את ערוץ 1 | "בוצע: Project ← Duplicate Tracks ב-Audio 01." | "Audio 01 (D)" added; "Undo Duplicate Tracks" | OK |
| בטל | "ביטלתי: Duplicate Tracks." | gone; Redo Duplicate Tracks | OK |

**Must fix:**
- An "edit" undo must check that Cubase's top Undo label is the action Copilot did. Read the visible Edit menu, or count History entries, before sending Edit ▸ Undo. Otherwise it undoes the user's own work, as it did here: a rename, then a whole import.
- Project ▸ Add Track ▸ Folder/Marker (and probably other Add Track items) only **open the dialog**. Either press its Add Track button (Win32 Button, as the existing fillAddTrack does) or say "פתחתי את חלון Add Track" and record **no** undo step.

## B. Mackie master buttons

| # | Request | Answer | Cubase | Log | Verdict |
|---|---|---|---|---|---|
| 8 | תדליק את הלופ | "ה-Cycle (לופ): דלוק." | Cycle button lit (purple) | `mcu cycle {"ok":true,"led":true}` | OK |
| 8 | תדליק את הלופ (again) | "ה-Cycle (לופ) כבר דלוק." | unchanged | `mcu cycle {…"already":true}` | OK |
| 8 | בטל | "ביטלתי: ה-Cycle (לופ)." | Cycle off | — | OK |
| 9 | תפעיל פאנץ אין / תכבה את הפאנץ אין | "ה-Punch In: דלוק." / "ה-Punch In: כבוי." | Punch In button on/off | `mcu punch led true / false` | OK |
| 10 | תוסיף מרקר → בטל, and again | "הוספתי מרקר במקום הסמן." / "ביטלתי: הוספת מרקר." | Edit: "Undo Insert Marker"; the Markers window showed marker 1 at 1.1.1.0, then empty after בטל | `mcu markerAdd {"ok":true,"led":null}` | OK |
| 11 | תפעיל כתיבת אוטומציה לערוץ 1 | "Write (כתיבת אוטומציה) ב-Audio 01: דלוק." | MixConsole: Audio 01 **W lit and R lit** (Cubase turns R on with W); the other strips off | `mcu write {"led":true}` | OK |
| 11 | בטל | "ביטלתי: Write (כתיבת אוטומציה) ב-Audio 01." | W off, **R still lit** on Audio 01 | — | Partly: the undo leaves R on |
| 11 | תפעיל קריאת אוטומציה לכל הערוצים | **"Read … בכל הערוצים כבר דלוק."** | nothing changed (only Audio 01's leftover R) | `mcu read {"led":true,"already":true}` | **FAIL**: the global Read LED reflects one track's R, so "already on" was wrong |
| 11 | תכבה קריאת אוטומציה לכל הערוצים | "Read … כבוי." | all R off | `mcu read {"led":false}` | OK |
| 12 | (cursor moved to 0:00:04.153 by a ruler click) תשים את הלוקייטור השמאלי כאן | "הלוקייטור השמאלי נקבע במקום הסמן." | L = 0:00:04.153 | `mcu left` | OK |
| 12 | (cursor to 0:00:08.159) תשים את הלוקייטור הימני כאן | "הלוקייטור הימני נקבע במקום הסמן." | R = 0:00:08.159 | `mcu right` | OK |

## C. Key commands (SendInput to the project window)

| # | Request | Answer | Cubase | Log | Verdict |
|---|---|---|---|---|---|
| 13 | תבחר את כלי העיפרון | "כלי העיפרון (Draw)." (קיצור מקלדת של Cubase (8)) | Draw tool active | `keys Tool/Draw Tool: 8 → 8 sent` | OK |
| 13 | תבחר את כלי הבחירה | "כלי הבחירה." (1) | Select tool | `Tool/Select Tool: 1` | OK |
| 14 | תכבה את הסנאפ | "Snap (הצמדה לגריד): שלחתי (J)." + "מחליף מצב, ו-Cubase לא מחזיר…" | **Snap was already OFF in this project; J turned it ON** | `Edit/Snap On/Off: J` | **FAIL** (blind toggle). The state can be read from pixels: Snap button background white = on, grey = off (PrintWindow of the toolbar). |
| 14 | בטל | "ביטלתי: Snap (הצמדה לגריד)." | J again → OFF | — | (back to the original) |
| 15 | תסתיר את האינספקטור / תציג את האינספקטור | "האזור השמאלי (Inspector)." (Ctrl+Alt+L) | **nothing changed**; the Inspector stayed visible | `keys Window Zones/Show/Hide Left Zone: Ctrl+Alt+L → sent` | **FAIL**: this PC's Key Commands.xml has **no key** for Show/Hide Left Zone. Copilot used a default that isn't assigned here. Use the menu item instead (Window ▸ … or the Workspaces/Zones toggle). |
| 16 | תשים מרקר 2 | "מרקר 2 במקום הסמן." (Ctrl+2) | **no marker created** (the Markers window is empty; no Undo entry) | `Transport/Set Marker 2: Ctrl+2 → sent` | **FAIL** (Ctrl+2 is listed in the file, but nothing happened; it may need the project window to really have keyboard focus, or a marker track) |
| 16 | (cursor to 0:00:12.166) תעבור למרקר 2 | "עברתי למרקר 2." (Shift+2) | cursor stayed at 12.166 | `To Marker 2: Shift+2` | FAIL (follows from the above), and "עברתי" claimed success |

Note: between B12 and C16 the cursor went from 8.159 back to 0:00:00.000 without a request for it. Possibly one of the key sends (Ctrl+Alt+L?) did this; I didn't isolate it.

## D. Regression

| Request | Answer | Verdict |
|---|---|---|
| תשתיק את ערוץ 1 / בטל | "Audio 01: mute = On" / "ביטלתי: mute." | OK |
| תנמיך את ערוץ 1 ב-3 / בטל | "Audio 01: 0.0 → ≈-3.0 dB" / "ביטלתי: שינוי ווליום." | OK |
| תכבה / תדליק את המטרונום | "המטרונום כבוי." / "המטרונום דלוק." | OK |
| תשנה את הטמפו ל-125 / ל-120 | "הטמפו: 120 → 125 BPM." / "125 → 120" | OK |

## Summary
- **OK:** 12 menu actions (dialogs, settings path, view, toggles with their undo, a danger question, an English name); quantize and duplicate with a correct undo; cycle, punch, marker, write, and the locators over Mackie; Draw/Select tools; regression.
- **Must fix (data loss):** "בטל" after a menu item that didn't change anything (Add Track ▸ Folder/Marker, which only open a dialog) ran Edit ▸ Undo and **undid the user's own previous actions**: a rename, then a MIDI import. Verify Cubase's Undo label before using Edit ▸ Undo.
- **Other fails:**
  - Snap is a blind toggle (it was already off).
  - Show/Hide Inspector key isn't assigned on this PC.
  - Set/To Marker 2 had no effect.
  - "Read all already on" was a false positive.
  - Undoing Write leaves R on.
  - An unnamed MIDI track is invisible to Copilot.
  - No connection blocks menu commands too.

## End state
Quit with Don't Save, restarted on an empty unsaved project, Copilot on Stereo Out on the chat. Maximized, Click ON, tempo 120, Tempo Track ON; no dialogs open. loopMIDI was restarted and is running with both Copilot ports.

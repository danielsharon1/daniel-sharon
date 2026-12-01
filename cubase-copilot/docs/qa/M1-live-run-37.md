# M1 live run 37: build 528a155 (code 48ee728), last-channel delete with MCU traffic recorded

Date: 2026-12-01, about 16:30–16:55 local time (UTC 14:30–14:55). Daniel idle (about 14 minutes); Codex idle. Quit with Don't Save, installed 528a155, restarted, Create Empty, Copilot on Stereo Out. Nothing saved. MCU traffic was recorded with a passive sniffer (`m1/tools/sniff.js`: Edge Web MIDI on "Copilot MCU From Cubase", next to Copilot).

## Root cause: a hidden Cubase dialog (corrects runs 35 and 36)

**"תעיף את ערוץ הריוורב" on an FX channel opens a modal Cubase dialog**, "Cubase Pro" (SteinbergWindowClass, 400×154 logical, at screen 1470,593–1970,786):

> Some of the tracks that you want to delete contain data/events. Do you really want to delete the tracks?
> ☐ Please, don't display this warning again. [Yes] [No]

- **It opens behind the Copilot window** (Copilot is at 1435–2003 × 170–1207), so the user can't see it. It only became visible when I brought it to the front.
- Until it's answered, **the channel is not deleted**. The MixConsole still shows "FX 1-RoomWorks", and the MCU keeps reporting it (see the traffic below).
- So Copilot's "שלחתי מחיקה, אבל לא ראיתי שינוי ברשימת הערוצים." is **true**.
- The warning appears because the FX channel has an insert (RoomWorks) and counts as "data". The empty audio track in run 35/36 gives no warning, which is why that case always worked.
- Run 37, first attempt: something answered the dialog with its default button (Yes) before the בטל. Edit menu afterwards: "Undo Add Track" / **"Redo Remove Selected Tracks"**. The בטל (Ctrl+Z) then undid the removal and the channel was back: "ביטלתי: מחיקת ערוץ (לא אומתה)."
- **Correction to runs 35/36:** my "deleted (MCU: no strips)" readings were wrong. My reader runs while the modal dialog is open and gets a blank LCD, so the channel was most likely still there, and Copilot's answer was right. The 2-track audio deletes in runs 35/36 were real (that case has no dialog).

**What Copilot needs:**
- After "Remove Selected Tracks", look for this "Cubase Pro" dialog with that text.
- The user has already confirmed in Copilot's own [מחיקה] card, so press **Yes** (BM_CLICK on the Win32 button, or Enter while it is the foreground window).
- If it can't, say "Cubase asks to confirm, behind the Copilot window".
- Also make sure Cubase dialogs aren't left behind the plug-in window.

## 1. Requests

| Request | Answer (verbatim) | Real result | Verdict |
|---|---|---|---|
| תפתח ערוץ אפקט ריוורב | "נוצר ערוץ FX 1-RoomWorks (1 ערוצים)." … | FX channel with RoomWorks | OK |
| תעיף את ערוץ הריוורב → מחיקה (14:38:50.5) | "שלחתי מחיקה, אבל לא ראיתי שינוי ברשימת הערוצים." | channel still there (MixConsole at 14:39:23) | correct answer; the delete is blocked by the hidden dialog |
| בטל | "ביטלתי: מחיקת ערוץ (לא אומתה)." | FX channel present; Edit menu shows "Redo Remove Selected Tracks" | OK by the new rule |
| תעיף את ערוץ הריוורב → מחיקה (14:42:30.9) | "שלחתי מחיקה, אבל לא ראיתי שינוי…" | **"Cubase Pro" dialog appeared** in the window list at about 14.3 s (it existed earlier, hidden); **channel not deleted** | dialog found (see above) |
| (I pressed Yes in the dialog) | — | channel deleted | — |
| אילו ערוצים יש? | **"אין עדיין ערוצים בפרויקט. אפשר לפתוח אחד, למשל: תפתח ערוץ אודיו."** | 0 channels | **OK (fixed)** |

Log: `14:39:01.996 delete FX1-Ro: 1 → 1 channels (FX1-Ro)` (first attempt; the check reads after 11 s).

## 2. Raw MCU traffic (Cubase → surface)

Columns: ms after the sniffer started (the delete click came about 0.5 s after the start), UTC, message.

**15 s after the delete click (first attempt, channel still there):**
```
  924 14:38:51.405 90 2a 7f            (PAN LED; repeats every ~0.5 s: LED flash)
 1947 14:38:52.428 b0 30 01 / b0 31 6b / b0 32 0a   (assignment display "1k" … )
 1947 14:38:52.428 LCD off=56 (lower col 0)  "Inserts"
 1947 14:38:52.428 LCD off=72 (lower col 16) "FX 1-RoomWorks"
 1947 14:38:52.428 LCD off=101 (lower col 45) "Page:01/05"
 1948              90 2a 00 / 90 2b 7f   (PLUG-INS on: Copilot's redraw)
 1955              LCD off=0  " IFX 1    On        RoomWorks"
 1955              LCD off=45 "          "
 2063              b0 30 56; LCD off=0 "Pan             Left-Right   "; LCD off=45 "Page:01/02"
 2063              90 2b 00 / 90 2a 7f / b0 31 20 / b0 32 20
 2080              LCD off=56 "FX1-Ro "   LCD off=72 "              "   LCD off=101 "          "
 4778–4907         the same block again (redraw 2)
 8106–8220         the same block again (redraw 3)
 then only 90 2a 7f every ~0.5 s up to 11.9 s, nothing after
```
There were no meters, no faders and no other SysEx. Each of Copilot's three redraws gets the full, unchanged channel ("FX1-Ro" at lower offset 56), because the channel still existed. The second attempt (`sniff-delete2`) is identical: blocks at 2.07, 4.87 and 8.18 s, all with "FX1-Ro".

**After the channel was really removed (I pressed Yes), PLUG-INS (0x2B), then PAN (0x2A):**
```
PLUG-INS:  b0 30 01 / b0 31 6b / b0 32 0b
           f0 00 00 66 14 12 38 "Inserts" f7
           f0 00 00 66 14 12 48 "Stereo Out" f7        ← the selected channel is now Stereo Out
           f0 00 00 66 14 12 65 "Page:01/02" f7
           90 2a 00 / 90 2b 7f
           f0 00 00 66 14 12 00 " IFX 1    On         Copilot" f7
PAN:       f0 00 00 66 14 12 00 "Pan             Left-Right  " f7
           f0 00 00 66 14 12 2d "Page:01/02" f7
           90 2b 00 / 90 2a 7f / b0 30 20 / b0 31 20 / b0 32 20
           f0 00 00 66 14 12 38 20 20 20 20 20 20 20 f7   ← lower row cleared: offset 56, 7 spaces
           f0 00 00 66 14 12 48 (10 spaces) f7
           f0 00 00 66 14 12 65 (10 spaces) f7
```
A **PAN press alone** (with PAN already active, no channels) returns only `90 2a 7f` and no LCD. So once the strip is really gone, **Cubase does clear the lower row on a mode change** (PLUG-INS→PAN sends 7 spaces at offset 56). The PLUG-INS header names "Stereo Out" as the selected channel. Copilot's redraw method works; it just ran while the deletion was still waiting on the hidden dialog.

## End state
Quit with Don't Save, restarted on an empty unsaved project, Copilot on Stereo Out on the chat. Maximized, Click ON, tempo 120, Tempo Track ON, no panels or dialogs open.

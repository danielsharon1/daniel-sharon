# M1 live run 11: plugin f4b0164 inside Cubase 11

Date: 2026-11-30, about 13:55–14:05 local time (log clock 11:57–12:04 UTC). No other agent active (no `codex-computer-use` process; the helper at 0 CPU). The previous project only had run-10 test tracks, unchanged. Quit with Don't Save, installed f4b0164 (11:52 UTC), restarted (eLicenser OK, PACE popup closed), Create Empty, Copilot on Stereo Out. Commands were typed into the Copilot chat only; no Cubase dialog was touched. Cubase was checked with PrintWindow captures (track list, Inspector) and the window list. The cursor was never moved by the plugin (the raw "moved" readings are logical vs physical units of the same point).

| # | Command | Cubase | Chat | Verdict |
|---|---|---|---|---|
| 1 | תפתח סינת | HALion Sonic SE 01 (13 s) | "נוצר ערוץ HALi01 · פתחתי HALion Sonic SE בערוץ HALi01" | REAL-OK |
| 2 | תפתח ריוורב | **FX 1-RoomWorks** created, no dialog left (13 s) | "נוצר ערוץ FX1-Ro (2 ערוצים) · פתחתי RoomWorks בערוץ האפקט FX1-Ro" | **REAL-OK (fixed)** |
| 3 | תפתח ערוץ אפקט עם ולהאלה וינטג בשם Big Verb | FX channel **"Big Verb"** with ValhallaVintageVerb (13 s) | "נוצר ערוץ Big Verb (3 ערוצים) · פתחתי ValhallaVintageVerb בערוץ האפקט Big Verb" | **REAL-OK (fixed)** |
| 4 | תשנה את השם של ערוץ 1 לסינת ראשי | Track 1 **renamed "סינת ראשי"** (track list and Inspector); Channel Settings closed again | **"שינוי השם לא הצליח (NOT_CONFIRMED)"** + manual guide | REAL-OK in Cubase, **false negative** in chat |
| 5 | תשתיק את סינת ראשי / תבטל מיוט לסינת ראשי | M lit, then off, on "סינת ראשי" | "HALi01: mute = On" / "= Off" | REAL-OK (the reply uses the old LCD name) |
| 6 | תשנה את השם של ערוץ 2 ל-Verb Bus | FX 1-RoomWorks → **"Verb Bus"** | "השם שונה: FX 1-RoomWorks → Verb Bus · אומת בכותרת חלון Channel Settings" | REAL-OK |
| 7 | אילו ערוצים יש? | — | "3 ערוצים: ??????, Verb Bus, Big Verb" | partial: the Hebrew name shows as "??????", because step 4 wasn't recorded as successful, so the name map has nothing |
| 8 | בטל | Verb Bus → **"FX 1-RoomWorks"** again | "ביטלתי: שינוי שם." | REAL-OK |

At the end, no Add Track or Channel Settings window was open.

## Native log lines (steps 1–6, verbatim)
```
11:58:07.443 native Add Track 473x330 @120 · click 1 sent · selector open
11:58:10.627 native fillAddTrack addInstrument HALion Sonic SE → {"ok":true,"named":false}
11:59:41.496 native Add Track 473x411 @120 · click 1 sent · selector open
11:59:42.756 native fillAddTrack addFx RoomWorks → {"ok":true,"named":false}
11:59:44.673 lcd(plugins)  IFX 1    On         RoomWorks   | Inserts         FX 1-RoomWorks              Page:01/05
12:00:31.592 native Add Track name "Big Verb": set
12:00:31.766 native Add Track 473x411 @120 · click 1 sent · selector open
12:00:33.734 native fillAddTrack addFx ValhallaVintageVerb → {"ok":true,"named":true}
12:00:35.668 lcd(plugins)  IFX 1    On    ValhallaVintage Verb       | Inserts         Big Verb       Page:01/04
12:01:04.676 native rename HALi01 → סינת ראשי: {"ok":false,"error":"NOT_CONFIRMED","old":"HALion Sonic SE 01"}
12:03:38.709 native rename FX1-Ro → Verb Bus: {"ok":true,"old":"FX 1-RoomWorks"}
```

## Remaining issue
**A Hebrew rename is reported NOT_CONFIRMED although it worked** (Latin "Verb Bus" confirmed fine). The title check probably compares the Hebrew text in a different form: Cubase may store/display it differently (normalization, RTL marks, or the title read back as "?"), or the check runs before the title updates. Since the step-5 lookup by "סינת ראשי" worked anyway, the fix is in the confirmation. Read the window title with GetWindowTextW, compare after Unicode normalization and stripping RTL/LTR marks, or confirm through the inline Edit's text before Enter plus the title containing the same number of characters. On success, store the Hebrew name in the name map so "אילו ערוצים יש?" shows it instead of "??????".

## Test-harness note (also a UX note)
Right after a command finishes, Cubase often brings the MixConsole back in front (seen after Add Track, after renames, and periodically after mute commands), so the next typed command can miss the Copilot window. The harness waited about 10–15 s and retried. A user would see the Copilot window drop behind the MixConsole too.

Cubase is left open on the unsaved Untitled1 (סינת ראשי, FX 1-RoomWorks, Big Verb), with Copilot on Stereo Out, its window open on the chat tab.

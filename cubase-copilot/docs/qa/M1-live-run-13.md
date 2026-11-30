# M1 live run 13: plugin b2fe3ba inside Cubase 11 (Hebrew rename via the Mackie display, keep-alive)

Date: 2026-11-30, about 14:40–15:05 local time (log clock 12:42–12:50 UTC). No other agent active (no `codex-computer-use`; the helper at ~0 CPU). The previous project only had run-12 test tracks. Quit with Don't Save, installed b2fe3ba (12:35 UTC), restarted (eLicenser OK, PACE popup closed), Create Empty, Copilot on Stereo Out. Commands were typed into the Copilot chat only. Cubase was checked with PrintWindow captures of the track list.

| # | Command | Cubase | Chat | Verdict |
|---|---|---|---|---|
| 1 | תפתח סינת | HALion Sonic SE 01 | (as in run 12) | REAL-OK |
| 2 | תשנה את השם של ערוץ 1 לסינת ראשי | track renamed **"סינת ראשי"** | **"שינוי השם לא הצליח (NOT_CONFIRMED)"** | **FAIL** (false negative) |
| 3 | אילו ערוצים יש? | — | "1. ??????" | FAIL (follows from 2) |
| 4 | תשתיק את סינת ראשי / תבטל מיוט לסינת ראשי | **not muted** | "לא מצאתי ערוץ שהשם שלו מתאים ל'סינת'. על איזה ערוץ להשתיק/לבטל השתקה?" [??????] | FAIL (follows from 2) |
| 5 | 60 s idle | foreground stayed on the Copilot window for the full 60 s (1 change: my initial focus) | — | REAL-OK (no MixConsole jump while idle) |
| 6 | תשנה את השם של ערוץ 1 ל-Lead | track renamed **"Lead"** | "השם שונה: סינת ראשי → Lead · אומת בכותרת חלון Channel Settings" | REAL-OK |

## Native log (verbatim)
```
12:42:20.674 native Add Track 473x330 @120 · click 1 sent · selector open
12:42:24.018 native fillAddTrack addInstrument HALion Sonic SE → {"ok":true,"named":false}
12:44:45.596 native rename title: "Channel Settings : HALion Sonic SE 01 [stereo]" → null
12:44:45.869 native rename check on the Mackie display: "???? ????- Instr" vs "???? ????"
12:44:45.869 native rename HALi01 → סינת ראשי: {"ok":false,"error":"NOT_CONFIRMED","old":"HALion Sonic SE 01"}
```

## Root cause
The Mackie check **did** see the new name: "???? ????" is "סינת ראשי" (4+space+4). But on an **instrument track** Cubase appends **"- Instr"** to the name in the PLUG-INS header ("???? ????- Instr"; compare "TB-303 01- Instr" in the run-2 probe), and the comparison is exact. **Fix:** strip a trailing "- Instr" (or match it as a prefix: shown.startsWith(expected), after trimming), then store the Hebrew name in the name map. Steps 3 and 4 follow from that.
Also confirmed: for a **Latin** target, Cubase does update the Channel Settings title (from "סינת ראשי" to "Lead"), so the title check works there. Only Hebrew target names leave the title unchanged.

## Focus (harness and UX)
- Idle: Copilot keeps the foreground (60 s, no changes). The new keep-alive (NAME/VALUE ×2) no longer pulls the MixConsole while idle.
- But right after some replies (the channel list, and the "על איזה ערוץ…?" question card), every attempt to click into Copilot's input and type lost the foreground to the MixConsole within 300 ms. That happened for 6 tries over about 30 s, until Copilot was brought to the front once and left alone for about 5 s. After that, typing worked at once. So something Copilot does around its reply (a resync or bank/select over MCU?) makes Cubase raise the MixConsole when the user clicks back into Copilot. A user would see their first click land, but the MixConsole jump to the front.

Cubase is left open on the unsaved Untitled1 (track "Lead"), with Copilot on Stereo Out, its window open on the chat tab.

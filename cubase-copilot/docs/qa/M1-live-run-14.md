# M1 live run 14: plugin ae0382d inside Cubase 11

Date: 2026-11-30, about 15:00–15:15 local time (log clock 13:04–13:13 UTC). No other agent active (no `codex-computer-use`; the helper at 0 CPU). The previous project only had run-13 test tracks. Quit with Don't Save, installed ae0382d (12:57 UTC), restarted (eLicenser OK, PACE popup closed), Create Empty, Copilot on Stereo Out. Commands were typed into the Copilot chat only.

## Most important finding: the "MixConsole steals focus" reports from runs 11–13 were caused by the TEST HARNESS
- With no commands, clicking into Copilot's input 5× over 20 s: Copilot kept the foreground every time.
- Then one PrintWindow capture of the Copilot window (`PrintWindow(hwnd, PW_RENDERFULLCONTENT)` from a per-monitor-aware process, as my harness did after every step), followed by a click into Copilot's input: **the foreground went to the MixConsole**. That was reproducible (baseline click OK → after the PrintWindow → MixConsole). It cleared by itself after about 10 s.
- After switching the harness to plain screen captures (CopyFromScreen) for the Copilot window, **every command in this run was typed on the first try (6/6 + step 6)**, with no MixConsole theft at all.
- So Copilot's raise/keep-alive changes are fine, and real users (who don't PrintWindow the plugin) were most likely never affected. Runs 11–13 focus notes are hereby withdrawn.

## Results

| # | Command | Cubase | Chat | Verdict |
|---|---|---|---|---|
| 1 | תפתח סינת | HALion Sonic SE 01 | "פתחתי HALion Sonic SE בערוץ HALi01" | REAL-OK |
| 2 | תשנה את השם של ערוץ 1 לסינת ראשי | track renamed **"סינת ראשי"** | **"השם שונה: HALion Sonic SE 01 → סינת ראשי."** | **REAL-OK (fixed)** |
| — | (first attempt, invalid) | — | "שינוי השם לא הצליח (NO_FIELD)" | caused by me: I ran foreground/click tests on the Copilot window while the rename was running, which took focus from the Channel Settings double-click. Not counted. |
| 3 | אילו ערוצים יש? | — | **"1. סינת ראשי"** | **REAL-OK (fixed)** |
| 4 | תשתיק את סינת ראשי / תבטל מיוט לסינת ראשי | M lit, then off | "סינת ראשי: mute = On" / "= Off" | **REAL-OK** (the reply uses the remembered name) |
| 5 | תשתיק את הגיטרה | — | "לא מצאתי ערוץ שהשם שלו מתאים ל'גיטרה'. על איזה ערוץ להשתיק?" [??????] | REAL-OK. **Minor:** the choice button shows "??????" instead of the remembered "סינת ראשי". |
| 5 | focus after 3 and after the question card | — | — | REAL-OK: typed on the first try every time, once the harness artifact was removed |
| 6 | תפתח ריוורב | **FX 1-RoomWorks** created; the RoomWorks editor opened | "נוצר ערוץ FX1-Ro · פתחתי RoomWorks…" | REAL-OK. Note: about 14 s later the foreground was the Copilot window, not the editor (the editor stayed open behind it). |

## Native log (verbatim)
```
13:04:23.162 native Add Track 473x330 @120 · click 1 sent · selector open
13:04:26.932 native fillAddTrack addInstrument HALion Sonic SE → {"ok":true,"named":false}
13:09:46.613 native rename title: "Channel Settings : HALion Sonic SE 01 [stereo]" → null
13:09:46.614 native rename HALi01 → סינת ראשי: {"ok":false,"error":"NO_FIELD","old":"HALion Sonic SE 01"}      (invalid attempt, see above)
13:11:25.217 native rename title: "Channel Settings : HALion Sonic SE 01 [stereo]" → "Channel Settings : סינת ראשי [stereo]"
13:11:25.219 native rename HALi01 → סינת ראשי: {"ok":true,"old":"HALion Sonic SE 01"}
13:12:51.784 native Add Track 473x411 @120 · click 1 sent · selector open
13:12:53.060 native fillAddTrack addFx RoomWorks → {"ok":true,"named":false}
13:12:54.920 lcd(plugins)  IFX 1    On         RoomWorks   | Inserts         FX 1-RoomWorks              Page:01/05
```
Note: in this clean run Cubase **did** update the Channel Settings title to the Hebrew name. The earlier "title unchanged" cases in runs 12–13 were most likely the same harness focus artifact or timing.

## Small open item
The choice buttons in the "על איזה ערוץ…?" card show the raw LCD name ("??????") instead of the remembered Hebrew name.

Cubase is left open on the unsaved Untitled1 (סינת ראשי, FX 1-RoomWorks), with Copilot on Stereo Out, its window open on the chat tab.

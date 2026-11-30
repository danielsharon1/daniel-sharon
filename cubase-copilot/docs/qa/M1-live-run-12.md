# M1 live run 12: plugin f9914c5 inside Cubase 11 (Hebrew rename, Copilot raising itself)

Date: 2026-11-30, about 14:15–14:40 local time (log clock 12:19–12:28 UTC). No other agent active (no `codex-computer-use`; the helper at ~0 CPU). The previous project only had run-11 test tracks. Quit with Don't Save, installed f9914c5 (12:13 UTC), restarted (eLicenser OK, PACE popup closed), Create Empty, Copilot on Stereo Out. Commands were typed into the Copilot chat only. Cubase was checked with PrintWindow captures of the track list and the window list; "foreground" is GetForegroundWindow, sampled without clicking.

| # | Command | Cubase | Chat | Verdict |
|---|---|---|---|---|
| 1 | תפתח סינת | HALion Sonic SE 01 | "פתחתי HALion Sonic SE בערוץ HALi01" | REAL-OK |
| 2 | תשנה את השם של ערוץ 1 לסינת ראשי | track renamed **"סינת ראשי"**, Channel Settings closed | still **NOT_CONFIRMED** | **FAIL** (false negative again) |
| 3 | אילו ערוצים יש? | — | "1. ??????" | **FAIL** (the name map was not filled) |
| 4a | תשתיק את סינת ראשי | **not muted** | "לא מצאתי ערוץ שהשם שלו מתאים ל'סינת'. על איזה ערוץ להשתיק?" [??????] | **FAIL** (in run 11 this worked via the name map) |
| 4b | תבטל מיוט לסינת ראשי | — | same question | FAIL |
| 5 | Copilot back in front after 2 and 4? | After 2: foreground = Copilot at +0 s and +3 s ✔. After 4a: Copilot at +0, +3 and +10 s ✔. | — | **REAL-OK** right after commands (see note) |
| 6 | תפתח ריוורב | FX 1-RoomWorks; the RoomWorks editor is in front (as expected) | "נוצר ערוץ FX1-Ro · פתחתי RoomWorks בערוץ האפקט FX1-Ro" | REAL-OK |

## Native log (verbatim)
```
12:19:38.890 native Add Track 473x330 @120 · click 1 sent · selector open
12:19:41.992 native fillAddTrack addInstrument HALion Sonic SE → {"ok":true,"named":false}
12:22:25.821 native rename title: "Channel Settings : HALion Sonic SE 01 [stereo]" → null
12:22:25.823 native rename HALi01 → סינת ראשי: {"ok":false,"error":"NOT_CONFIRMED","old":"HALion Sonic SE 01"}
12:28:43.523 native Add Track 473x411 @120 · click 1 sent · selector open
12:28:44.769 native fillAddTrack addFx RoomWorks → {"ok":true,"named":false}
```

## Root cause of the Hebrew false negative
`rename title: "Channel Settings : HALion Sonic SE 01 [stereo]" → null`: after Enter, the plugin looks the window up again by its **old exact title**. Once the rename takes effect, the title becomes "Channel Settings : סינת ראשי [stereo]", so the lookup returns null. Either that, or the window had already closed. This isn't about Hebrew normalization. In run 11 the Latin rename passed only because that check went another way.
**Fix:** keep the Channel Settings **HWND** from when it was found (or search by the prefix "Channel Settings : "), read its title with GetWindowTextW after Enter, and poll for up to about 1.5 s until the title differs from the old one or contains the new name. Only then close it. Store the name in the map on success. That also fixes steps 3 and 4.

## Note on focus (steps 5 and test harness)
Right after a command, Copilot is in front, so the raise works. But in bursts, roughly 10–25 s after some commands, Cubase brings the **MixConsole** to the front repeatedly. While that happens, a click into Copilot's input loses the foreground within a moment, so typing must wait until it calms down. My own window captures were tested and don't cause it (foreground unchanged after each capture call). With no commands running, the Copilot window stayed in front for 20–30 s. It's probably Copilot's periodic keep-alive mode switch, or Cubase reacting to MCU selection/mode messages.

Cubase is left open on the unsaved Untitled1 (סינת ראשי, FX 1-RoomWorks), with Copilot on Stereo Out, its window open on the chat tab.

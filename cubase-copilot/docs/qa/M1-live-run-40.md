# M1 live run 40: build ff4765b (code 666db07), Deselect All before a delete

Date: 2026-12-01, about 18:20–18:42 local time (UTC 16:20–16:42). Daniel idle (about 16 minutes); Codex idle. Quit with Don't Save, installed ff4765b (Copilot.vst3 5,898,240 bytes), restarted, Create Empty, Copilot on Stereo Out. Nothing saved. Results were checked in the project window's track list and the MixConsole; a watcher listed "Cubase Pro" windows every 300 ms after each confirm.

## 2 (done first). Does Ctrl+Shift+A clear the TRACK selection? **No.**

State: FX 1-RoomWorks + Audio 01, after a delete of the FX channel and בטל. The **"FX Channels" folder track** is selected (highlighted in the project track list; the Inspector shows "FX Channels").

| Manual test (project window in front) | Result |
|---|---|
| Ctrl+Shift+A (SendInput) | folder **still selected** |
| Edit ▸ Select: **"None  Ctrl+Shift+A" is greyed out** (as are All / Invert / In Loop) | the command works on events/parts only; with none in the project it does nothing, and it never touches the track selection |
| Click on the empty area below the tracks in the track list | folder **still selected** |
| **Plain click on the target track's name** in the project track list (Audio 01) | **only Audio 01 selected**; the folder is deselected (Inspector shows Audio 01) |
| Plain click on the folder name | folder selected again (used to recreate the test state) |

So Cubase 11 has no "deselect all tracks" key command by default. What reliably makes a track the only selected one is **a plain click on its name in the project window's track list**. The Up/Down arrow keys in the track list probably also move a single selection, but I didn't test them. Clicking an MCU SELECT or a MixConsole strip does not deselect a folder track.

## 1. Run 39's case with the folder selected

| Request | Answer | Watcher | Project / MixConsole | Log | Verdict |
|---|---|---|---|---|---|
| FX + Audio 01; תעיף את ערוץ הריוורב → מחיקה | "נמחק." | "Cubase Pro" +1.4 → −1.7 s | FX gone, Audio 01 kept | `16:28:05.555 delete Deselect All in the project window`, `16:28:06.188 delete Cubase asked (the track has data): answered Yes`, `16:28:07.018 delete FX1-Ro: 2 → 1 channels (Audi01)` | OK |
| בטל | "ביטלתי: מחיקת ערוץ." | — | FX back; folder "FX Channels" selected | — | OK |
| תעיף את ערוץ 2 (Audi01) → מחיקה | **"Cubase מחק יותר ערוצים ממה שביקשת (כנראה עוד ערוץ או תיקייה היו מסומנים), אז ביטלתי את המחיקה מיד (הכל חזר). אפשר ללחוץ ב-Cubase על הערוץ שרוצים למחוק ולבקש שוב."** | **"Cubase Pro" question** +1.4 → −1.7 s | both channels back | `16:30:37.884 delete Deselect All in the project window`, `16:30:38.517 delete Cubase asked (the track has data): answered Yes`, `16:30:39.260 delete Audi01: 2 → 0 channels ()`, `16:30:40.471 delete more than one channel went: one undo → 2 channels` | **Still FAIL** (Ctrl+Shift+A has no effect on tracks); the safety net and the new message are good |

## 3. Regressions

| Case | Answer | Result | Verdict |
|---|---|---|---|
| Both tracks selected by hand (click FX 1-RoomWorks, Ctrl-click Audio 01 in the project track list) → תעיף את ערוץ 1 → מחיקה | "נמחק." | only FX 1-RoomWorks gone (an empty "FX Channels" folder stays, as Cubase does); Audio 01 kept. בטל → FX back | OK |
| Fresh project, FX alone → delete → "נמחק."; בטל → "ביטלתי: מחיקת ערוץ."; delete again → "נמחק." | as listed | gone / back / gone (project ends empty) | OK |

## Summary
- **Ctrl+Shift+A doesn't deselect tracks in Cubase 11** (Select ▸ None is greyed out with no events).
- **Suggested fix:** before Remove Selected Tracks, plain-click the target track's name in the project window's track list. The name area is the left part of the track header, right of the M/S buttons. That replaces any selection, folders included. Then check that the Inspector header shows the target's name; it's a plain text field at the top left of the Inspector.
- Keep the has-data check: with an empty audio/MIDI target, a "contain data/events" question means something else is selected, so press No.
- The safety net and its new message work well.

## End state
Empty unsaved project (the last FX channel deleted), Copilot on Stereo Out on the chat. Project window maximized and in front of the MixConsole, Click ON, tempo 120, Tempo Track ON, no dialogs open.

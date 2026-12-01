# M1 live run 39: build 1f27d42 (code 2fc8a99), delete only the channel asked for

Date: 2026-12-01, about 17:45–18:06 local time (UTC 15:45–16:06). Daniel idle (about 20 minutes); Codex idle. Quit with Don't Save, installed 1f27d42 (Copilot.vst3 5,897,216 bytes), restarted, Create Empty, Copilot on Stereo Out. Nothing saved. Results were checked in the MixConsole; a watcher listed "Cubase Pro" windows every 300 ms after each confirm.

## 1. Run 38's case: FX + Audio 01, delete FX, undo, then delete Audio 01

| Request | Answer | Watcher | MixConsole | Log | Verdict |
|---|---|---|---|---|---|
| תעיף את ערוץ הריוורב → מחיקה | "נמחק." | "Cubase Pro" +1.0 → −1.4 s | FX gone, Audio 01 kept | `15:50:43.132 delete Cubase asked (the track has data): answered Yes`, `15:50:43.948 delete FX1-Ro: 2 → 1 channels (Audi01)` | OK |
| בטל | "ביטלתי: מחיקת ערוץ." | — | FX back. **The "FX Channels" folder track is highlighted (selected)** in the Visibility list | — | OK |
| תעיף את ערוץ 2 (Audi01) → מחיקה | **"Cubase מחק יותר ערוצים ממה שביקשת, אז ביטלתי את המחיקה מיד (הכל חזר)."** | **"Cubase Pro" question appeared** (+1.1 → −1.4 s) although Audio 01 has no data | both channels present again | `15:52:11.658 delete Cubase asked (the track has data): answered Yes`, `15:52:12.414 delete Audi01: 2 → 0 channels ()`, **`15:52:13.647 delete more than one channel went: one undo → 2 channels`** | **Safety net OK; the exclusive selection FAILED** |
| (Edit menu) | — | — | "Undo Add Track / **Redo Remove Selected Tracks**" | — | exactly one undo, OK |

**Why it still happened:**
- After the undo, the selected track is the **"FX Channels" folder track** in the project, not the FX channel strip.
- A folder track has no MixConsole strip and no MCU Select LED, so Copilot's "only lit Select LED" check passes.
- Selecting Audio 01 adds it to the folder selection, and Remove Selected Tracks removes the folder (with FX 1-RoomWorks inside) plus Audio 01.
- The "has data" question shows up because of the folder.
- There are no log lines of an LED-exclusivity correction, so Copilot did not see any extra selection.

**Suggestions:**
1. Clear the project selection before selecting the target: Edit ▸ Select ▸ None, or the "Deselect All" key command (Ctrl+Shift+A by default in Cubase 11), sent to the project window.
2. Treat the "contain data/events" question as a sign of an extra selection when the target is an empty audio or MIDI track: press **No**, deselect all, and retry once.
3. The automatic one-step undo worked, so the user lost nothing. Keep it.

## 2. Both channels selected by hand (Ctrl-click in the Visibility list), then תעיף את ערוץ 1

| Request | Answer | Watcher | MixConsole | Log | Verdict |
|---|---|---|---|---|---|
| (FX 1-RoomWorks and Audio 01 highlighted) תעיף את ערוץ 1 → מחיקה | "למחוק את FX 1-RoomWorks? …" → **"נמחק."** | "Cubase Pro" +1.1 → −1.5 s (the FX channel has data) | **only FX 1-RoomWorks gone; Audio 01 kept** | `15:54:15.419 … answered Yes`, `15:54:16.246 delete FX1-Ro: 2 → 1 channels (Audi01)` | **OK**: when the selected tracks are real strips, Copilot makes the selection exclusive |
| בטל | "ביטלתי: מחיקת ערוץ." | — | FX back (with the folder selected again) | — | OK |
| (Edit menu) | — | — | "Undo Add Track / Redo Remove Selected Tracks" | — | one undo, OK |

## 3. Regression: only an FX channel (fresh project)

| Request | Answer | Watcher | MixConsole | Verdict |
|---|---|---|---|---|
| תפתח ערוץ אפקט ריוורב → תעיף את ערוץ הריוורב → מחיקה | "נמחק." | dialog +0.7 → −1.1 s | gone | OK |
| בטל | "ביטלתי: מחיקת ערוץ." | — | back | OK |
| תעיף את ערוץ הריוורב → מחיקה (to end on an empty project) | "נמחק." | dialog +0.7 → −1.4 s | gone | OK |

Harness note: one confirm click missed the button, because my PowerShell process had become DPI-aware. I repeated it in a fresh process, and nothing was affected.

## Summary
- **OK:** delete with a hand-made multi-selection of strips; the automatic one-step undo when more than one channel goes; one undo per removal; and the FX-only delete and undo.
- **Open:** after an undo of an FX-channel delete, the **"FX Channels" folder** stays selected. It's invisible to MCU, so the next delete takes the folder too. The safety net catches it, but the delete the user asked for doesn't happen. The fix is to clear the project selection before Remove.

## End state
Empty unsaved project (the FX channel deleted at the end), Copilot on Stereo Out on the chat. Maximized, Click ON, tempo 120, Tempo Track ON, no dialogs open.

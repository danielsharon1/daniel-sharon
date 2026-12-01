# M1 probe P32: metronome and tempo in the transport bar (measure only)

Date: 2026-12-01, about 12:30–12:45 local time. Cubase 11.0.41, empty unsaved project, Copilot on Stereo Out. Daniel idle; no other agent driving the PC. Measure only: nothing saved, every change restored. No PrintWindow on Copilot (PrintWindow only on the project window and the Transport Panel). Screen 3440×1440 physical, 125 % (DPI 120); logical = physical / 1.25 for SetCursorPos.

## 1. Layout

The controls sit in the project window's **Transport Bar** zone. Window ▸ "Set up Window Layout" (the icon at ≈3390,52) lists Transport Bar ✓, Left Zone ✓, Status Line ✓, Info Line ✓, Overview ✓, Lower Zone ☐, Right Zone ☐. I closed that popup without changing anything.

| Control | Maximized (client 3440×1389) | Window 1920×1060 (client 1902×1051) | Anchor |
|---|---|---|---|
| Click (metronome) | (3194,1362) | (1656,1025) | **right edge − 246** |
| Precount | (3225,1362) | — | right edge |
| Tempo value | (2223,1363) | (1455,1025) | **centre + 503/504** |
| Tempo Track button | (2163,1362) | (1395,1025) | centre + 443/444 |

- All points are client coordinates of "Cubase Pro Project - …". The client origin is at screen (0,−9) when maximized.
- y is anchored to the bottom, 26–27 px above the client bottom.
- After measuring the 1920×1060 window, I maximized it again.

## 2. State by pixels

| What | Where | ON | OFF |
|---|---|---|---|
| Click button background (avoid the icon) | PrintWindow box 10×10 at client (3184,1376) | 177–197 grey-white | (screen sample 81,84,86) |
| Click, screen 5×5 corner | screen (3181,1366) | 205,205,206 | 81,84,86 |
| Precount (it was OFF) | client (3216,1376) | — | 80–92 |
| Tempo Track button background | client (2152,1372) | **206,206,207** | **88,90,92** |

- The centre of the Click button mostly covers the icon (~140–147 either way), so read the corner instead.
- Hovering also greys the button, so park the pointer elsewhere before reading.
- A threshold of ~140 on the background corner separates ON and OFF.
- PrintWindow(PW_CLIENTONLY|PW_RENDERFULLCONTENT) of the project window works and does not take focus.

## 3. Click toggle without the real mouse

| Method | Result |
|---|---|
| (a) posted WM_LBUTTONDOWN/UP at client (3194,1362) | **no toggle** |
| (b) key "C" (SendInput VK 0x43, project window in front) | **toggles** (the tooltip says "Activate Metronome Click (C)") |
| real click (for reference) | toggles |

- The original state (ON) was restored with "C".
- "C" only works when the project window has keyboard focus. If Copilot or the MixConsole is in front, the key goes there.

## 4. Tempo field

| Step | Result |
|---|---|
| (a) posted double-click (MOVE, LDOWN, LUP, LBUTTONDBLCLK, LUP at client 2223,1363) | **does not** open the Edit |
| (b) real double-click, starting with Copilot in front | opened on the **1st try** (inline Win32 `Edit`, the GUI-thread focus/caret) |
| (c) WM_GETTEXT | "120.000"; **Esc** destroys the Edit with no change |
| (d) WM_SETTEXT "123" + Enter | the field shows **123.000** |
| (d) then **Ctrl+Z** (SendInput, project window in front) | back to **120.000**: the tempo change is one undo step. (MCU UNDO 0x46 wasn't needed and wasn't tried.) |

(e) **The Tempo Track button decides which tempo the field edits:**
1. The Tempo Track was **ON** in the new project (white button).
2. Turned OFF with a real click (grey, 88,90,92). The field still showed 120.000.
3. With it OFF, I set 123 + Enter. The field showed **123.000**: this is the fixed project tempo.
4. Turned it back ON. The field showed **120.000** again: the tempo-track value. The fixed 123 stays stored but is hidden.
5. **Ctrl-click** on the Tempo Track button opens the window **"Tempo Track Editor - Untitled1"** (3462×1405 at 100,63). It shows the "Tempo Track" button active (orange), a Ramp type, the value **120.000**, and "Process Tempo".
6. I closed it with WM_CLOSE.

**For the implementation:** read the Tempo Track button state first.
- If it's ON, the transport field edits the tempo track (the first or current tempo event). The change shows immediately and is undoable.
- If it's OFF, the field edits the fixed tempo.
- When the track is ON, a request like "change the BPM to 123" works directly in the field. Toggling the track OFF would make the song play at the old fixed tempo instead, which is a surprise.

Restored: the fixed tempo was set back to 120 (track OFF, then 120 + Enter), and the Tempo Track turned back ON. Final field: 120.000.

## 5. F2: the floating Transport Panel

- **F2** with the project window in front opens the window **"Transport Panel"**: class SteinbergWindowClass, **1543×65**, at screen (510,1280).
- Its content, left to right: AQ, left locator, right locator, punch/lock, cycle/stop/play/record, time display, **Tempo Track button ≈ (1062,32)**, **tempo value ≈ (1120,32)**, 4/4, **Click ≈ (1270,32)** (background at (1262,40) is 243 = ON), Precount ≈ (1303,32), click settings ≈ (1336,32), then a level meter and a gear.
- All coordinates are client coordinates of the panel. It's a separate top-level window, so PrintWindow and coordinates relative to it work no matter how the project window is laid out.
- Closed with WM_CLOSE. It doesn't reopen by itself.

## End state

Cubase is on an empty, unsaved project. Metronome ON, tempo 120, Tempo Track ON. The Tempo Track Editor and the Transport Panel are closed, and the project window is maximized. Copilot is open on the chat, and nothing was saved.

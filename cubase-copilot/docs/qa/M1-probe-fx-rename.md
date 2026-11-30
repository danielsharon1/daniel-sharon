# M1 probe: FX-channel Add Track dialog, and renaming tracks (Cubase 11.0.41)

Date: 2026-11-30, about 13:20–13:40 local time. The probe process was per-monitor DPI aware, so all numbers are physical px at DPI 120 (125%). PrintWindow captures were used; none are committed.

## B. FX channel dialog (opened with F5)

- Top-level `Add Track`, `SteinbergWindowClass`. Window 491×458, **client 473×411** (taller than the instrument dialog's 473×330).
- At open it **is** foreground (opened from the Mackie F5 key with the Copilot window closed), and the **caret is in the Name edit**.
- Real Win32 **child windows**: `Button "Add Track"`, `Button "Cancel"`, and **`Edit` (the Name field)**.

| Element | Client center | Fraction (x, y) | Kind |
|---|---|---|---|
| Effect dropdown | (330, 130) | (0.698, 0.316) | drawn by the dialog: posted click |
| Configuration | (330, 168) | (0.698, 0.409) | drawn |
| Audio Outputs | (330, 206) | (0.698, 0.501) | drawn |
| Folder Setup | (330, 243) | (0.698, 0.591) | drawn ("Create Inside Folder") |
| **Name** | (330, 280) | (0.698, 0.681) | **Win32 Edit**: WM_SETTEXT works |
| Count | (408, 319) | (0.863, 0.776) | drawn |
| Add Track | (302, 386) | (0.638, 0.939) | Win32 Button: BM_CLICK |
| Cancel | (412, 386) | (0.871, 0.939) | Win32 Button: BM_CLICK |

Fill sequence, run as one timed process:
1. WM_SETTEXT "Verb Test" into the Name Edit; WM_GETTEXT reads back "Verb Test".
2. Posted click on Effect (330,130) → the selector (untitled 375×705-type window) opens in front, search focused.
3. Unicode "RoomWorks" → list "Reverb › RoomWorks, RoomWorks SE", with **RoomWorks** highlighted.
4. Enter → the selector closes and the field shows RoomWorks.
5. BM_CLICK on Add Track (about 0.8 s after Enter) → the dialog closes.

Result: **FX channel "Verb Test" with RoomWorks** on insert 1 (editor "Verb Test: Ins. 1 - RoomWorks" opened). Folder Setup "Create Inside Folder" puts it in the FX Channels folder.

## C. Renaming

### C1. Project-window track list
- A **posted double-click** (WM_LBUTTONDOWN/UP/DBLCLK/UP) on the track name in the track list, at client (420, 297) for track 1, opens an **inline Win32 `Edit`**: child of "Cubase Pro Project - …", screen rect (352,275)-(571,299), containing the current name ("Retrologue 01"). No foreground or real mouse needed.
- **WM_SETTEXT "קיק"** + posted WM_KEYDOWN/UP VK_RETURN to the Edit → the edit closes and the **track is renamed "קיק"**, in the track list and the Inspector. The same with Latin "Bass Pad" on track 2 ("Padshop 01" → "Bass Pad").
- Rows are 52 px apart at 120 DPI (track 1 name y=297, track 2 y=349). The name column starts at about x=352; it depends on the track-list width, scroll and folders, so the row has to be located first.

### C2. Channel Settings window: more robust
- Opened with a posted click on the track's "e" button. Title format: **`Channel Settings : <track name> [<config>]`** (e.g. "Channel Settings : קיק [stereo]"). Window 1418×703, client 1400×656.
- The name field at the top: client (590, 24), about (0.42, 0.04). A **double-click** opens an inline Win32 `Edit` with the name.
- WM_SETTEXT "Kick" + Enter → renamed; the window title becomes "Channel Settings : Kick [stereo]", which confirms the rename.
- Fixed layout, and the title confirms the result, so it's more robust than C1. It leaves a window open (close with WM_CLOSE).
- Ctrl+A isn't needed: WM_SETTEXT replaces the whole text.

### Important: Hebrew names over Mackie
After the rename to "קיק", Copilot's "אילו ערוצים יש?" lists track 1 as **"???"**. The Mackie LCD is 7-bit ASCII, so Cubase sends "?" for Hebrew, and Copilot can't recognize Hebrew track names by name. It can only use the number or position, or a name map it keeps for names it set itself.

Other names shown: "BassPa", "HALi01", "Zebr01", "HALi02", "VerbTe" (6-character LCD names). After closing and reopening the Copilot window, the list had all 6 channels (the reconnect fix holds).

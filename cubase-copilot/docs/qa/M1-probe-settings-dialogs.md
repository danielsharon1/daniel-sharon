# M1 probe P43: values inside the custom-drawn settings dialogs (measure only)

Date: 2026-12-04, about 10:10–10:25 local time. Cubase 11.0.41, empty unsaved project, build 20886c3. Daniel idle. **Nothing changed**: no dropdown item was picked (Escape only), no checkbox clicked, and every dialog was closed with Cancel or Escape. Coordinates are **client pixels, physical, DPI 120 (125 %)**, from PrintWindow(PW_CLIENTONLY|PW_RENDERFULLCONTENT) of the dialog. Tools: `live\dlg.ps1` (open by menu ID) and `live\dropprobe.ps1` (real click at a client point, then list the new top-level windows).

## Key finding: the dropdowns are native Win32 popup menus

Clicking any dropdown (Project Setup's Sample Rate, Studio Setup's ASIO Driver) opens a new top-level **`#32768`** window (a native popup menu, plus a `SysShadow`).
- `SendMessage(popup, MN_GETHMENU 0x01E1)` returns its HMENU, and `GetMenuItemCount` / `GetMenuString` / `GetMenuItemID` / `GetMenuState` read it from another process.
- The **current value is flagged `MF_DEFAULT` (0x1000)**. Items are owner-drawn (0x100); separators are 0x903.
- **Keyboard works:** the first Down highlighted item 0 (state then 0x1180, i.e. MF_HILITE). Down/Up then Enter picks an item; Escape closes with no change.
- So: real click to open → read the items → Down × index → Enter. Or post `WM_COMMAND id` to the dialog. That last one isn't tested, and it probably won't work, because the menu is tracked modally and returns the command to the caller.
- Everything else (text fields, checkboxes, spinners, trees, lists) is custom-drawn with no Win32 children and no UIA elements.

## 1. Project Setup (menu id 401)

Client **881×742**, DPI 120. Win32 children: only Buttons "OK" and "Cancel".

| Control | Client rect (x1–x2, y1–y2) | Kind |
|---|---|---|
| Project Start Time | 253–408, 72–102 | time field (segments) |
| Project Duration | 253–408, 109–139 | time field |
| Project Frame Rate | 319–408, 223–253 | dropdown (native popup) |
| Get Frame Rate from Video | 169–408, 260–290 | button (custom) |
| Display Format | 304–408, 372–402 | dropdown |
| Display Time Offset | 253–408, 410–440 | time field |
| Display Bar Offset | 349–408, 447–477 | spinner |
| **Sample Rate** | **289–408, 560–590** | dropdown. Popup items: 44.100 kHz (id 1284, current = MF_DEFAULT), 48.000 (1285), 88.200 (1286), 96.000 (1287), separator, 11.025 (1289), 22.050 (1290), 32.000 (1291), 64.000 (1292), 176.400 (1293), 192.000 kHz (1294). Popup at screen 1041,877, 177×284. |
| **Bit Depth** | **289–408, 597–627** | dropdown |
| **Record File Type** | **289–408, 635–665** | dropdown |
| Author / Company | 660–847, 72–102 / 109–139 | text fields |
| Stereo Pan Law | 713–847, 223–253 | dropdown |
| Volume Max. | 758–847, 260–290 | dropdown |
| HMT Type / HMT Depth | 758–847, 372–402 / 410–440 | dropdown / spinner |
| Show in Explorer | 698–847, 591–621 | button (disabled: project not saved) |
| **OK / Cancel** | **662–759, 705–731 / 772–869, 705–731** | **Win32 Buttons** (BM_CLICK works) |

(There's no "Length / Start" pair besides Project Start Time and Project Duration, and the frame rate is under "Project Frame Rate".)
- **Tab:** focus went into the Project Start Time field and moved between its time segments (the minutes segment was highlighted). It doesn't move between controls the way a normal dialog does.
- The keyboard on a focused dropdown wasn't checked separately; the popup itself takes keys, see above.

## 2. Preferences (menu id 297)

Client **872×818**, DPI 120. Win32 children: 7 Buttons (Store, Rename, Delete, Defaults, Apply, OK, Cancel). UIA shows only those 7.

| Item | Measurement |
|---|---|
| Page tree | left panel, client x 18–322, y 18–697, with a scrollbar at x 305–322. **Row pitch 20 px.** Top-level names at x ≈ 54, sub-pages at x ≈ 79, sub-sub-pages at ≈ 104. With the tree scrolled to the top, "Editing" is at y 36, its sub-pages Audio 56, Chords 76, Controls 96, MIDI 116, Project & MixConsole 136, Tool Modifiers 156, Tools 176; then Editors 196 … Transport 676 (Scrub below, which needs scrolling). |
| Switching pages | **A real click on a page name switches the page** (clicked "Editing" at 80,36 → title "Editing"). The dialog opens on the **last-used page**. |
| Page title | centred at the top of the right panel (y ≈ 34) and readable from pixels, which confirms the switch. |
| "Display Warning before Deleting Non-Empty Tracks" | Editing page, checkbox at **client 343–358, 136–151** (centre 350,143); label to the right up to x ≈ 707. Currently **checked**. |
| Checkbox state from pixels | Average RGB of a 10×10 box at the centre: **checked = 97,104,108** (the white tick on dark: the centre grey reaches 212–219), **unchecked = 0,0,0** (black box; measured on "Select Track on Background Click" at 350,175 and "Auto Select Events under Cursor" at 350,208). A threshold of about 40 on the box average separates them. |
| Other Editing-page checkboxes (x 343–358) | 'Edit Solo'/'Record in MIDI Editors' Follow Focus y 71–86 (checked); Select Track on Background Click 168–183; Auto Select Events 200–215; Cycle Follows Range Selection 233–248; Delete Overlaps 265–280; Parts Get Track Names 298–313; Quick Zoom 363–378; Use Up/Down Navigation… 395–410; Track Selection Follows Event Selection 428–443; Automation Follows Events 461–476 (checked). Dropdowns: Default Track Time Type 342–545, 98–123; Lock Event Attributes 342–545, 327–352. |
| OK / Cancel / Apply | Win32 Buttons (BM_CLICK). OK 653–750, 782–808; Cancel 763–860, 782–808. |

## 3. Studio Setup (menu id 1209)

**No Win32 children at all** (OK and Cancel are custom-drawn too) and **no UIA elements**. Close with Escape. The client size depends on the page: 1206×680 on MIDI Port Setup, 900×923 on Audio System, 1025×923 on the driver page.

| Item | Measurement |
|---|---|
| Device list | left panel x 26–336, y 100–598. **Row pitch 30 px.** Audio System y 126, Focusrite USB ASIO 156, (Chord Pads header 186) Chord Pads 216, (MIDI) MIDI Port Setup 276, (Remote Devices) Mackie Control 336, Track Quick Controls 366, VST Quick Controls 396, (Transport) Record Time Max 456, Time Display 486, (Video) Video Player 546, VST System Link 576. Names at x ≈ 89–215. **A real click switches the page.** |
| Audio System page | "ASIO Driver" dropdown at **client 625–875, 64–93**: a **native popup**, items "No Driver", separator, "Focusrite USB ASIO" (current, MF_DEFAULT), "Generic Low Latency ASIO Driver". Release Driver checkbox 381–400, 107–126. Read-only fields: Input/Output/ASIO-Guard Latency, HW Sample Rate, Pull Up/Down (x 688–875). |
| **Control Panel** (driver buffer settings) | On the driver page ("Focusrite USB ASIO", device-list row y 156): button at **client 375–656, 63–93**, custom-drawn. Not pressed. Clock Source dropdown 531–656, 101–131 (disabled); Input/Output Latency at x 875–1000. |
| OK / Cancel | custom-drawn at the bottom right; driver page: OK 807–903, 881–911, Cancel 920–1010, 883–910. Use Escape to cancel. |

## Summary for the implementation
- **Open** any dialog via WM_COMMAND (P41).
- **Dropdowns:** real click at the measured rect → `#32768` popup → read items with MN_GETHMENU (the current item is MF_DEFAULT) → Down×n, Enter. Always verify by reading the popup again, or the field's text from pixels.
- **Checkboxes:** read by the 10×10 average (bright = on, black = off); toggle with a real click.
- **Pages:** click the tree row (Preferences: 20 px pitch; Studio Setup: 30 px pitch), then confirm with the page title.
- **Finish:** OK/Apply/Cancel are Win32 in Project Setup and Preferences (BM_CLICK). Studio Setup's are custom, so use Escape to cancel, or a click at the measured OK.
- Positions are measured at DPI 120; scale them for other DPIs, and keep in mind that Studio Setup changes size per page.

## End state
All dialogs closed with Cancel or Escape, nothing changed. Empty unsaved project, Click ON, tempo 120, Tempo Track ON, Copilot on the chat.

# M1 probe P41: Cubase menus, key commands and dialogs (measure only)

Date: 2026-12-01, about 20:55–21:15 local time. Cubase 11.0.41, empty unsaved project, Copilot on Stereo Out. Daniel idle (more than 4 hours); Codex idle. Nothing saved; every change restored (metronome ON, MixConsole open, project empty). No PrintWindow on Copilot. Tools: `live\menudump.ps1`, `live\uia.ps1`, `live\dlg.ps1` (open a dialog by menu ID, record it, close it).

## 1. Key Commands

| Item | Finding |
|---|---|
| `%APPDATA%\Steinberg\Cubase 11_64\Key Commands.xml` | 238,163 bytes. **Lists ALL commands**: 1,968 `<item>` entries in categories, 224 commands with a key (244 `Key` values, since some have two). No personal data. Copied to `m1/test/fixtures/cubase-settings/Cubase 11_64/Key Commands.xml`. |
| Macros | Yes: a `<list name="Macros">` section at the end, with 5 macros (for example "Selected Tracks to new Folder and Add Group Channel": Project/Folding: Tracks To Folder + Mixer/Add Track To Selected: Group Channel). |
| Factory presets | `C:\Program Files\Steinberg\Cubase 11\Presets\KeyCommands\`: `Clear all.xml` (80,752 B), `Cubase Classic key commands.xml` (27,711), `Cubase5 KeyCommands.xml` (28,332), `Logic KeyCommands.xml` (31,929), `Pro Tools KeyCommands.xml` (183,686), `Rendering Macros.xml` (5,534), `Sonar KeyCommands.xml` (31,855). There's no separate "default" file; the default set is what Cubase writes to `%APPDATA%`. |

Keys worth knowing, from the file:

| Category | Command | Key |
|---|---|---|
| Project | Remove Selected Tracks | **Shift+Del** |
| Project | Setup | Shift+S |
| Project | Open Tempo Track | Ctrl+T |
| Project | Open Pool | Ctrl+P |
| Devices | Mixer | F3 |
| Devices | VST Connections | F4 |
| Media | Open MediaBay / Search MediaBay | F5 / Shift+F5 |
| Transport | Panel | F2 |
| Transport | Start/Stop | Space |
| Transport | Metronome On | C |
| Edit | Undo / Select None | Ctrl+Z / Ctrl+Shift+A (events only, see run 40) |
| Edit | Open (editor) | Ctrl+E |
| File | New | Ctrl+N |

## 2. Menus

| Question | Finding |
|---|---|
| `GetMenu` on "Cubase Pro Project - …" and "MixConsole - …" | **0** (no menu on those windows). The menu bar is drawn inside the window. |
| Where the real menu is | A hidden top-level window of class **`SmtgMain MenuWindowClass`**, title "Uninitialized 11" (695×19). **`GetMenu` on it returns a real HMENU.** |
| Menu tree | **1,183 items**, with text, shortcut, command ID and submenus. Full dump: [`M1-cubase-menu-tree.txt`](M1-cubase-menu-tree.txt) (Recent Projects redacted). Top level: File, Edit, Project, Audio, MIDI, Scores, Media, Transport, Studio, Workspaces, Window, VST Cloud, Hub, Help. |
| Item state | **Not live.** "Activate Metronome" isn't flagged checked although the metronome is ON, and Undo reads a static "&Undo" (the visible menu showed "Undo Add Track"). Separators show as grey/disabled. Use the HMENU for IDs, not for state. |
| **Invoking** | **`PostMessage(menuWindow, WM_COMMAND, id, 0)` works.** id 1177 (Transport ▸ Activate Metronome): Click went ON → OFF (screen check), and again → ON. id 1184 (Window ▸ MixConsole) behaves like F3: it brings the MixConsole to the front if it's behind, and closes it if it's already in front. A third post reopened it. |
| UI Automation on the project window | Only 3 elements (2 overlay panes and one `SteinbergChildWindowNoMouseHandlingClass` pane). The menu bar isn't exposed, so UIA/MSAA is not usable for menus. |

Useful IDs (Cubase 11.0.41 on this PC). IDs are sequential in the tree, so lists that vary (plug-ins, Recent Projects, workspaces) can shift later IDs. **Look an ID up by its text at runtime, never hard-code it.**

| Menu item | ID |
|---|---|
| File ▸ Export ▸ Audio Mixdown… | 129 |
| Edit ▸ Undo / Redo | 182 / 183 |
| Edit ▸ Quantize Panel | 243 |
| Edit ▸ Key Commands… / Preferences… | 296 / 297 |
| Project ▸ Add Track ▸ Using Track Preset… | 312 |
| Project ▸ Remove Selected Tracks | 325 |
| Project ▸ Tempo Track | 365 |
| Project ▸ Project Setup… | 401 |
| Media ▸ MediaBay | 1031 |
| Transport ▸ Transport Panel | 1064 |
| Transport ▸ Use Tempo Track | 1140 |
| Transport ▸ Metronome Setup… / Activate Metronome | 1176 / 1177 |
| Studio ▸ Audio Connections… | 1182 |
| Studio ▸ MixConsole | 1184 |
| Studio ▸ Studio Setup… | 1209 |

## 3. Keys into the project window (SendInput, project window in front)

| Key | Result |
|---|---|
| C | toggles the metronome (known from P32) |
| F3 | brings the MixConsole to the front when it's behind; pressed again with the project in front, it does the same. It didn't close the MixConsole, because the MixConsole was already open, and once it's in front the key goes to it. |
| Numpad +/−, Shift+F, Ctrl+T | not pressed (unsure or risky, as agreed) |

## 4. Dialogs (opened by WM_COMMAND to the menu window, closed with Escape or Cancel; nothing changed)

| Dialog (menu ID) | Title | Class | Size (physical, 125 %) | Win32 child controls | Closed by |
|---|---|---|---|---|---|
| Project Setup (401) | "Project Setup" | SteinbergWindowClass | 899×789 | **Button "OK", Button "Cancel"** only | Escape |
| Metronome Setup (1176) | "Metronome Setup" | SteinbergWindowClass | 464×895 | Button "OK", Button "Cancel" | Escape |
| Studio Setup (1209) | "Studio Setup" | SteinbergWindowClass | 1224×727 | **none** | Escape |
| Preferences (297) | "Preferences" | SteinbergWindowClass | 890×865 | Buttons "Store", "Rename", "Delete", "Defaults", "Apply", "OK", "Cancel" | **Cancel (BM_CLICK)** |
| Audio Connections (1182) | "Audio Connections - Outputs" | SteinbergWindowClass | 1050×687 | 1 `SteinbergChildWindowNoMouseHandlingClass` | WM_CLOSE (Escape didn't close it) |
| Key Commands (296) | "Key Commands" | SteinbergWindowClass | 684×739 | Buttons "OK", "Reset All", "Show Macros" (no Cancel) | Escape |
| Quantize Panel (243) | "Quantize Panel" | SteinbergWindowClass | 452×488 (opened at 0,0) | none | Escape |
| Export Audio Mixdown (129) | "Export Audio Mixdown" | SteinbergWindowClass | 1133×1100 | **Edit** "Untitled1" (the file name) | WM_CLOSE (Escape went to the Edit field) |
| MediaBay (1031) | "MediaBay" | SteinbergWindowClass | 1618×959 | 1 `SteinbergChildWindowNoMouseHandlingClass` | WM_CLOSE |
| Choose Track Preset (312) | "Choose Track Preset" | SteinbergWindowClass | 1285×675 | none | Escape; no track added (MCU: empty) |

**Preferences page switch:** a real click on "Transport" in the left tree switched the page to "Transport". Its checkboxes, spin boxes and radio buttons are **custom-drawn**: the child list is still only the same 7 Win32 Buttons. UIA on Preferences returns exactly those 7 Buttons as panes, and nothing for the tree or the options.

**Conclusion:**
- All settings dialogs are custom-drawn SteinbergWindowClass. Only OK/Cancel/Apply-type buttons, and the mixdown file name, are real Win32 controls (Button / Edit), so they can be clicked with BM_CLICK or filled with WM_SETTEXT.
- Everything else (checkboxes, combo boxes, the Preferences tree, Studio Setup lists) needs real clicks at measured positions plus pixel/OCR reading, or a different route (key commands, MCU, or the XML settings files, edited only while Cubase is closed).
- Opening any of these windows is reliable by `WM_COMMAND` to the `SmtgMain MenuWindowClass` window, with the ID found by text.

## End state
Empty unsaved project, metronome ON, tempo 120, Tempo Track ON, MixConsole open, Copilot on Stereo Out on the chat; no dialogs left open.

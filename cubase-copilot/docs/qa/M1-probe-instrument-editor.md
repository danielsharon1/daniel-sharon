# M1 probe P46: opening an existing instrument track's plug-in window

Date: 2026-12-04, 16:55–17:08 local time. Daniel was idle for 5 minutes or more; Codex was idle.

Setup:
- Cubase 11.0.41: quit with Don't Save, restarted, Create Empty, Copilot on Stereo Out (installed build: Copilot.vst3 6,022,656 bytes).
- "תפתח רטרולוג" ×2 through Copilot created **Retrologue 01** and **Retrologue 02**. Both are instrument tracks; Copilot opened each editor and I closed it.

Rules for the whole probe:
- All coordinates are **client pixels** of the named window, as physical pixels at DPI 120 (125 %).
- Every "click" below is a **PostMessage WM_LBUTTONDOWN/UP** at client coordinates. That is not a real mouse click: the cursor didn't move and focus didn't change. All of them worked.
- Nothing was saved. Afterwards the Edit menu still reads **"Undo Add Track"**, so opening or closing an editor leaves no undo step.

## d. Window titles
| Window | Title |
|---|---|
| Instrument editor (plug-in window) | **`NN - <plug-in name>`**: `01 - Retrologue`, `02 - Retrologue`. NN is the VST Instruments rack slot (two digits). The track name does **not** appear (compare insert windows: `Stereo Out: Ins. 1 - Copilot`). |
| Channel Settings | `Channel Settings : Retrologue 01 [stereo]` (track name + channel format) |
| VST Instruments rack | `VST Instruments` (280×327 window, client 262×280) |

So with two instances of the same synth, the title alone doesn't tell you which track it belongs to; the NN slot number does. The rack row order matches the slot number.

## a. Menu, key command, MCU
- **Key Commands:** **"Edit VST Instrument"** exists in the **Edit** category (not "Devices") and has **no key assigned** in this PC's Key Commands.xml (fixture line 961). Next to it are "Edit Channel Settings" and "Edit Channel Panner", also unassigned. No menu item opens a track's instrument editor. The Project menu has only Add Track ▸ Instrument (id 300).
- **Studio ▸ VST Instruments** (menu id **1191**, F11; MCU SHIFT+INSTRUMENT is *not* this, see below) opens the rack window. Sending WM_COMMAND 1191 again closed it the first time, but not the second time (the window may need to be in front). WM_CLOSE always closes it.
- **MCU INSTRUMENT (0x50)** with strip 1 selected:
  - LCD: upper row `  User    On       Retrologue`, lower row `Instrument      Retrologue 01- Instr         Page:01/02`.
  - V-Pot presses 0x20, 0x21 and 0x22 open **no** window.
- **MCU SHIFT+INSTRUMENT:**
  - Switches the LCD to the **"VSI"** mode: lower row `VSI …Page:01/02`, upper row `  User    On       Retrologue`. It opens **no window**.
  - V-Pot presses there open nothing.
- **MCU EDIT (0x33)**, in Instrument mode, VSI mode or any mode: opens **Channel Settings** of the selected channel (`Channel Settings : Retrologue 01 [stereo]`). Pressing EDIT again **closes** it.
  - This is the only MCU path towards the editor: EDIT, then the button described in b.
  - (SHIFT was released before EDIT each time; EDIT is never pressed while SHIFT is held.)

## b. MixConsole and Channel Settings
- **MixConsole (default layout):**
  - The instrument strip has **no edit-instrument button**. The strip's `e` is Edit Channel Settings.
  - The Visibility list shows a piano icon at (263,176) next to "Retrologue 01". It is only the track-type icon; clicking it opens nothing.
  - Expanding the strip's ROUTING section shows only `All MIDI Inputs` and `Stereo Out`, with no edit button.
  - Warning: expanding ROUTING pushes the Inserts rack down by about 130 px. That breaks the fixed Inserts-slot coordinates used to load plug-ins. I collapsed it again and checked that the Copilot slot is back at (603,171).
- **Channel Settings** (client 1400×656 at its default size): the toolbar has the **Edit Instrument button** (piano-keys icon) at **(846, 24)**.
  - A click opens `01 - Retrologue`; a second click **closes** it (toggle).
  - The toolbar group is **centred**: in a 2255-px-wide client the icon was at (1274,24). So the position is **x = clientWidth/2 + 146, y = 24**.
  - Left of it: the input `All MIDI In.`, the name, the output `Stereo Out`. Right of it: the routing icon, then "No Track Preset".

## c. Project window track list
- Each instrument track header has, on its second line: `●  🔈  e  [piano]  R  W  [lanes]`. The **piano icon is Edit Instrument**; the `e` is Edit Channel Settings.
- Positions (project client, maximized 3440×1389, default track height):

| Track | Name row y | Button row y | piano x | e x |
|---|---|---|---|---|
| Retrologue 01 | 297 | **321** | **461** | 429 |
| Retrologue 02 | 350 | **374** | **461** | 429 |

  - Row pitch is **53 px** at the default track height; the first track row starts just below the "Input/Output Channels" folder row (y≈270).
  - Relative to a track's name text, the button is +24 px down, at x=461.
  - Track height can be zoomed, so finding the row by pixels or by the name is safer than a fixed pitch.
- A click on (461,321) opened `01 - Retrologue`, and a second click closed it. (461,374) opened `02 - Retrologue`.
- The Inspector header also has an `e` (Channel Settings) at (193,271), not the instrument.

## VST Instruments rack (the most reliable one)
- Opened with WM_COMMAND **1191**. Window client 262×280; it appears at the same place each time.
- Each row:
  - slot number at x≈27
  - power button at (65,y)
  - **`e` edit button at (80,y)**
  - then other icons, and the name "Retrolog…" with a dropdown
- Row 1 y=**75**, row 2 y=**131** (pitch **56**).
- A click on (80,75) opened `01 - Retrologue`, and a second click closed it. (80,131) opened `02 - Retrologue`.
- Because the rack rows are numbered by slot and the editor title carries the same `NN`, this route links slot ↔ title ↔ track without guessing.

## Recommendation (measured, not implemented)
To open the synth of an existing instrument track:
1. **WM_COMMAND 1191**: open the VST Instruments rack.
2. Click the `e` of row N at (80, 75 + 56·(N−1)). Rows past the window height would need scrolling; not measured.
3. Wait for `NN - <plug-in>`.
4. Close the rack with WM_CLOSE.

A good fallback, for any instrument, is **MCU: select strip → EDIT (0x33) → click (clientWidth/2+146, 24) in "Channel Settings : <track> [stereo]" → EDIT again** to close Channel Settings. This one finds the channel by name over MCU.

## End state
- No editors, rack or Channel Settings open.
- MixConsole layout unchanged (ROUTING collapsed, Copilot slot at (603,171)).
- Untitled1 not saved.
- Cubase is restarted for probe P47.

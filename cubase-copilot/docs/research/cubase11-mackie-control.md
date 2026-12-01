# Cubase 11: the built-in Mackie Control (MCU) implementation

Scope: the "Mackie Control" remote device in Cubase Pro 11 (Studio > Studio Setup), in the **Cubase/Nuendo device mode**. Every MCU note number is mapped to its function in Cubase.

Which version the sources cover:
- Steinberg's only "Remote Control Devices" document (EN, dated Nov 2014, FrameMaker build "141106") is still the one steinberg.help serves today. Its metadata lists Cubase Pro, Artist, Elements, AI, LE and Nuendo, with no version split. Steinberg never put out a separate Cubase 11 edition. The Cubase Pro 11.0.0 Operation Manual (Dec 2020) defers to it: "The supported devices are described in the separate document Remote Control Devices."
- The MCU logic has not changed in a way anyone documented since Cubase 7.5 (Dec 2013), when the current "Cubase mode" layout arrived. Our own tests on Cubase 11.0.41 agree with the 2014 document wherever they overlap (see the last section).
- `?` marks anything not confirmed by a source or by our tests.

## Sources

1. **Steinberg, "Remote Control Devices" PDF**, chapter "Mackie MCU Pro", pp. 5–52 (© 2014; the same file is listed on steinberg.help for current Cubase): https://download.steinberg.net/downloads_software/documentation/Remote_Control_Devices.pdf. In the steinberg.help search API it appears as document `UIC3PSMJBDrey~joXq4lsQ`, "Remote_Control_Devices.pdf", 868,603 bytes, the identical file.
2. **Steinberg, Cubase Pro 11.0.0 Operation Manual** (PDF, Dec 2020), chapter "Remote Controlling Cubase", pp. 756–765: "Setting up Remote Devices", "Global Options for Remote Controllers", "Assigning Commands to Remote Devices" and "Remote Control Editor". Downloaded through the steinberg.help API: `https://www.steinberg.help/api/khub/documents/NFeug4Ad_JVreC8buhb9tw/content`.
3. **Steinberg forum, "Mackie/MCU Diagram (jpeg) with Equivalent labels, Note Numbers and Note Names"** (Feb 2021 and Mar 2022). It has two images. One is skijumptoes' "CubaseToMIDINotes_MCUMap.jpg", showing the Cubase overlay label, the original MCU label and the decimal note for every master-section button. The other is u-man's full "CUBASE Overlay" diagram, with all notes, CCs, pitch-bend and LED notes. https://forums.steinberg.net/t/mackie-mcu-diagram-jpeg-with-equivalent-labels-note-numbers-and-note-names-for-reference/693234
4. **Steinberg forum, "MCU Functions Expanded in 7.5"** (HughH, Dec 2013). This is a user's description of the Cubase-mode layout as it was introduced. It covers the EQ push behaviour, SHIFT+LAST and SHIFT+SENDS cycling, and the channel strip page. It also notes that on an MCU emulation "Shift for me is 'undo' now". https://forums.steinberg.net/t/mcu-functions-expanded-in-7-5/39001
5. **Steinberg forum, "Assigning Mackie MCU function buttons"** (Cubase 10/11, 2019–2021). Its claims: F1–F8 and SHIFT+F1–F8 can be assigned, the lower 8 "fader bank" buttons cannot be assigned, and on an X-Touch the key labelled SHIFT does Undo. https://forums.steinberg.net/t/assigning-mackie-mcu-function-buttons/133821
6. **Alesis MasterControl manual**, Cubase section (via search snippet only): set the footswitch to "User A", then assign it a function on Cubase's "Mackie Control" setup page. https://auto.manualsonline.com/manuals/mfg/alesis/mastercontrol.html?p=46
7. **Standard MCU protocol labels** (Mackie / Logic Control), as shown in orange in source 3 and in our own `m1/test/*.js`.
8. **Our tests on Cubase 11.0.41**: `docs/qa/M1-probe-part2.md`, `M1-probe-inserts.md`, `M1-probe-sends.md`, `M1-probe-fx-rename.md`, `M1-live-run-17.md`, `M1-live-run-31.md` and `M1-cubase11-acceptance.md`.

Could not be reached from this session: archive.steinberg.help (HTTP 403, where the v10.5/v11 HTML help lives), manualmachine.com and synthmanuals.com (blocked). The older Compatibility-mode tables (Cubase 4/5 "Mackie Control and Cubase") were therefore not read.

## Key fact: Cubase relabels the whole master section

With Cubase's MCU overlay in place, most master-section buttons do something different from their printed MCU label. Hardware without the overlay (X-Touch, QCon, our virtual MCU) sends the standard notes, so in Cubase:
- the key printed **SHIFT** (0x46) is **UNDO**, and the key printed **ENTER** (0x53) is Cubase's **SHIFT**;
- the key printed **CLICK** (0x59) is **ADD MARKER**, not the metronome. Cubase-mode MCU has no metronome button at all;
- the keys printed **TRIM / TOUCH / LATCH / GROUP** are SENDS / PROJECT / MIXER / MOTORS. Cubase mode has no Trim/Touch/Latch automation-mode buttons and no Nudge, Drop, Replace, Cancel or Enter functions;
- the key printed **GLOBAL VIEW** (0x33) is **EDIT** (Channel Settings).

Every "SHIFT +" below means hold **0x53** (Cubase SHIFT), not 0x46.

## Full note map (Note On, channel 1; velocity 127 = press, 0 = release)

| Note (hex) | MCU label | Cubase function (overlay name) | With SHIFT (0x53) | Notes |
|---|---|---|---|---|
| 0x00–0x07 | REC/RDY 1–8 | **REC**: toggle record-enable of strip n | ? (none documented) | Source 1 p.11. SIGNAL LED under it = meter activity. |
| 0x08–0x0F | SOLO 1–8 | **SOLO**: toggle solo; in Listen mode (see SHIFT+PROJECT), toggle **Listen** | ? | Rude Solo LED (note 0x73 out) lights while anything is soloed. |
| 0x10–0x17 | MUTE 1–8 | **MUTE**: toggle mute | ? | Unmute all = SHIFT+SOLO DEFEAT. |
| 0x18–0x1F | SELECT 1–8 | **SELECT**: select that channel (target of LAST, PLUG-INS, EQ, DYN, INSTRUMENT, EDIT) | ? | LED goes dark after banking even though the channel stays selected (p.11). |
| 0x20–0x27 | V-Select (V-Pot push) 1–8 | Mode-dependent push. In **PAN**: monitor on/off for that channel. In **EQ** (single page): push switches the knob Freq→Q (odd knobs) or toggles band on/off (even knobs) | – | Source 1 pp.12, 33; source 4. Push in other modes: ? |
| 0x28 | TRACK | **FIRST**: **Routing** for the 8 strips: P1 Output bus, P2 Monitor, P3 Input bus, P4 Input gain, P5 Input phase | **Direct Routing** (Nuendo only; in Cubase probably nothing or the same as FIRST ?) | Our test: routing pages. ✔ |
| 0x29 | SEND | **LAST**: **Sends of the selected channel**: V-Pot n = send slot n; P1 Level, P2 On/Off, P3 Pre/Post, P4 Bus destination | **Global sends**: one send slot across the 8 strips; each further SHIFT+LAST steps FX Send 1→8. P1 Level, P2 On/Off, P3 Pre, P4 Send pan, P5 Bus destination, P6 all sends on/off | Our test: sends. ✔ |
| 0x2A | PAN/SURROUND | **PAN**: P1 left-right pan, P2 front-rear pan, for the 8 strips; push = monitor | **Surround panner** parameters of the selected channel (paged) | ✔ |
| 0x2B | PLUG-IN | **PLUG-INS**: inserts of the selected channel ("IFX n"). P1: V-Pot1 = slot, V-Pot2 = on/off, V-Pot3 = choose plug-in ("No Effect" removes it). P2+: parameters of the chosen plug-in | **Quick Controls** (same as SHIFT+MASTER) | Our LCD: `IFX 1 On Compressor / Inserts Audio 01 Page:01/03`. ✔ |
| 0x2C | EQ | **EQ** of the selected channel, all on one page (4 bands × Freq/Gain; push for Q / on-off) | **EQ on two pages**: P1 Freq+Gain, P2 Q + band on/off | Source 1 p.33; source 4 (from 7.5 on). |
| 0x2D | INSTRUMENT | **DYN/FX/AUX**: **Channel Strip** modules of the selected audio channel. P1: V-Pot1 = category (Gate, Compressor, Tools, Saturation, Limiter), V-Pot2 = module on/off, V-Pot3 = module type ("Not Loaded"). P2+: module parameters | ? | Source 1 pp.33–35. The EQ module of the strip is under EQ, not here. |
| 0x2E / 0x2F | BANK ◀ / ▶ | **BANK**: move the 8-strip window by 8 (clamped at the end) | Move by **1** channel | Source 1 p.10. Source 4 (7.5) describes SHIFT toggling bank/channel steps; follow the 2014 doc. |
| 0x30 / 0x31 | CHANNEL ◀ / ▶ | **CHANNEL**: previous / next **page** of the current assignment | First / last page | Source 1 pp.15, 31. In Cubase mode these are page keys, **not** channel nudge. |
| 0x32 | FLIP | **FLIP**: swap faders and V-Pots (fine control of the current V-Pot parameter on the fader) | ? | |
| 0x33 | GLOBAL VIEW | **EDIT**: open/close the **Channel Settings** window of the selected channel | **Close the active window** (any window) | ⚠ Our test: SHIFT+EDIT closed the MixConsole, and on a second press opened "Save As" for an unsaved project (closing the Project window). ✔ |
| 0x34 | NAME/VALUE | **NAME/VALUE**: show values permanently instead of names | ? | ✔ |
| 0x35 | SMPTE/BEATS | **SMPTE/BEATS**: time display Timecode ↔ Bars+Beats (also changes the Transport Panel) | **Level meters** in the LCD on/off | LED notes 0x71 SMPTE, 0x72 BEATS. |
| 0x36–0x3D | F1–F8 | **F1–F8**: **User Commands** (unassigned by default) | **SHIFT+F1–F8**: 8 more User Commands | Source 1 p.46; source 5. See "User Commands". |
| 0x3E | MIDI TRACKS | **Fader bank 1**: apply MixConsole **Channel Visibility Configuration 1** (shown in the MixConsole too) | **All channels** | Our test: SHIFT+0x3E = all channels. ✔ |
| 0x3F | INPUTS | Visibility config 2 | **Audio** channels only | Strip-only filter, not reflected in the MixConsole. |
| 0x40 | AUDIO TRACKS | Visibility config 3 | **Groups** | |
| 0x41 | AUDIO INST | Visibility config 4 | **FX channels** | |
| 0x42 | AUX | Visibility config 5 | **Instrument** channels | |
| 0x43 | BUSSES | Visibility config 6 | **MIDI** channels | |
| 0x44 | OUTPUTS | Visibility config 7 | **I/O busses** (input + output busses) | Our test: LCD "Stereo Stereo". ✔ |
| 0x45 | USER | Visibility config 8 | **All channels** | Source 1 p.10. Not assignable as a User Command (source 5). |
| 0x46 | SHIFT | **UNDO** | **Edit History** dialog | ✔ Our test: UNDO 0x46. |
| 0x47 | OPTION | **REDO** | ? | |
| 0x48 | CONTROL | **SAVE**: File > Save | **Save New Version** | For an untitled project, Save opens the Save As dialog (expected, not tested ?). |
| 0x49 | ALT/CMD | **REVERT**: File > Revert (Cubase asks to confirm) | ? | A modal dialog; don't send from automation. |
| 0x4A | READ/OFF | **READ**: toggle automation Read (R) of the **selected** channel | Toggle Read on **all** channels | |
| 0x4B | WRITE | **WRITE**: toggle automation Write (W) of the selected channel | Toggle Write on all channels | There is no Trim/Touch/Latch button. The automation mode (Touch, Auto-Latch, etc.) is set in the Automation panel only. |
| 0x4C | TRIM | **SENDS**: **FX-channel inserts**, slot 1 of each FX channel ("FX n"). V-Pot1 = FX channel, V-Pot2 = on/off, V-Pot3 = load plug-in; P2+ = parameters | **Cue sends** (Control Room "FX Studio n"): P1 Level, P2 On/Off, P3 Pre, P4 Pan, P5 all on/off; repeat SHIFT+SENDS to step through cues 1–4 | The name misleads: this is **not** channel sends (that's LAST). Cue sends need Control Room (Pro). |
| 0x4D | TOUCH | **PROJECT**: bring the Project window to the front | **Toggle SOLO→Listen mode** for the SOLO keys (LED above PROJECT shows it) | Source 1 p.13. |
| 0x4E | LATCH | **MIXER**: open/close the MixConsole | **Deactivate Listen** on all channels | ✔ Our test: MIXER 0x4E. |
| 0x4F | GROUP | **MOTORS**: fader motors on/off (automation still plays back) | ? | ✔ |
| 0x50 | SAVE | **INSTRUMENT**: VST instrument of the **selected** channel (LED lit). P1: V-Pot2 = on/off; P2+ = instrument Quick-Control pages 1, 2… | **Global VST Instruments rack** (LED blinks): V-Pot1 = rack slot, V-Pot2 = on/off, V-Pot3 = **replace/load** instrument ("No VST Instrument") | ✔ |
| 0x51 | UNDO | **MASTER**: inserts of the **main output bus** ("MFX n"; LCD "Master FX"). V-Pot1 = slot, V-Pot2 = on/off, V-Pot3 = load ("No Effect"); P2+ = parameters | **Quick Controls** (LED blinks): VST QCs of the instrument with remote-control focus, otherwise the **Track Quick Controls** of the selected track | ✔ Our LCD: `MFX 1 No Effect / Master FX Page:01/01`. |
| 0x52 | CANCEL | **SOLO DEFEAT**: unsolo all | **Unmute all** | |
| 0x53 | ENTER | **SHIFT** (Cubase's modifier) | – | ✔ There is no "Enter" key in Cubase mode. Dialogs can't be confirmed from the MCU. |
| 0x54 | MARKER | **LEFT**: go to the left locator | **Set** the left locator at the cursor | |
| 0x55 | NUDGE | **RIGHT**: go to the right locator | **Set** the right locator at the cursor | No nudge in Cubase mode. |
| 0x56 | CYCLE | **CYCLE**: Transport Cycle on/off (LED) | ? | ⚠ Our run 31 toggled this, which turned **Cycle on in the project**. |
| 0x57 | DROP | **PUNCH**: **Auto Punch In** on/off (LED) | ? | ⚠ Same: run 31 toggled Punch In. No Drop/Replace. |
| 0x58 | REPLACE | **PREVIOUS**: go to previous marker | ? | |
| 0x59 | CLICK | **ADD**: **Add Marker** at the project cursor | ? | ✔ Explains our finding "0x59 does not toggle the metronome". ⚠ Our presses may have added **markers** to the test project. There is no metronome key in Cubase mode, so use a key command via F-key or MIDI Remote. |
| 0x5A | SOLO | **NEXT**: go to next marker | ? | |
| 0x5B | REWIND | Rewind | Go to **project start** | |
| 0x5C | FAST FWD | Fast forward | Go to **project end** | |
| 0x5D | STOP | Stop; pressing again returns to the previous start position | ? | |
| 0x5E | PLAY | Start | ? | |
| 0x5F | RECORD | Record on/off (Stop also stops recording) | ? | "Relay Click" option = audible relay on transport keys. |
| 0x60 / 0x61 | ▲ / ▼ (cursor) | Same as the computer's **Up/Down arrow keys** (Project: previous/next track) | ? | Acts on the focused window. |
| 0x62 / 0x63 | ◀ / ▶ (cursor) | **Left/Right arrow keys** (MixConsole: previous/next channel) | ? | |
| 0x64 | ZOOM | **ZOOM** mode on/off (LED). While on: ▶ zoom in, ◀ zoom out, ▼ zoom in vertically, ▲ zoom out vertically | ? | Source 1 p.52. |
| 0x65 | SCRUB | **Jog** mode on/off (LED). Off: wheel moves the cursor; on: wheel jogs with audio | ? | |
| 0x66 / 0x67 | User Switch A / B (footswitch jacks) | Footswitch User Commands (unassigned by default) ? | – | Source 1 p.46 ("optional foot pedals"); source 6 ("User A"). Exact names in the Cubase 11 list: ? |
| 0x68–0x6F, 0x70 | Fader touch 1–8, master | Touch → motor override; with **Enable Auto Select**, touching selects the channel | – | Notes in (vel 127/0). |
| 0x71 / 0x72 | SMPTE / BEATS LED | Output only (time-display mode) | – | |
| 0x73 | Rude Solo LED | Output only (any solo active) | – | |

Other messages (standard MCU, confirmed for Cubase by source 3 and our probes):
- **Faders**: pitch bend on MIDI channels 1–8 (strips) and 9 (master fader, which controls the main output level).
- **V-Pots**: CC 0x10–0x17 (relative) on channel 1. **LED rings** come back as CC 0x30–0x37 (our probes saw "48"–"55").
- **Jog wheel**: CC 0x3C. Timecode display: CC 0x40–0x49. Assignment 2-digit display: CC 0x4A/0x4B. LCD: SysEx `F0 00 00 66 14 12 <offset> <ascii…> F7`.

## Assignment modes and their V-Pot pages

How it works in general (source 1 pp.15, 31): press a mode key, then **CHANNEL ◀/▶** (0x30/0x31) to change page, **SHIFT+CHANNEL** to jump to the first or last page, and turn a V-Pot to edit. A value shows for a few seconds; NAME/VALUE makes values stay. FLIP moves the V-Pot parameter onto the fader.

Two layouts, by type of mode:
- **"Strip" modes** show one parameter per strip, across the 8 banked channels: PAN, FIRST, SHIFT+LAST, SHIFT+SENDS.
- **"Selected-channel" modes** spread the selected channel's parameters across the 8 V-Pots: LAST, PLUG-INS, EQ, DYN/FX/AUX, INSTRUMENT, MASTER, SENDS. In the "slot" modes, **Page 01 is the slot browser** (V-Pot1 slot, V-Pot2 on/off, V-Pot3 choose or load). Page 02+ holds the parameters, in the order the plug-in's **Remote Control Editor** layout defines (Cubase 11 manual p.765: right-click the plug-in panel > Remote Control Editor).

| Mode (key) | Scope | Page 1 | Page 2 | Page 3 | Page 4 | Page 5 | Page 6+ |
|---|---|---|---|---|---|---|---|
| PAN (0x2A) | 8 strips | L-R pan | Front-rear pan | – | – | – | – |
| SHIFT+PAN | selected ch. | surround panner params (paged) | … | | | | |
| FIRST (0x28) "Routing" | 8 strips (audio) | Output bus | Monitor | Input bus | Input gain | Input phase | – |
| SHIFT+FIRST | 8 strips | Direct Routing slot 1 (Nuendo) | slots 2–8 | … | | | P9 summing mode (Nuendo) |
| LAST (0x29) "Sends" | selected ch., V-Pot n = send n | Level | On/Off | Pre/Post | Bus destination | – | – |
| SHIFT+LAST (×n = send n) | 8 strips, one send slot | Level | On/Off | Pre | Pan | Bus destination | P6 all sends on/off |
| SENDS (0x4C) "FX channel inserts" | FX channels, insert slot 1 | V1 FX channel, V2 on/off, V3 plug-in | params… | | | | |
| SHIFT+SENDS (×n = cue n) | 8 strips, one cue send | Level | On/Off | Pre | Pan | all cues on/off | – |
| PLUG-INS (0x2B) | selected ch. inserts "IFX n" | V1 slot, V2 on/off, V3 plug-in | params… | | | | |
| SHIFT+PLUG-INS / SHIFT+MASTER | Quick Controls | 8 QCs (VST QC with remote focus, else Track QC) | | | | | |
| EQ (0x2C) | selected ch. | 4 bands × (Freq, Gain); push = Q / band on | – | | | | |
| SHIFT+EQ | selected ch. | Freq + Gain per band | Q + band on/off | | | | |
| DYN/FX/AUX (0x2D) | selected ch. channel strip | V1 category (Gate/Comp/Tools/Sat/Limiter), V2 on/off, V3 module | module params… | | | | |
| INSTRUMENT (0x50) | selected ch.'s VSTi | V2 on/off (slot/channel name shown) | instrument QC page 1 | QC page 2 | … | | |
| SHIFT+INSTRUMENT | VST Instruments rack | V1 slot, V2 on/off, V3 replace instrument | QC pages… | | | | |
| MASTER (0x51) | main output inserts "MFX n" | V1 slot, V2 on/off, V3 plug-in | params… | | | | |

Notes:
- With extenders, a selected-channel page fills the V-Pots of all units, left to right (source 1 p.7).
- The SENDS-key page is the only MCU route to an FX channel's plug-in. It reaches **only insert slot 1**. For slots 2–8, select the FX channel and use PLUG-INS.
- The user's labels map to Cubase as follows: "Track/Routing" = FIRST, "Send" = LAST, "Instrument" (MCU 0x2D) = DYN/FX/AUX = Channel Strip, "Global View" (0x33) = EDIT. Cubase's own INSTRUMENT and MASTER keys are 0x50 and 0x51.

## User Commands (assignable buttons)

From sources 1, 2, 5 and 6:
- **Where**: Studio > Studio Setup > (Devices list) **Mackie Control**. The page has MIDI Input, MIDI Output and a **User Commands** table with columns **Button | Category | Command**, plus **Smart Switch Delay** and **Enable Auto Select** (manual p.759). It also has **Relay Click** (source 1 p.46) and the **device mode** (Cubase/Nuendo vs Compatibility, source 1 p.6; whether the Cubase 11 page still shows the mode is unconfirmed ?). Reset is at the bottom.
- **What can be assigned**: "any Cubase command to which a key command can be assigned" (manual p.759). Category = the Key Commands dialog categories (e.g. *Add Track*, *Project*, *Transport*, *Edit*, *Devices*, *Macro* ?). Command = an item in that category. Then press **Apply**. Key-command **Macros** appear as a category, so one MCU key can run a macro (? not tested here).
- **Which buttons**: **F1–F8** (0x36–0x3D) and **SHIFT+F1–F8** (16 slots). Source 1 also names the **optional foot pedals**, which the MCU sends as notes 0x66/0x67 and other manuals call "User A" / "User B" (?). The 8 fader-bank keys (0x3E–0x45) and the rest of the master section are **not** assignable; they keep their fixed Cubase function (source 5).
- **Storage**: our run 7 found the assignments in `%APPDATA%\Steinberg\Cubase 11_64\Defaults.xml`, together with the Mackie Control device entry.
- **Our setup today** (`m1/README.he.md`): F1 Add Track/Audio, F2 Instrument, F3 MIDI, F4 Group Channel, F5 FX Channel, F6 Project/Remove Selected Tracks, F7 Duplicate Tracks.
- **Free slots that would help**: F8 and SHIFT+F1–F8. Useful commands to put there include the metronome toggle (no MCU key for it; exact command name in Key Commands ?), Edit Channel Settings and Rename (our fx-rename probe found both without a key). A SHIFT+Fn assignment needs **0x53** held. A device whose "SHIFT" key sends 0x46 will instead fire UNDO; source 5 reports SHIFT+F failing on an X-Touch, most likely for this reason.

## How this compares with our Cubase 11.0.41 tests

Everything we found matches the overlay map: 0x28 FIRST = routing, 0x29 LAST = sends, 0x2A PAN, 0x2B PLUG-INS, 0x33 EDIT = Channel Settings, 0x34 NAME/VALUE, SHIFT+0x3E = all channels, SHIFT+0x44 = I/O busses, 0x46 UNDO, 0x4E MIXER, 0x4F MOTORS, 0x50 INSTRUMENT, 0x51 MASTER, 0x53 SHIFT.

The "0x59 Click doesn't toggle the metronome" finding has an explanation: in Cubase mode 0x59 is **ADD (marker)**. The LEDs on 0x56/0x57 in run 31 were **Cycle** and **Auto Punch In** really switching on in the project.

Not documented by any source (?): SHIFT combinations with REC/SOLO/MUTE/SELECT, FLIP, NAME/VALUE, REDO, REVERT, MOTORS, CYCLE, PUNCH, markers, PLAY/STOP/RECORD, cursor keys, ZOOM and SCRUB; and V-Pot push in modes other than PAN and EQ.

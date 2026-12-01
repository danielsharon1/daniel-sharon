# Cubase 11 Pro (Windows): Key Commands Reference

Research date: 2026-12-01. Scope: every command in the Cubase Pro 11 **Edit > Key Commands** dialog that the sources list, grouped by dialog category, with the **default Windows key** where one exists.

## Sources

| Tag | Source | What it provides |
|---|---|---|
| **O11** | Steinberg, *Cubase Pro 11.0.0 Operation Manual* (en), chapter "Key Commands" > "Default Key Commands", pp. 1128-1141. PDF: https://www.steinberg.help/api/khub/documents/NFeug4Ad_JVreC8buhb9tw/content (listed in the steinberg.help document catalogue as `Cubase_Pro_11_Operation_Manual_en.pdf`; the old URL https://archive.steinberg.help/cubase_pro/v11/en/Cubase_Pro_11_Operation_Manual_en.pdf returned HTTP 403 to scripted requests) | Authoritative list of **all commands that have a default key** in Cubase Pro 11.0.0 (244 rows here). The manual lists *only* commands with defaults. |
| **W** | Steinberg Forum community wiki "[WIKI] All Key Commands in Cubase 11.0.41" (user ggmanestraki and others, 2021-2022): https://forums.steinberg.net/t/wiki-all-key-commands-in-cubase-11-0-41/751219 (raw: https://forums.steinberg.net/raw/751219) | Near-complete list of the commands in the Cubase Pro 11.0.41 Key Commands dialog, including the ones **without** a default key, with a default-key column and a short description. The descriptions in the Notes column are shortened from this wiki. |
| C14 | Steinberg, *Cubase Pro 14 Help*, "Default Key Commands": https://www.steinberg.help/r/cubase-pro/14.0/en/cubase_nuendo/topics/key_commands/key_commands_default_c.html | Used only to check misprints in the 11 PDF and for the "Later-version differences" section. |
| XML | Forum threads and open-source tools that read or write `Key Commands.xml` (links in the XML section) | File location and XML format. |

## How to read the tables

* **Default key (Windows)**: Windows notation (`Ctrl`, `Alt`, `Shift`). The manual writes `Ctrl/Cmd` and `Alt/Opt`; on Windows these are `Ctrl` and `Alt`. `Num x` = numeric-keypad key. In Steinberg's notation, `Return` is the main Enter key and `Enter` is the numeric-keypad Enter key. `A / B` means both keys are assigned by default.
* Blank = no default key. A blank row comes from the wiki, and the official list (which covers only commands with defaults) does not list it either, so "no default" agrees in both sources.
* `(W)` after a key = the key comes **only** from the community wiki and is **not** in the official default list. Treat it as unverified (`?`). There are 6 such rows.
* **Notes** starts with the source tag (`O11`: key confirmed by the official 11 manual; `W`: row from the wiki only). After that come any discrepancies, then `--` and a short description from the wiki.
* Category names are the ones shown in the Key Commands dialog, as listed by the wiki. The wiki's "Edit Part One" and "Edit" posts are merged into **Edit**. "Devices (Studio)" is shown as **Devices**. The wiki's "Process Project Logical Preset" is shown as **Process Project Logical Editor**, which is its internal XML category name.

## Counts

* **1,410 command rows** in 62 categories. Some wiki rows group a numbered series into one row, e.g. "Trigger Arranger Event 1-20" and "Visibility Configuration 1-8". The dynamic categories (Macro, Process Plug-in, Process Logical Preset, Process Project Logical Editor, Preset) contain one command per user macro, plug-in or preset, and are shown here as a single placeholder row.
* **250 rows have a default key**: 244 are confirmed by the official Cubase Pro 11 manual and 6 are wiki-only `(W)`.

## Caveats

1. **The wiki is not an official source.** Its command names are copied from Cubase 11.0.41, which is later than the manual's 11.0.0. It may miss commands: for example, it has no "To Marker 1-9" rows, which were added here from the manual. The wiki author notes that the score categories are incomplete and that the **Macro** category is "not covered". This file cannot guarantee that every command in the dialog is listed. Exporting the real `Key Commands.xml` from a Cubase 11 install is the ground truth, because that file lists every command (see below).
2. **Misprints in the official 11.0 PDF**, corrected here:
   * Devices > Video Player is printed as `Alt/Opt-F3` and VST Instruments as `Alt/Opt-K`. Both values were copied from the rows above them. The correct defaults are `F8` and `F11` (wiki 11.0.41 and Cubase 14 docs).
   * Transport > MIDI Retrospective Record: Insert from All MIDI Inputs is printed as `Shift - Num - -*`. The correct key is `Shift+Num *` (wiki).
3. **Wiki-only keys that the official list does not have**: Edit Channel Settings `Alt+Shift+E`, Monitor `Ctrl+Alt+M`, Focus > Confirm `Alt+Return`, Increment/Decrement Event Volume `Ctrl+=` / `Ctrl+-`, and Visibility Configuration 1-4 `Ctrl+Alt+1-4`. These may be real defaults that the manual omits, or entries from the wiki author's own setup. Verify them before relying on them. (Cubase 14 documents Focus > Confirm as `Alt+Shift+Space`.)
4. **The wiki omits keys for two official defaults**: Edit > Invert Selection (`Ctrl+Alt+I`) and MixConsole History > Undo MixConsole Step (`Alt+Z`). The official keys are used here.
5. The wiki's "Removed from 11" **Text Size** category (24/36/48/60/72/84/120/144 pt) is excluded: its author could not find those commands in the Cubase 11 dialog.
6. **On-Screen Keyboard.** When the On-Screen Keyboard is open, most key commands are blocked. The manual lists these exceptions: Ctrl+S, Num \*, Space, Num 1, Delete/Backspace, Num /, F2 and Alt+K.
7. Display names (and their localized versions) differ from the **internal English names stored in `Key Commands.xml`**. See the XML section.

## Category index

Add Track, Analyze, Arranger, Audio, Audio Alignment, Audio Export, Automation, Beat Designer, Channel & Track Visibility, Channel Settings, Chords, Control Room, Devices, Direct Offline Processing, Edit, Editors, Export, File, Focus, HeadTracking, Hitpoints, Hub, Import, Inspector, Marker, Media, MediaInspector, MediaList, MIDI, MixConsole History, MixConsole Snapshots, Mixer, Navigate, Note Expression, Nudge, Preferences, Preset, Process, Process Logical Preset, Process Plug-in, Process Project Logical Editor, Project, Quantize Category, Render in Place, Sample Editor, Score Align Elements, Score Functions, Score Meter Scale, Score Symbol Editor, Score Symbol Palettes, Scores, Scores Statusbar, Set Insert Length, Tool, Track Versions, Transport, Video, VRPlayerRemote, Window Zones, Windows, Workspaces, Zoom. The **Macro** category is not tabulated: it holds one entry per user macro.

## Key command tables

### Add Track

| Command | Default key (Windows) | Notes |
|---|---|---|
| Add Track… | T | O11 -- Opens a window, from which you can add new tracks of all types. |
| Audio |  | W -- Opens a window, in which the user configures the audio track(s) before creating them. |
| Audio Mono |  | W -- Adds an audio mono track, without further user input. |
| Chord |  | W -- Adds a Chord Track, without further user input. |
| Folder |  | W -- Opens a window, in which the user can name the folder before creating it. |
| FX Channel |  | W -- Opens a window, in which the user configures the effects track(s) before creating them. |
| Group |  | W -- Opens a window, in which the user configures the group track(s) before creating them. |
| Instrument |  | W -- Opens a window, in which the user configures the instrument track(s) before creating them. |
| Marker |  | W -- Opens a window, in which the user names the marker track(s) before creating them. |
| MIDI |  | W -- Opens a window, in which the user names the MIDI track(s) before creating them. |
| Ruler |  | W -- Opens a window, in which the user names the Ruler track(s) before creating them. |
| Sampler |  | W -- Opens a window, in which the user names the Sampler track(s) before creating them. |
| Signature |  | W -- Adds a Signature track, without further user input. |
| Tempo |  | W -- Adds a Tempo track, without further user input. |
| Transpose |  | W -- Adds a Transpose track, without further user input. |
| Using Track Preset… |  | W -- Opens a window, in which the user chooses the preset upon which the created will be based. |
| VCA Fader |  | W -- Opens a window, in which the user names the VCA Fader track(s) before creating them. |
| Video |  | W -- Adds a Video track, without further user input. |

### Analyze

| Command | Default key (Windows) | Notes |
|---|---|---|
| Spectrum Analyzer |  | W -- Brings up a Spectrum Analyzer window, when inside the Sample Editor (audio editor), or when an Audio Event... |
| Statistics |  | W -- Brings up a Statistics window, when inside the Sample Editor (audio editor), or when an Audio Event is sele... |

### Arranger

| Command | Default key (Windows) | Notes |
|---|---|---|
| Activate |  | W -- Activates Arranger Mode. |
| First Repeat |  | W -- Returns to the first repeat of the current arranger chain step. |
| Last Repeat |  | W -- Skips to the last repeat of the current arranger chain step. |
| Next Chain Step |  | W -- Skips to the next step of the arranger chain. |
| Previous Chain Step |  | W -- Skips to the previous step of the arranger chain. |
| Trigger Arranger Event 1-20 |  | W -- Triggers the corresponding arranger event. |

### Audio

| Command | Default key (Windows) | Notes |
|---|---|---|
| Adjust Fades to Range | A | O11 -- Adjusts the Fades of the event to the limits of the range. |
| Auto-Grid | Shift+Q | O11 -- In Sample Editor, under Definition, there exists Auto Adjust. |
| Crossfade | X | O11 -- Creates a crossfade between two audio events. |
| Decrement Event Volume | Ctrl+- (W) | W; community wiki only; not in the official default list, verify -- Lowers volume of the selected event by 1 dB. |
| Increment Event Volume | Ctrl+= (W) | W; community wiki only; not in the official default list, verify -- Raises volume of the selected event by 1 dB. |
| Bounce Selection |  | W -- Bounces Selection. |
| Close Gaps |  | W -- Time stretches the selected event so that it extends up to the next event. |
| Close Gaps (Crossfade) |  | W -- Not exactly sure. |
| Constrain Delay Compensation |  | W -- Deactivates latency-inducing plugins. |
| Convert Tracks: Mono to Multi-Channel |  | W -- Brings up a window from which the user can convert tracks from mono to other multi-channel configurations. |
| Convert Tracks: Multi-Channel to Mono |  | W -- Brings up a window from which the user can convert tracks from multi-channel configurations to mono tracks. |
| Create Sampler Track |  | W -- Having selected an audio event, hitting the key command creates a sampler track with the selected event loa... |
| Decrement Fade-In Length |  | W -- Moves fade in anchor to the left, in steps relatively proportional to the grid setting. |
| Decrement Fade-Out Length |  | W -- Moves fade out anchor to the right, in steps relatively proportional to the grid setting. |
| Delete Overlaps |  | W -- When two or more events overlap, this command deletes what’s underneath the overlapping area. |
| Detect Silence |  | W -- Brings up the detect silence window, where we can easily chop up an event stripping silence in between prog... |
| Disable/Enable Track |  | W -- As it says. |
| Dissolve Part |  | W -- When you select 4 audio events and glue them together, you get a part. |
| Event or Range as Region |  | W -- Creates Regions (available in the Sample Editor), from a selection of events, or a range. |
| Events from Regions |  | W -- When you have regions, and adjust their ranges, you can then select the original events (wherein the region... |
| Events to Part |  | W -- Makes a selection of events into a Part. |
| Fade In to Cursor |  | W -- When you have an audio event selected, this command will apply a fade-in that finishes at the position of t... |
| Fade Out to Cursor |  | W -- When you have an audio event selected, this command will apply a fade-out that starts at the position of th... |
| Find Selected in Pool |  | W -- As it says. |
| Generate Harmony Voices… |  | W -- Auto-creates harmony voices. |
| Increment Fade-In Length |  | W -- Moves fade in anchor to the right, in steps relatively proportional to the grid setting. |
| Increment Fade-Out Length |  | W -- Moves fade out anchor to the left, in steps relatively proportional to the grid setting. |
| Invert Phase On/Off |  | W -- Flips the polarity of the selected event. |
| Minimize File |  | W -- In pool, you can use this command to minimize the audio file to what the event shows. |
| Open Fade Editors |  | W -- When you have an event that has fades applied to it, issuing the command will bring up the fade editors. |
| Remove Extension from Selected Events |  | W -- Not sure. |
| Remove Fades |  | W -- Removes fades from selected events |
| Remove Volume Curve |  | W -- If you take your draw tool and draw on an event, you get a volume curve (or envelope). |
| Set Definition From Tempo |  | W -- Brings up the Set Definition From Tempo window, in which you can apply the current Tempo to the event in th... |
| Set Tempo From Event |  | W -- Sets the global (project) tempo from a selected event. |
| Snap Point to Cursor |  | W -- Issuing the command will move the Snap Point of the Event to where the project cursor currently is. |
| Stretch to Project Tempo |  | W -- Stretches event to project Tempo |
| To Origin |  | W -- Moves event to Origin Note: Origin Time for the audio file can be found in the Pool window. |
| Update Origin |  | W -- Updates the event’s Origin Time after you have moved it. |

### Audio Alignment

| Command | Default key (Windows) | Notes |
|---|---|---|
| Add Selection as Alignment Reference |  | W -- Uses the selected event as Alignment Reference. |
| Add Selection as Alignment Target |  | W -- Uses the selected event(s) as Alignment Target(s). |
| Align Audio |  | W -- Performs the actual Alignment, after the reference and targets have been set. |
| Open Audio Alignment Panel |  | W -- Opens and closes the Audio Alignment Panel. |
| Remove Alignment Reference |  | W -- If an alignment reference has already been assigned, you can remove it with this command. |
| Remove All Alignment Targets |  | W -- If alignment targets have already been assigned, you can remove all of them at once with this command. |

### Audio Export

| Command | Default key (Windows) | Notes |
|---|---|---|
| Increase Counter Start Value |  | W -- In Export Audio Mixdown, you can apply naming schemes. |
| Perform Audio Export |  | W -- Presses the button Export Audio, when the Export Audio Mixdown window is open. |
| Reset Counter Start Value |  | W -- In Export Audio Mixdown, you can apply naming schemes. |
| Sync Channel Selection with MixConsole |  | W -- Select some channels in your MixConsole. |

### Automation

| Command | Default key (Windows) | Notes |
|---|---|---|
| Open Panel | F6 | O11 -- Brings up the Automation Panel |
| Read Automation for All Tracks On/Off | Alt+R | O11 -- Global enable/disable read button for all Track Automation. |
| Write Automation for All Tracks On/Off | Alt+W | O11 -- Disables automation write for all tracks. |
| Automation Mode – Auto-Latch |  | W -- Switches to Auto-Latch mode |
| Automation Mode – Cross-Over |  | W -- Switches to Cross-Over mode |
| Automation Mode – Touch |  | W -- Switches to Touch mode |
| Automation Mode – Trim |  | W -- Activates/Deactivates Trim mode |
| Delete All Automation in Project |  | W -- What it says |
| Delete Automation in Range |  | W -- What it says |
| Delete Automation of Selected Tracks |  | W -- What it says |
| Fill Gaps |  | W -- Cycles through Enable, Lock, Disable of the “Fill Gaps” button of the Automation Panel. |
| Fill Gaps on Selected Tracks |  | W -- THIS is the key command that fills gaps between automation segments. |
| Fill Gaps with Current Value (Selected Tracks) |  | W -- This key command instantly fills gaps between automation segments on all selected tracks with the Current V... |
| Fill Loop |  | W -- Cycles between On/Lock/Disable for the “Fill” button of the Automation Panel. |
| Fill To End |  | W -- Cycles between On/Lock/Disable for the “To End” button of the Automation Panel. |
| Fill To Punch |  | W -- Cycles between On/Lock/Disable for the “To Punch” button of the Automation Panel. |
| Fill To Start |  | W -- Cycles between On/Lock/Disable for the “To Start” button of the Automation Panel. |
| Freeze All Trim Automation in Project |  | W -- This is like flatten processing for automation. |
| Freeze Trim Automation of Selected Tracks |  | W -- This is like flatten processing for automation. |
| Hide All Automation |  | W -- Hides all automation lanes. |
| Hide Automation |  | W -- Hides automation lanes of the selected track(s). |
| Next Automation Mode |  | W -- Cycles through Touch, Auto-Latch, Crossover modes. |
| Punch Out of Latch Automation |  | W -- When in Auto-Latch Mode, you can manually punch out of the automation pass with this command. |
| Read Automation for Selected Tracks On/Off |  | W -- What it says. |
| Show All EQ Automation |  | W -- This key command shows EQ automation lanes for all tracks, and cycles through the 4 bands. |
| Show All Insert Automation |  | W -- This key command shows Insert automation lanes for all tracks, and cycles through the insert plugins’ param... |
| Show All Pan Automation |  | W -- This key command shows Pan automation lanes for all tracks, and cycles through the two channel pans, and th... |
| Show All Send Automation |  | W -- This key command shows Sends automation lanes for all tracks, and cycles through the eight sends. |
| Show All Used Automation |  | W -- This key command shows all used automation lanes for all tracks. |
| Show All Volume Automation |  | W -- This key command show Volume automation lanes for all tracks. |
| Show All – Used Only |  | W -- This key command toggles the Used Only option at the bottom right of the Automation Panel. |
| Show Automation |  | W -- This key command expands the automation lanes of the selected tracks. |
| Show Used Automation (Selected Tracks) |  | W -- This key command shows all of the selected track’s (or tracks’) automation lanes that contain data. |
| Suspend Reading All |  | W -- This toggle key command will turn automation read on and off. |
| Suspend Reading Dynamics, EQ, Inserts, Mute, Others, Pan, Sends, Volume |  | W -- These 8 commands suspend read of the corresponding automation data |
| Suspend Reading/Writing All |  | W -- What it says. |
| Suspend Writing All |  | W -- What it says. |
| Suspend Writing Dynamics, EQ, Inserts, Mute, Others, Pan, Sends, Volume |  | W -- These 8 commands suspend write to the corresponding automation data. |
| Use Virgin Territories |  | W -- Toggles the usage of Virgin Territories on and off. |
| Write Automation for Selected Tracks On/Off |  | W -- Disables automation write for the selected track(s). |

### Beat Designer

| Command | Default key (Windows) | Notes |
|---|---|---|
| Fill Loop with Pattern |  | W -- If you have a pattern ready in the Beat Designer, this command will paste the pattern to the midi track ove... |
| Insert Pattern at Cursor |  | W -- As it says. |
| Insert Pattern at Left Locator |  | W -- As it says. |
| Insert Subbank at Cursor |  | W -- Those button labels called “1”, “2”, “3” and “4” over the piano keys are subbanks. |
| Insert Subbank at Left Locator |  | W -- Those button labels called “1”, “2”, “3” and “4” over the piano keys are subbanks. |

### Channel & Track Visibility

| Command | Default key (Windows) | Notes |
|---|---|---|
| Visibility Configuration 1-8 | Ctrl+Alt+1 ... Ctrl+Alt+4 (configs 1-4 only) (W) | W; community wiki only; not in the official default list, verify -- Instantly recalls the configuration with the corresponding number from 1 to 8. |
| Agents: Hide Muted Tracks |  | W -- Hides muted tracks. |
| Agents: Hide Selected Channels/Tracks |  | W -- As it says. |
| Agents: Redo Visibility Change |  | W -- As it says. |
| Agents: Show All Channels/Tracks |  | W -- As it says. |
| Agents: Show Channels that are Connected to the First Selected Channel |  | W -- Shows all the channels that are connected to the first selected channel. |
| Agents: Show Channels/Tracks with Data |  | W -- As it says. |
| Agents: Show Channels/Tracks with Data at the Cursor Position |  | W -- As it says. |
| Agents: Show Channels/Tracks with Data between the Locators |  | W -- As it says. |
| Agents: Show Only Selected Channels/Tracks |  | W -- As it says. |
| Agents: Show Tracks with Selected Events |  | W -- As it says. |
| Agents: Undo Visibility Change |  | W -- As it says. |
| Create Visibility Configuration |  | W -- Creates a new visibility Configuration. |
| Sync Visibility of Project and MixConsole: On/Off |  | W -- This command will switch on and off the synchronization between the visibility of the Project window and th... |
| Update Visibility Configuration |  | W -- This command will “save”, and overwrite your currently selected visibility configuration. |

### Channel Settings

| Command | Default key (Windows) | Notes |
|---|---|---|
| Show/Hide Direct Routing |  | W -- As it says. |
| Show/Hide Output Chain |  | W -- As it says. |

### Chords

| Command | Default key (Windows) | Notes |
|---|---|---|
| Show/Hide Chord Pads | Ctrl+Shift+C | O11 -- This command will show/hide the Chord Pads section in the Lower Zone |
| Assign Voices to Notes |  | W -- When you select a chord, this command will assign voices to the notes, depending on the number of voices. |
| Chord Editing - Add to Chord Track |  | W -- When you select a chord, this command will create a Chord Track (if it doesn’t exist yet) and add the chord... |
| Chord Editing - Drop 2 |  | W -- When you select a chord and give this command, the note second from the top will be transposed one octave d... |
| Chord Editing - Drop 2 and 4 |  | W -- When you select a chord and give this command, the note second from the top, and the note fourth from the t... |
| Chord Editing - Drop 3 |  | W -- When you select a chord and give this command, the note third from the top will be transposed one octave down. |
| Chord Editing - Inversions: Move Down |  | W -- When you select a chord and give this command, the top note will be transposed one octave down. |
| Chord Editing - Inversions: Move Up |  | W -- When you select a chord and give this command, the bottom note will be transposed one octave up. |
| Chord Editing - Match with Chord Track |  | W -- When you select a chord and give this command, it will be transformed to match the voicing shown at the Cho... |
| Chord Pads Setup… |  | W -- Brings up the Chord Pads setup window. |
| Chords to MIDI |  | W -- When you have a track selected (Instrument, MIDI), giving this command will realize the chord track. |
| Create Chord Symbols |  | W -- This command will detect the chords of the selected tracks, and insert them to the Chord Track. |
| Map to Chord Track |  | W -- This command will match a selection of parts or events to the Chord Track. |
| Set up Musical scales... |  | W -- Brings up the Musical Scale Setup window, in which we can set up new scales and modify existing ones. |

### Control Room

| Command | Default key (Windows) | Notes |
|---|---|---|
| AFL/PFL |  | W -- This command will switch AFL/PFL for the “Main” LISTEN. |
| Click On/Off |  | W -- This command will switch the metronome’s click On/Off for the “Main”. |
| Control Room On/Off |  | W -- Activates/Deactivates the “Main” Channel of the Control Room. |
| Cue 1 On/Off |  | W -- Activates/Deactivates Cue 1 |
| Cue 2 On/Off |  | W -- Activates/Deactivates Cue 2 |
| Cue 3 On/Off |  | W -- Activates/Deactivates Cue 3 |
| Cue 4 On/Off |  | W -- Activates/Deactivates Cue 4 |
| Deactivate All Listen States |  | W -- If you have many channels in Listen mode in your mixconole, this command will deactivate Listen on all of t... |
| Dim Signal On/Off |  | W -- Enables the dimming of signal for the “Main” section. |
| Enable/Disable Listen for Output (LE) |  | W -- Enables/Disables Listen in the “Main” section |
| Phones Channel On/Off |  | W -- What it says. |
| Reference Level On/Off |  | W -- What it says. |
| Select Control Room Source |  | W -- This command will cycle the “Main” section’s sources, from Monitor Mix 1... |
| Select Downmix Preset 1 |  | W -- What it says. |
| Select Downmix Preset 2 |  | W -- What it says. |
| Select Downmix Preset 3 |  | W -- What it says. |
| Select Downmix Preset 4 |  | W -- What it says. |
| Select Monitor 1 |  | W -- What it says. |
| Select Monitor 2 |  | W -- What it says. |
| Select Monitor 3 |  | W -- What it says. |
| Select Monitor 4 |  | W -- What it says. |
| Select Next Downmix Preset |  | W -- What it says. |
| Select Next Monitor |  | W -- What it says. |
| Speaker Solo: Cancel |  | W -- What it says. |
| Speaker Solo: Center |  | W -- What it says. |
| Speaker Solo: Front |  | W -- What it says. |
| Speaker Solo: Left |  | W -- What it says. |
| Speaker Solo: Left - Right |  | W -- What it says. |
| Speaker Solo: Left of Center |  | W -- What it says. |
| Speaker Solo: LFE |  | W -- What it says. |
| Speaker Solo: Rear |  | W -- What it says. |
| Speaker Solo: Rear to Front |  | W -- What it says. |
| Speaker Solo: Right |  | W -- What it says. |
| Speaker Solo: Right of Center |  | W -- What it says. |
| Speaker Solo: Side |  | W -- What it says. |
| Speaker Solo: Side Left |  | W -- What it says. |
| Speaker Solo: Side Right |  | W -- What it says. |
| Speaker Solo: Solo to Center |  | W -- What it says. |
| Speaker Solo: Surround Left |  | W -- What it says. |
| Speaker Solo: Surround Right |  | W -- What it says. |
| Speaker Solo: Top Side Left |  | W -- What it says. |
| Speaker Solo: Top Side Right |  | W -- What it says. |
| Talkbalk On/Off |  | W -- What it says. |

### Devices

| Command | Default key (Windows) | Notes |
|---|---|---|
| Audio Connections | F4 | O11 -- This commands opens the Audio Connections window. |
| Audio Performance | F12 | O11 -- Brings up the Audio Performance window |
| MixConsole | F3 | O11 -- Brings up the MixConsole |
| MixConsole in Project Window | Alt+F3 | O11 -- Brings up the Lower Zone Mixconsole, in the project window |
| On-Screen Keyboard | Alt+K | O11 -- Brings up a small on-screen piano keyboard. |
| Video Player | F8 | O11; The 11.0 PDF misprints this row as Alt+F3 (copied from the row above); F8 per the 11.0.41 wiki and the Cubase 14 docs -- Brings up the Video Player |
| VST Instruments | F11 | O11; The 11.0 PDF misprints this row as Alt+K; F11 per the 11.0.41 wiki and the Cubase 14 docs -- Brings up the VST Instruments Rack |
| Control Room |  | W -- Brings up the Control Room in a floating window. |
| Generic Remote |  | W -- Brings up the Generic Remote Panel, from where we can manually change banks. |
| Mackie Control |  | W -- Brings up the Mackie Control Panel, from where we can choose between Cubase and Compatibility modes. |
| Max. Record Time |  | W -- Brings up a window, in which the maximum recording time is displayed in big numbers. |
| MIDI Device Manager |  | W -- Brings up the MIDI Device manager. |
| MixConsole 2 |  | W -- Brings up MixConsole number 2 |
| MixConsole 3 |  | W -- Brings up MixConsole number 3 |
| MMC Master Panel |  | W -- Brings up the MMC panel |
| Show Panel |  | W -- Brings up a side panel which contains shortcuts for most of the devices in the Studio menu |
| System Component Information |  | W -- Brings up a panel which lists Cubase’s system components. |
| Time Display |  | W -- Brings up a window which shows the project’s Primary Time Display in HUGE numbers. |
| VST Plug-in Manager |  | W -- Brings up the VST Plug-in Manager |

### Direct Offline Processing

| Command | Default key (Windows) | Notes |
|---|---|---|
| Direct Offline Processing | F7 | O11 -- Brings up the Direct Offline Processing panel |
| Add Plug-in |  | W -- Adds a plug-in. |
| Add Process |  | W -- Adds a process. |
| Bank 1 |  | W -- Switches over to the 1st bank of Favorites |
| Bank 2 |  | W -- Switches over to the 2nd bank of Favorites |
| Bank 3 |  | W -- Switches over to the 3rd bank of Favorites |
| Bank 4 |  | W -- Switches over to the 4th bank of Favorites |
| Bypass Selected Process |  | W -- Bypasses the selected Process. |
| Discard |  | W -- Discards changes to the currently selected process. |
| Favorite 1 |  | W -- Inserts the process chain stored in Favorite 1 of the currently selected bank to the process list. |
| Favorite 2 |  | W -- Inserts the process chain stored in Favorite 2 of the currently selected bank to the process list. |
| Favorite 3 |  | W -- Inserts the process chain stored in Favorite 3 of the currently selected bank to the process list. |
| Favorite 4 |  | W -- Inserts the process chain stored in Favorite 4 of the currently selected bank to the process list. |
| Favorite 5 |  | W -- Inserts the process chain stored in Favorite 5 of the currently selected bank to the process list. |
| Favorite 6 |  | W -- Inserts the process chain stored in Favorite 6 of the currently selected bank to the process list. |
| Favorite 7 |  | W -- Inserts the process chain stored in Favorite 7 of the currently selected bank to the process list. |
| Favorite 8 |  | W -- Inserts the process chain stored in Favorite 8 of the currently selected bank to the process list. |
| Favorite 9 |  | W -- Inserts the process chain stored in Favorite 9 of the currently selected bank to the process list. |
| Make All Permanent |  | W -- Makes the selected Direct Offline Process permanent, baking them to the file. |
| Toggle Auto Apply |  | W -- Toggles Auto Apply mode. |

### Edit

| Command | Default key (Windows) | Notes |
|---|---|---|
| Activate/Deactivate Focused Object | Alt+A | O11 -- Multifunctional key. |
| Auto-Scroll On/Off | F | O11 -- Activates/Deactivates automatic scroll of the project window. |
| Copy | Ctrl+C | O11 -- Copies! |
| Cut | Ctrl+X | O11 -- Removes selection, copies it to the clipboard for later pasting. |
| Cut Time | Ctrl+Shift+X | O11 -- This command will cut (with the option to paste later) pure time. |
| Delete | Delete / Backspace | O11 -- Deletes |
| Delete Time | Shift+Backspace | O11 -- Deletes Time. |
| Duplicate | Ctrl+D | O11 -- Duplicates the current selection by copying and pasting at the end of the whole selection. |
| Edit Channel Settings | Alt+Shift+E (W) | W; community wiki only; not in the official default list, verify -- Brings up the Channel Settings window |
| Expand/Reduce | Alt+E | O11 -- Expands/Reduces the racks of the Mixconsole. |
| Find Track/Channel | Ctrl+F | O11 -- Brings up a search list so that you can find channels |
| Group | Ctrl+G | O11 -- Groups the selected parts/events together. |
| Group Editing on Selected Tracks On/Off | K | O11 -- Activates/Deactivates Group Editing on the selected Folder track. |
| Insert Silence | Ctrl+Shift+E | O11 -- Inserts silence at the defined range. |
| Invert | Alt+F | O11 -- None. |
| Invert Selection | Ctrl+Alt+I | O11; wiki lists no key -- Inverts selection. |
| Left Selection Side to Cursor | E | O11 -- As it says. |
| Lock | Ctrl+Shift+L | O11 -- Locks selected event/part. |
| Monitor | Ctrl+Alt+M (W) | W; community wiki only; not in the official default list, verify -- Activates/Deactivates monitor for the selected track(s) |
| Move to Cursor | Ctrl+L | O11 -- This command moves the selected event to the Cursor’s position. |
| Move to Front (Uncover) | U | O11 -- When events overlap, you can bring the overlapped event to the front with this command. |
| Mute | M | O11 -- Presses the Mute button on all selected tracks. |
| Mute Events | Shift+M | O11 -- Mutes Selected events. |
| Mute/Unmute Objects | Alt+M | O11 -- Mutes/Unmutes Selected objects. |
| Open | Ctrl+E | O11 -- Opens the editor for the selection. |
| Paste | Ctrl+V | O11 -- Pastes! |
| Paste at Origin | Alt+V | O11 -- Pastes events at the time of their origin. |
| Paste Relative to Cursor | Shift+V | O11 -- This command will paste to a position relative to the cursor. |
| Paste Time | Ctrl+Shift+V | O11 -- After you have Cut Time (Ctrl Shift X), you can then paste it with this command. |
| Primary Parameter: Decrease | Ctrl+Shift+Down | O11 -- This command lowers the volume of the focused channel(s) in 1dB steps. |
| Primary Parameter: Increase | Ctrl+Shift+Up | O11 -- This command raises the volume of the focused channel(s) in 1dB steps. |
| Record Enable | R | O11 -- Record enables the selected track(s) |
| Redo | Ctrl+Shift+Z | O11 -- Redoes what you have undone. |
| Repeat | Ctrl+K | O11 -- Brings up the Repeat Events window, from where you can choose how many times the selected event/part will b... |
| Right Selection Side to Cursor | D | O11 -- As it says. |
| Secondary Parameter: Decrease | Ctrl+Shift+Left | O11 -- Pans the focused track to the left, in steps of 10. |
| Secondary Parameter: Increase | Ctrl+Shift+Right | O11 -- Pans the focused track to the right, in steps of 10. |
| Select All | Ctrl+A | O11 -- As it says. |
| Select None | Ctrl+Shift+A | O11 -- Selects nothing. |
| Snap On/Off | J | O11 -- Activates/Deactivates snap. |
| Solo | S | O11 -- Pushes Solo on the selected track(s). |
| Split at Cursor | Alt+X | O11 -- Splits selection at Cursor. |
| Split Range | Shift+X | O11 -- Splits at the boundaries of the defined range. |
| Stationary Cursor | Alt+C | O11 -- Activates/Deactivates Stationary Cursor. |
| Undo | Ctrl+Z | O11 -- Oops! |
| Ungroup | Ctrl+U | O11 -- If you used Ctrl G to group some events together for quick editing, this command will allow you to disband... |
| Unlock | Ctrl+Shift+U | O11 -- If you used Ctrl Shift L to Lock an event, you can use this command to unlock it again. |
| Unmute Events | Shift+U | O11 -- If you used Shift M to mute an event, you can use this command to unmute it again. |
| Write | W | O11 -- ? Note: Although it seems like this would press the automation write button, this command seems to do nothing. |
| Acoustic Feedback On/Off |  | W -- Toggles Acoustic Feedback On/Off. |
| Activate Next Part |  | W -- When you have multiple Parts selected, all are visible in the editor, but the active part, the one that is... |
| Activate Previous Part |  | W -- When you have multiple Parts selected, all are visible in the editor, but the active part, the one that is... |
| Apply Click Pattern to Equal Signatures |  | W -- This command will apply your click pattern to the same signature. |
| Auto Select Events under Cursor |  | W -- When you give this command, the Preference Auto Select Events under Cursor is Activated/Deactivated. |
| Automation Follows Events |  | W -- Activates/Deactivates the preference Automation Follows Events. |
| Clean Up Lanes |  | W -- This command will re-arrange events on lanes and remove lanes, so that that the minimum required amount of... |
| Click Pattern to Default |  | W -- This command will remove all custom metronome patterns, and reset them to the default patterns. |
| Convert to Real Copy |  | W -- When we have a shared copy selected, this command will convert it to a Real Copy. |
| Copy A <-> B Setting |  | W -- Copies setting A to B and setting B to A for the equalizer. |
| Copy Click Pattern to Clipboard |  | W -- As it says. |
| Create Tracks from Lanes |  | W -- As it says. |
| Crop Range |  | W -- Crops the events to the selected range. |
| Cut Head |  | W -- Select part of an event with the range tool. |
| Cut Tail |  | W -- Select part of an event with the range tool. |
| Deactivate All Mute States |  | W -- This command deactivates all pressed mute buttons. |
| Deactivate All Solo States |  | W -- This command deactivates all pressed solo buttons |
| Edit Active Part Only |  | W -- When we have many parts selected and we open an editor, all those parts will show in the editor. |
| Edit Info Line |  | W -- Double clicks on the first field on the Info Line, and readies the cursor for immediate keyboard input. |
| Edit VST Instrument |  | W -- Brings up the connected VST instrument’s GUI. |
| Enlarge Range to Next Event |  | W -- Enlarges Range to Next Event. |
| Enlarge Range to Previous Event |  | W -- Enlarges Range to Previous Event. |
| Enlarge Selected Track |  | W -- Activates/Deactivates Preference Enlarge Selected Track. |
| Equal Pitch - all Octaves |  | W -- Select a note, say a D. |
| Equal Pitch - same Octave |  | W -- Select a note, say a D. |
| Fill Loop |  | W -- Make a selection of parts(midi) and events(audio). |
| Global Copy |  | W -- Copies everything between the left and right locator. |
| Glue |  | W -- Does like the glue tool. |
| Grid Type: Adapt to Zoom |  | W -- Switches the project window’s grid type to “Adapt to Zoom”. |
| Grid Type: Bar |  | W -- Switches the project window’s grid type to “Bar” |
| Grid Type: Beat |  | W -- Switches the project window’s grid type to “Beat” |
| Grid Type: Use Quantize |  | W -- Switches the project window’s grid type to “Use Quantize”. |
| History |  | W -- Brings up the Undo/Redo History window |
| Insert Bars |  | W -- Brings up the Process Bars Panel, in which we can insert, delete, reinterpret and replace bars |
| Key Commands |  | W -- Opens up the Key Commands window |
| Listen |  | W -- Pushes listen on selected track. |
| Lock/Unlock Track |  | W -- Locks/Unlocks selected track(s). |
| Move Insert Cursor To Part Start |  | W -- When Step Input is enabled in Key/Score Editor, a blue line appears. |
| Move to Back |  | W -- When events overlap, you can push the overlapping event to the back with this command. |
| Move to Selected Track |  | W -- This command will move selected events to the selected tracks. |
| Open Device Panel |  | W -- Opens the Device Panel for the selected track. |
| Paste Click Pattern to Selected Signatures |  | W -- After you copy a click pattern, you can paste it to a selection of signatures. |
| Paste Time at Origin |  | W -- After you have Cut Time (Ctrl Shift X), you can then paste it with this command, at the Origin of the selec... |
| Paste to Matching Track Name |  | W -- Pastes (at the cursor’s position or at the start of a defined range) to a track with the same name. |
| Preferences |  | W -- Takes you to preferences |
| Primary Parameter: Fine Decrease |  | W -- This command lowers the volume of the focused channel(s) in 0.1dB steps. |
| Primary Parameter: Fine Increase |  | W -- This command raises the volume of the focused channel(s) in 0.1dB steps. |
| Process Tempo |  | W -- This command brings up the process tempo panel. |
| Profile Manager... |  | W -- This command brings up the Profile Manager window. |
| Project Logical Editor… |  | W -- This command launches the Project Logical Editor. |
| Range to Next Event |  | W -- This command sends your range to the next event and makes it a zero selection. |
| Range to Previous Event |  | W -- This command sends your range to the previous event and makes it a zero selection. |
| Read |  | W -- ? Note: Although it seems like this would press the automation read button, this command seems to do nothing. |
| Rename First Selected Track |  | W -- As it says. |
| Render Audio Click between Locators |  | W -- Bakes your metronome click into an audio track between the locators. |
| Render MIDI Click between Locators |  | W -- Bakes your metronome click into a MIDI track between the locators. |
| Reset to Default |  | W -- Resets Equalizer to default settings. |
| Ruler Display Format |  | W -- Cycles between the available time formats for the ruler in the window with focus. |
| Ruler Mode: Bars+Beats Linear |  | W -- Switches the ruler to Bars+Beats Linear mode. |
| Ruler Mode: Time Linear |  | W -- Switches the ruler to Time Linear mode. |
| Save as Default |  | W -- Saves current Equalizer settings as default. |
| Scale Assistant: Quantize Pitches |  | W; new in Cubase 11 -- Changes the pitches of out-of-scale events so that they belong to the selected scale. |
| Scale Assistant: Toggle Show Scale Note Guides |  | W; new in Cubase 11 -- Toggles the scale note guides. |
| Scale Assistant: Toggle Snap Live Input |  | W; new in Cubase 11 -- Toggles snap live input. |
| Scale Assistant: Toggle Snap Pitch Editing |  | W; new in Cubase 11 -- Toggles snap pitch editing. |
| Secondary Parameter : Fine Increase |  | W -- Pans the focused track to the right, in steps of 1. |
| Secondary Parameter: Fine Decrease |  | W -- Pans the focused track to the left, in steps of 1. |
| Select All on Tracks |  | W -- As it says. |
| Select Controllers in Note Range |  | W -- As it says. |
| Select Event |  | W -- ? |
| Select Events under Cursor |  | W -- Selects all events intersecting with the cursor. |
| Select from Cursor to End |  | W -- Selects everything on the selected track, starting from the cursor until the end of the project. |
| Select from Start to Cursor |  | W -- Selects everything, from the start of the project up to the cursor’s position. |
| Select in Loop |  | W -- Selects everything contained between the locators. |
| Select Next Grid Type |  | W -- Selects the next grid type. |
| Select Next Snap Type |  | W -- Selects the next snap type. |
| Select Prev Grid Type |  | W -- Selects the previous grid type. |
| Select Prev Snap Type |  | W -- Selects the previous snap type. |
| Set Spacer between Selected Events |  | W -- Brings up a window where you can select the time in seconds that will pass between two consecutive events. |
| Show Click Patterns |  | W -- You need a Signature Track for this command to work. |
| Show Lanes |  | W -- Actually, it’s show/hide lanes. |
| Snap Off |  | W -- Deactivates snap. |
| Snap On |  | W -- Activates snap. |
| Snap Type: Events |  | W -- Sets snap type to events directly. |
| Snap Type: Events + Cursor |  | W -- Sets snap type to events + cursor directly. |
| Snap Type: Events + Grid + Cursor |  | W -- Sets snap type to events + grid + cursor directly. |
| Snap Type: Grid |  | W -- Sets snap type to grid directly. |
| Snap Type: Grid + Cursor |  | W -- Sets snap type to grid + cursor directly. |
| Snap Type: Grid Relative |  | W -- Sets snap type to grid relative directly. |
| Snap Type: Magnetic Cursor |  | W -- Sets snap type to magnetic cursor directly. |
| Snap Type: Shuffle |  | W -- Sets snap type to shuffle directly. |
| Solo Defeat |  | W -- Pushes Solo Defeat on the selected track(s). |
| Solo Lane |  | W -- Pushes Solo on the selected lane(s). |
| Split Loop |  | W -- Splits at the Left and Right Locators. |
| Switch MIDI Editor Grid Type |  | W -- It DOES switch the Key editor’s grid type, but so does “Select Next/Prev Grid Type”. |
| Toggle A/B Setting |  | W -- Toggles A/B settings for the equalizer. |
| Toggle Link Project and Lower Zone Editor Cursors |  | W -- As it says. |

### Editors

| Command | Default key (Windows) | Notes |
|---|---|---|
| Edit In-Place | Ctrl+Shift+I | O11 -- Opens In-Place editor for the selected track. |
| Open Score Editor | Ctrl+R | O11 -- Opens the Score Editor in a window. |
| Open/Close Editor | Return | O11 -- Opens/Closes the current editor. |
| Open Audio Part Editor |  | W -- Opens the Audio part editor in a window. |
| Open Audio Part Editor in Lower Zone |  | W -- Opens the Audio part editor in the Lower Zone |
| Open Audio Part Editor in Window |  | W -- Opens the Audio part editor in a window. |
| Open Drum Editor |  | W -- Opens the drum editor in a window. |
| Open Drum Editor in Lower Zone |  | W -- Opens the drum editor in the lower zone. |
| Open Drum Editor in Window |  | W -- Opens the drum editor in a window. |
| Open in separate Window/Lower Zone |  | W -- This command will take the editor in focus from the lower zone to a separate window, and vice versa. |
| Open In-Place Editor |  | W -- Opens In-Place editor for the selected track. |
| Open Key Editor |  | W -- Opens Key Editor in a window. |
| Open Key Editor in Lower Zone |  | W -- Opens Key Editor in Lower Zone. |
| Open Key Editor in Window |  | W -- Opens Key Editor in a window. |
| Open List Editor |  | W -- Opens the List Editor in a window. |
| Open Sample Editor |  | W -- Opens the Sample Editor in a window. |
| Open Sample Editor in Lower Zone |  | W -- Opens the Sample Editor in the Lower Zone. |
| Open Sample Editor in Window |  | W -- Opens the Sample Editor in a window. |
| Open Score Editor in Lower Zone |  | W -- Opens the Score Editor in the Lower Zone. |
| Open Score Editor in Window |  | W -- Opens the Score Editor in a window. |
| Set up Editor Preferences |  | W -- Takes you straight to Preferences > Editors |
| Show/Hide Global Tracks in Editor |  | W -- Well explained. |

### Export

| Command | Default key (Windows) | Notes |
|---|---|---|
| AAF… |  | W -- Brings up the relevant Export Options window. |
| OMF… |  | W -- Brings up the relevant Export Options window. |

### File

| Command | Default key (Windows) | Notes |
|---|---|---|
| Close | Ctrl+W | O11 -- Closes the focused window. |
| New | Ctrl+N | O11 -- Creates a new project. |
| Open | Ctrl+O | O11 -- Brings up the Open Project window, in order to choose the project to open. |
| Quit | Ctrl+Q | O11 -- Quits Cubase. |
| Save | Ctrl+S | O11 -- Saves! |
| Save As | Ctrl+Shift+S | O11 -- Saves under a different file name. |
| Save New Version | Ctrl+Alt+S | O11 -- Saves a new version of the project. |
| Back up Project |  | W -- Opens the Set Project Folder window, in order to choose the location where the backup will be kept. |
| Export Audio Mixdown |  | W -- Brings up the Export Audio Mixdown window. |
| Export Master Track |  | W -- Brings up the Export Master Track window, in order to choose the location where the Xml file will be kept. |
| Export MIDI File |  | W -- Brings up the Export MIDI File window, in order to choose the location where the MIDI file will be kept. |
| Export MIDI Loop |  | W -- Brings up the Save MIDI Loop window, in which we can manage saved MIDI Loops. |
| Export MusicXML |  | W -- Brings up the MusicXML window, in order to choose the location where the MusicXML file will be kept. |
| Export Notepad Data |  | W -- Brings up the Export Notepad Data, in order to choose the location where the text file will be kept. |
| Export Pool |  | W -- Brings up the Export Pool window, in order to choose the location where the pool file will be kept. |
| Export Selected Tracks |  | W -- Brings up the Export Selected Tracks window. |
| Export Video |  | W -- Brings up the Export Video window. |
| Import Audio File |  | W -- Brings up the Import Audio window, in order to choose the audio file for import. |
| Import Audio from Video |  | W -- Brings up the Import Audio from Video window, in order to choose the video from which the audio will be taken. |
| Import from Audio CD |  | W -- Brings up the Import from Audio CD window, in which the CD drive is selected, along with the tracks to be i... |
| Import Master Track |  | W -- Brings up the Import Master Track window, in order to choose the Xml file for import. |
| Import MIDI File |  | W -- First asks if we want to create a new project. |
| Import MusicXML |  | W -- Brings up the Import MusicXML window, in order to choose the MusicXML file for import. |
| Import Pool |  | W -- Brings up the Import into Pool window, in order to choose the pool file for import. |
| Import Track Archive |  | W -- Brings up the Locate Track File window, in order to choose the xml file of the desired track for import. |
| Import Tracks from Project |  | W -- Brings up the “Select a project to merge with the active one” (!) window, in order to choose a project as a... |
| Import Video File |  | W -- Brings up the Import Video window, in order to choose the video for import. |
| New Library |  | W -- Brings up the Set Project Folder location. |
| Open Library |  | W -- Brings up the Open Library window, in order to choose the pool file. |
| Page Setup… |  | W -- Brings up the Page Setup window. |
| Print |  | W -- Brings up the Print window. |
| Revert |  | W -- Reverts to the previously saved version. |
| Save as Template |  | W -- Saves as a template. |
| Save Library… |  | W -- Saves the library. |
| Scores… |  | W -- Brings up the Export Scores window, in order to choose the path, name and file type the scores will be expo... |
| Write MIDI File to Project Folder |  | W -- Automatically exports a MIDI file to the project’s folder. |

### Focus

| Command | Default key (Windows) | Notes |
|---|---|---|
| Confirm | Alt+Return (W) | W; community wiki only; not in the official default list, verify -- Multifunctional key. |
| Back |  | W -- Moves focus to the previous focus point? |
| Escape |  | W -- Lose focus? |
| Forward |  | W -- Moves focus to the next focus point? |

### HeadTracking

| Command | Default key (Windows) | Notes |
|---|---|---|
| Head Tracking |  | W -- Brings up the Head Tracking panel. |

### Hitpoints

| Command | Default key (Windows) | Notes |
|---|---|---|
| Calculate |  | W -- Allows you to manually create Hitpoints for the selected event(s). |
| Create Audio Slices from Hitpoints |  | W -- Slices up the selected event(s) at their hitpoints, and bundles all those new events (slices) into a part. |
| Create Markers from Hitpoints |  | W -- As it says. |
| Divide Audio Events at Hitpoints |  | W -- This will take the scissors to the events, and split them at the hitpoints’ positions. |
| Remove Hitpoints |  | W -- If you are not happy with the detected hitpoints (automatically detected or otherwise) you can use this com... |

### Hub

| Command | Default key (Windows) | Notes |
|---|---|---|
| Hub |  | W -- Brings up the Hub panel |

### Import

| Command | Default key (Windows) | Notes |
|---|---|---|
| AAF… |  | W -- Brings up the Import AAF window, in order to choose the file. |
| OMF… |  | W -- Brings up the Import OMF window, in order to choose the file. |

### Inspector

| Command | Default key (Windows) | Notes |
|---|---|---|
| Open Next Section |  | W -- Opens the next Inspector Section. |
| Open Previous Section |  | W -- Opens the previous Inspector Section. |
| Toggle Channel Section |  | W -- Opens/Closes the Fader. |
| Toggle Cue Sends Section |  | W -- Opens/Closes Cue Sends Section. |
| Toggle Device Panel Section |  | W -- Opens/Closes Device Panel Section. |
| Toggle Direct Routing Section |  | W -- Opens/Closes Direct Routing Section. |
| Toggle Equalizers Section |  | W -- Opens/Closes Equalizers Section. |
| Toggle Expression Map Section |  | W -- Opens/Closes Expression Map Section. |
| Toggle Inserts Section |  | W -- Opens/Closes Inserts Section Note: When used on an Instrument Track, it will open/close the MIDI Inserts. |
| Toggle MIDI Modifiers Section |  | W -- Opens/Closes MIDI Modifiers Section |
| Toggle Note Expression Section |  | W -- Opens/Closes Note Expression Section |
| Toggle Notepad Section |  | W -- Opens/Closes Notepad |
| Toggle Quick Controls Section |  | W -- Opens/Closes Quick Controls Section |
| Toggle Sends Section |  | W -- Opens/Closes Sends Section Note: Does not work with Instrument Tracks. |
| Toggle Standard Section |  | W -- Opens/Closes Standard Section. |

### Marker

| Command | Default key (Windows) | Notes |
|---|---|---|
| Activate Marker Track |  | W -- Activates the currently selected marker track. |
| Insert and name Cycle Marker |  | W -- Inserts a cycle marker between the left and right locators, and opens the Markers window with the descripti... |
| Insert and name Marker |  | W -- Inserts a marker at the cursor’s position, and opens the Markers window with the description field ready fo... |

### Media

| Command | Default key (Windows) | Notes |
|---|---|---|
| Open MediaBay | F5 | O11 -- Opens MediaBay |
| Open/Close Attribute Inspector | Ctrl+Alt+Num 6 | O11 -- Opens/Closes the Attribute Inspector in the MediaBay Note: This command is a show/hide right zone for the M... |
| Open/Close Favorites | Ctrl+Alt+Num 8 | O11 -- Opens/Closes Favorites in the MediaBay (Doesn’t work for me. |
| Open/Close File Browser | Ctrl+Alt+Num 4 | O11 -- Opens/Closes File Browser in the MediaBay Notes: See above. |
| Open/Close Filters | Ctrl+Alt+Num 5 | O11 -- Opens/Closes Filters in the MediaBay Notes: See above. |
| Open/Close Previewer | Ctrl+Alt+Num 2 | O11 -- Opens/Closes the Previewer in the MediaBay Notes: See above. |
| Preview Cycle On/Off | Shift+Num / | O11 -- Toggles the Preview Cycle On and Off. |
| Preview Start | Shift+Enter | O11; Enter = numeric-keypad Enter (the wiki notes "[Numpad]") -- Starts the preview if AutoPlay is not enabled. |
| Preview Stop | Shift+Num 0 | O11 -- Stops the preview Notes: See above. |
| Search MediaBay | Shift+F5 | O11 -- Opens MediaBay and readies the search field for keyboard input. |
| Add Favorite |  | W -- With MediaBay open and a folder selected, give this command to save the folder to Favorites. |
| Browse: Back |  | W -- The Back button of the MediaBay browser |
| Browse: Forward |  | W -- The Forward button of the MediaBay browser |
| Browse: Up |  | W -- The Up button of the MediaBay browser |
| Convert Files |  | W -- When a file is selected in the Pool, you can use this command to convert the files to a new sample rate. |
| Create Folder |  | W -- In Pool, creates a new folder. |
| Create New Folder |  | W -- In MediaBay, creates a new folder under the selected path. |
| Create Sampler Track |  | W -- Creates a Sampler Track from the selected file. |
| Empty Trash |  | W -- Empties the trash folder in Pool. |
| Find Missing Files |  | W -- Brings up the Resolve Missing Files window, in order to choose the path where the missing files are located. |
| Generate Thumbnail Cache |  | W -- From the manual: “You can manually generate thumbnail cache files. |
| Hide Folders That Are Not Scanned |  | W -- In MediaBay, hides all the folders that have not been scanned. |
| Import Audio from Video |  | W -- Crashes my Cubase, so I don’t know what it does. |
| Import from Audio CD |  | W -- Opens Pool window in the background, and the Import Audio CD window in the foreground. |
| Import Medium |  | W -- Opens Pool window in the background, and the Import Medium window in the foreground, in order to choose a f... |
| Insert into Project at Cursor |  | W -- Inserts the file selected in the Pool at the Cursor’s position. |
| Insert into Project at Left Locator |  | W -- Inserts the file selected in the Pool at the Left Locator. |
| Insert into Project at Origin |  | W -- Inserts the file selected in the Pool at its Origin. |
| Loop Browser |  | W -- Launches the Loop Browser |
| New Version |  | W -- Creates a new version of the file selected in the Pool just underneath. |
| Prepare Archive |  | W -- Gathers all referenced files to the project’s directory, with an option to flatten edits. |
| Preview Active On/Off |  | W -- ? I don’t know what this does. |
| Preview AutoPlay On/Off |  | W -- Toggles AutoPlay mode of the Previewer On and Off. |
| Preview in Context On/Off |  | W -- The Preview is played at the Tempo of the Project. |
| Preview Pause On/Off |  | W -- Pauses and resumes the preview playback. |
| Preview Sync On/Off |  | W -- Allows you to use the regular transport button for the preview, perhaps to evaluate it in the project’s con... |
| Reconstruct |  | W -- In Pool, if an audio file is missing its edit file, it may be possible to reconstruct the edit file using t... |
| Refresh Views |  | W -- A refresh command for the MediaBay, Loop Browser, and Sound Browser, in case you change something from outs... |
| Remove Favorite |  | W -- Removes the selected Favorite in MediaBay. |
| Remove Missing Files |  | W -- In Pool, if the project complains about missing files, you can choose to remove them outright, so that even... |
| Remove Unused Media |  | W -- In Pool, if there exist files that are not used in the project, this command will remove them. |
| Rescan Disk |  | W -- Use this command to rescan the disk or folders for (new?) files. |
| Reset All Filters |  | W -- In Mediabay, Loop Browser, and Sound Browser, resets all filters. |
| Reset Result Filters |  | W -- In MediaBay, Loop Browser, and Sound Browser, resets only the Result Filters (those in the toolbar) |
| Reset Search |  | W -- In MediaBay, Loop Browser, and Sound Browser, resets the whole search. |
| Results: Include Folders and Subfolders |  | W -- Toggles the “Include Folders and Subfolders” button, which allows the search to look just in the selected f... |
| Revert |  | W -- Not sure. |
| Select in Project |  | W -- In Pool, select the file you want. |
| Select Media Types |  | W -- In MediaBay, Loop Browser, and Soundbrowser, opens the Show Media Types panel. |
| Set Record Folder |  | W -- In Pool, if you have created many folders under the “Audio” main folder, you can use this command to set th... |
| Show in Explorer |  | W -- Shows where the selected file is stored on the computer. |
| Show Only Selected Folder |  | W -- Toggles MediaBay Setting “Show Only Selected Folder”. |
| Shuffle Results |  | W -- In MediaBay, Loop Browser, and Soundbrowser, shuffles (randomly reorders) the results. |
| Sound Browser |  | W -- Launches the Sound Browser |
| Stop Updating Results |  | W -- You can give this command while the MediaBay is populating the list of results to make it pause. |
| Write Attributes to File |  | W -- Not sure. |

### MediaInspector

| Command | Default key (Windows) | Notes |
|---|---|---|
| Remove Attribute |  | W -- Removes the selected Attribute in MediaBay’s Attribute inspector. |
| Search for [...] |  | W -- Searches for the selected Attribute. |

### MediaList

| Command | Default key (Windows) | Notes |
|---|---|---|
| CommitTags |  | W -- When a file has been write-protected and we change its attributes in MediaBay, this file has pending tags. |
| RemoveWriteProtection |  | W -- Removes a file's write protection. |
| SetWriteProtection |  | W -- Write protects a file. |

### MIDI

| Command | Default key (Windows) | Notes |
|---|---|---|
| Show/Hide Controller Lanes | Alt+L | O11 -- As it says. |
| Auto Select Controllers |  | W -- Activates/Deactivates Auto Select Controllers. |
| Bounce MIDI |  | W -- This command will bounce the selected midi parts into one. |
| Controller Lane Setup 1-16 |  | W -- Recalls Controller Lane Presets 1-16. |
| Delete Continuous Controllers |  | W -- Make a selection of parts. |
| Delete Controllers |  | W -- Not sure. |
| Delete Doubles |  | W -- This command will delete notes that occupy the same pitch at the same time. |
| Delete Notes |  | W -- Brings up the Delete Notes window, where we can select the minimum length of the notes to be deleted, the m... |
| Delete Overlaps (mono) |  | W -- This command will delete overlaps of events of the same pitch (overlapping unisons) Opinion: I don’t know i... |
| Delete Overlaps (poly) |  | W -- This command will delete any overlaps of events of any pitch. |
| Dissolve Part |  | W -- Brings up the Dissolve Part window, in which we can choose to Dissolve in separate channels, or separate pi... |
| Drum Editor: Show Note Length On/Off |  | W -- Toggles Show Note Length for the Drum Editor |
| Drum Map Setup… |  | W -- Opens the Drum Map Setup window. |
| Expression Map Setup… |  | W -- Opens the Expression Map Setup window. |
| Extract MIDI Automation |  | W -- Deletes all CCs of the selected part, and makes them automation lanes instead. |
| Fixed Lengths |  | W -- Fixes length of the events in the selection to the selected quantize value. |
| Fixed Velocity |  | W -- Fixes velocity of the events in the selection to the selected Insert Velocity value. |
| Freeze Length |  | W -- Not sure. |
| Freeze MIDI Modifiers |  | W -- Freezes any MIDI modifiers currently applied from the MIDI Modifiers Section of the Inspector. |
| Insert Velocity 1-5 |  | W -- Directly selects Insert Velocity preset 1-5 Tip: You can modify the presets from the “Insert Velocities Dia... |
| Legato |  | W -- Applies Legato to the selection. |
| List Editor: Show/Hide Filters |  | W; new in Cubase 11 -- Shows/Hides the Filter Toolbar in the List Editor |
| Logical Editor… |  | W -- Launches the Logical Editor |
| Merge MIDI in Loop |  | W -- Merges all MIDI caught between the Left and Right Locators to the selected tracks. |
| Merge Tempo from Tapping |  | W -- Allows you to have the Tempo track follow your tapping. |
| Mirror |  | W -- This will mirror the selection. |
| O-Note Conversion |  | W -- Performs O-Note Conversion. |
| Open CC Automation Setup Dialog |  | W -- Brings up the MIDI Controller Automation Setup window, in which we configure how CC to automation transform... |
| Open Insert Velocities Dialog |  | W -- Brings up the “MIDI Insert Velocities” Dialog, where we can set up the velocity values of the 5 Levels. |
| Pedals to Note Length |  | W -- Not sure. |
| Pitch Visibility: On/Off |  | W; new in Cubase 11 -- When On, only used pitches are shown. |
| Pitch Visibility: Select Next Option |  | W; new in Cubase 11 -- Cycles between the two options: "Show Pitches with Events" and "Show Pitches from Scale Assistant". |
| Pitchbend: Snap Pitchbend Events On/Off |  | W; new in Cubase 11 -- Activates/Deactivates snap for pitchbend events. |
| Record in Editor |  | W -- Activates Record in Editor. |
| Repeat Loop |  | W -- This command is about the “Independent Track Loop”. |
| Reset |  | W -- Performs a “Reset MIDI Devices” Opinion: Should be “Reset MIDI Devices” for clarity. |
| Restrict Polyphony |  | W -- Brings up an Allow window where we set the number of Allowed voices. |
| Reverse |  | W -- This is like mirror, except it doesn’t function as I would expect. |
| Send All Notes Off Message |  | W -- Not sure if this works. |
| Show Used Controllers |  | W -- As it says. |
| Thin Out |  | W -- Thins out MIDI data. |
| Toggle Computer Keyboard Input |  | W -- Toggles Computer Keyboard Input On/Off in the Score Editor, allowing input of notes by pressing the respect... |
| Toggle MIDI Input |  | W -- Toggles MIDI input in Editors. |
| Toggle Step Input |  | W -- Toggles Step Input in Editors. |
| Transpose |  | W -- Brings up the “Transpose Setup” window, with options for the planned transposition. |
| Transpose Notes |  | W -- This command is the “Apply Transpose” Button, in Inspector>Editor Transpose Section. |
| Type of New Controller Events: Toggle Step/Ramp |  | W; new in Cubase 11 -- Well explained. |
| Velocity |  | W -- Brings up the “Velocity” window, with options to select the type of velocity change, and the wanted values. |

### MixConsole History

| Command | Default key (Windows) | Notes |
|---|---|---|
| Redo MixConsole Step | Alt+Shift+Z | O11 -- Redoes what you have undone. |
| Undo MixConsole Step | Alt+Z | O11; wiki lists no key -- Oops! |

### MixConsole Snapshots

| Command | Default key (Windows) | Notes |
|---|---|---|
| Save MixConsole Snapshot |  | W -- Saves a snapshot of the MixConsole’s status. |

### Mixer

| Command | Default key (Windows) | Notes |
|---|---|---|
| Activate Record Enable for All Audio Tracks |  | W -- As it says. |
| Add Track To Selected: FX Channel |  | W -- Brings up the Add Track dialog, ready to create an FX track. |
| Add Track To Selected: Group Channel |  | W -- Brings up the Add Track dialog, ready to create a Group track. |
| Add Track To Selected: VCA Fader |  | W -- Brings up the Add Track dialog, ready to create a VCA Fader track. |
| Bypass: Channel Strip |  | W -- Bypasses the Channel Strip (except EQ) everywhere in the MixConsole. |
| Bypass: Channel Strip on Main Mix |  | W -- Bypasses the Channel Strip (except EQ) just on the Main Mix. |
| Bypass: EQs |  | W -- Bypasses the EQ section everywhere in the MixConsole. |
| Bypass: EQs on Main Mix |  | W -- Bypasses the EQ section just on the Main Mix. |
| Bypass: Inserts |  | W -- Bypasses the Insert section everywhere in the MixConsole. |
| Bypass: Inserts on Main Mix |  | W -- Bypasses the Insert section just on the Main Mix. |
| Bypass: Sends |  | W; new in Cubase 11 -- Bypasses the Sends section everywhere in the MixConsole. |
| Deactivate Record Enable for All Audio Tracks |  | W -- As it says. |
| Direct Routing: Summing Mode On/Off |  | W -- Toggles Summing Mode On/Off |
| Edit Channel Panner for selected |  | W; new in Cubase 11 -- Brings up a big panner for the selected track. |
| Edit Channel Settings for selected |  | W -- Brings up the Channel Settings window. |
| EQ/Filter Transition: Quick |  | W -- Changes EQ/Filter behavior to quick. |
| EQ/Filter Transition: Soft |  | W -- Changes EQ/Filter behavior to soft. |
| Expand: Channel Strip |  | W -- Expands/Reduces the Channel Strip section. |
| Expand: Cue Sends |  | W -- Expands/Reduces the Cue Sends section. |
| Expand: Device Panels |  | W -- Expands/Reduces the Device Panels section. |
| Expand: Direct Routing |  | W -- Expands/Reduces the Direct Routing section. |
| Expand: EQs |  | W -- Expands/Reduces the EQ section. |
| Expand: Filters/Gain |  | W -- Expands/Reduces the PRE section. |
| Expand: Inserts |  | W -- Expands/Reduces the Inserts section. |
| Expand: Quick Controls |  | W -- Expands/Reduces the Quick Controls section. |
| Expand: Routing |  | W -- Expands/Reduces the Routing section. |
| Expand: Sends |  | W -- Expands/Reduces the Sends section. |
| Expand: VCA |  | W -- ? |
| File: Load Selected Channels |  | W -- Loads the selected channels’ mixer state from a file. |
| File: Save Selected Channels |  | W -- Saves the selected channels’ mixer state to a file. |
| Hide: Audio |  | W -- Shows/Hides Audio channels. |
| Hide: Groups |  | W -- Shows/Hides Group channels. |
| Hide: Inputs |  | W -- Shows/Hides Input channels. |
| Hide: Instruments |  | W -- Shows/Hides Instrument channels. |
| Hide: MIDI |  | W -- Shows/Hides MIDI channels. |
| Hide: Outputs |  | W -- Shows/Hides Output channels. |
| Hide: Returns |  | W -- Shows/Hides FX channels. |
| Hide: ReWire |  | W -- Shows/Hides ReWire channels. |
| Hide: VCAs |  | W -- Shows/Hides VCA channels. |
| Link Channels |  | W -- Brings up the Link Group Settings window, in order to choose what will be linked among all the selected cha... |
| Link Group: Edit Link Group Settings |  | W -- Brings up the Link Group Settings window, in order to edit the settings of the link group that the selected... |
| Link Group: Next Link Group |  | W -- Selects the next Link Group. |
| Link Group: Previous Link Group |  | W -- Selects the previous Link Group. |
| Listen for All Visible Channels On/Off |  | W -- Pushes Listen for All Visible Channels. |
| Loudness: Enable |  | W -- Toggle Measure Loudness (Right Zone>Meter>Loudness) |
| Loudness: Reset |  | W -- Resets Loudness Measurement (Right Zone>Meter>Loudness) |
| Loudness: Switch between +9dB and +18dB Scale |  | W -- Perfectly explained. |
| Loudness: Switch between LU and LUFS |  | W -- Perfectly explained. |
| Master Meter: AES17 (+3dB) |  | W -- Perfectly explained. |
| Meters: Hold Forever |  | W -- Activates/Deactivates “Hold Forever” for the meters. |
| Meters: Hold Peaks |  | W -- Activates/Deactivates “Hold Peaks” for the meters. |
| Meters: Input |  | W -- Moves the meters’ position to the input. |
| Meters: Post Fader |  | W -- Moves the meters’ position to post fader. |
| Meters: Post Panner |  | W -- Moves the meters’ position to post panner. |
| Meters: Reset |  | W; new in Cubase 11 -- Resets all meters |
| Pre/Post |  | W -- Switches the focused Send Slot between Pre/Post. |
| Q Link |  | W -- Activates/Deactivates Quick Link (Acts as Toggle, no need to keep pressed like Alt) |
| Show All |  | W -- ? Not sure. |
| Show/Hide Channel Overview |  | W -- Shows/Hides the Channel Overview in the MixConsole. |
| Show/Hide Channel Racks |  | W -- Shows/Hides the Channel Racks in the MixConsole, leaving you with just the fader section. |
| Show/Hide Channel Selector |  | W -- ? Not sure. |
| Show/Hide Control Room/Meter |  | W -- ? Not sure. |
| Show/Hide Equalizer Curve |  | W -- Shows/Hides the Equalizer Curve in the Racks section. |
| Show/Hide Meter Bridge |  | W -- Shows/Hides the Meter Bridge in the Racks section. |
| Show/Hide Notepad |  | W -- Shows/Hides the Notepad in the Racks section. |
| Show/Hide Pictures |  | W -- Shows/Hides the Track Pictures in the Racks section. |
| Unlink Channels |  | W -- Unlinks channels previously in a Link Group. |
| Views: Channel Strip |  | W -- Shows/Hides the Channel Strip Rack. |
| Views: Cue Sends |  | W -- Shows/Hides the Cue Sends Rack. |
| Views: Device Panels |  | W -- Shows/Hides the Device Panels Rack. |
| Views: Direct Routing |  | W -- Shows/Hides the Direct Routing Rack. |
| Views: EQs |  | W -- Shows/Hides the EQ Rack. |
| Views: Filters/Gain |  | W -- Shows/Hides the PRE Rack. |
| Views: Inserts |  | W -- Shows/Hides the Inserts Rack. |
| Views: Quick Controls |  | W -- Shows/Hides the Quick Controls Rack. |
| Views: Routing |  | W -- Shows/Hides the Routing Rack. |
| Views: Sends |  | W -- Shows/Hides the Sends Rack. |
| Views: VCA |  | W -- ? |
| Windows: Close All Plug-Ins |  | W -- Closes all open plug-in windows. |
| Zoom In |  | W -- Horizontal Zoom In for the MixConsole. |
| Zoom In Vertically |  | W -- Vertical Zoom In for the MixConsole. |
| Zoom Out |  | W -- Horizontal Zoom Out for the MixConsole. |
| Zoom Out Vertically |  | W -- Vertical Zoom Out for the MixConsole. |

### Navigate

| Command | Default key (Windows) | Notes |
|---|---|---|
| Add Down | Shift+Down | O11 -- Adds to selection for direction down. |
| Add Left | Shift+Left | O11 -- Adds to selection for direction left. |
| Add Right | Shift+Right | O11 -- Adds to selection for direction right. |
| Add Up | Shift+Up | O11 -- Adds to selection for direction up. |
| Bottom | End | O11 -- Goes to the the bottom track. |
| Down | Down | O11 -- Moves down in the project window. |
| Left | Left | O11 -- Selects previous in project window. |
| Right | Right | O11 -- Selects next in project window. |
| Toggle Selection | Ctrl+Space | O11 -- ? Not sure. |
| Top | Home | O11 -- Selects the top track in the project window. |
| Up | Up | O11 -- Moves up in the project window. |
| Back |  | W -- ? Not sure. |
| Forward |  | W -- ? Not sure. |
| Less |  | W -- ? Not sure. |
| More |  | W -- ? Not sure. |
| Set Remote-Control Focus on Next Plug-in |  | W -- If you have VST Instruments loaded, this command will move the remote control focus to the next plug-in. |
| Set Remote-Control Focus on Previous Plug-in |  | W -- If you have VST Instruments loaded, this command will move the remote control focus to the previous plug-in. |

### Note Expression

| Command | Default key (Windows) | Notes |
|---|---|---|
| Consolidate Note Expression Overlaps |  | W -- When two notes overlap and contain note expressions for the same controller, this command will use the seco... |
| Convert to Note Expression |  | W -- Converts CCs to Note Expression. |
| Dissolve Note Expression |  | W -- Converts Note Expression to CCs. |
| Edit Next Parameter |  | W -- Edits the next parameter with data. |
| Edit Previous Parameter |  | W -- Edits the previous parameter with data. |
| Editor Size: Decrease |  | W -- Cycles between 3 different sizes for the Note Expression editor, from large to small. |
| Editor Size: Increase |  | W -- Cycles between 3 different sizes for the Note Expression editor, from small to large. |
| Note Expression MIDI Setup |  | W -- Brings up the Note Expression MIDI Setup window. |
| Open/Close Editor |  | W -- Opens/Closes the Note Expression editor. |
| Paste Note Expression |  | W -- Not sure. |
| Record MIDI as Note Expression |  | W -- ? Not sure. |
| Remove Note Expression |  | W -- Removes Note Expression. |
| Resolve Note Expression |  | W -- Distributes Notes to MIDI Channels Opinion: Either MIDI>Note Expression>Distribute Notes to MIDI Channels s... |
| Show/Hide Note Expression Data |  | W -- Shows/Hides Note Expression Data on the notes themselves in the Key Editor. |
| Trim Note Expression to Note Length |  | W -- As it says. |

### Nudge

| Command | Default key (Windows) | Notes |
|---|---|---|
| End Left | Alt+Shift+Left | O11 -- Nudges the end of the event/part to the left by the amount dictated by the grid type setting, and the quant... |
| End Right | Alt+Shift+Right | O11 -- Nudges the end of the event/part to the right by the amount dictated by the grid type setting, and the quan... |
| Left | Ctrl+Left | O11 -- Nudges the whole selection left by the amount dictated by the grid type setting, and the quantize setting. |
| Right | Ctrl+Right | O11 -- Nudges the whole selection right by the amount dictated by the grid type setting, and the quantize setting. |
| Start Left | Alt+Left | O11 -- Nudges the start of the event/part to the left by the amount dictated by the grid type setting, and the qua... |
| Start Right | Alt+Right | O11 -- Nudges the start of the event/part to the right by the amount dictated by the grid type setting, and the qu... |
| Down |  | W -- Nudges down. |
| Down (Larger Step) |  | W -- Nudges down by a larger amount. |
| Graphical Bottom |  | W -- Used in Score Editor's Page Mode. |
| Graphical Left |  | W -- Used in Score Editor's Page Mode. |
| Graphical Right |  | W -- Used in Score Editor's Page Mode. |
| Graphical Top |  | W -- Used in Score Editor's Page Mode. |
| Loop Range Left |  | W -- Nudges the loop (space in between left and right locators) to the left by the amount dictated by the grid t... |
| Loop Range Right |  | W -- Nudges the loop (space in between left and right locators) to the right by the amount dictated by the grid... |
| Up |  | W -- Nudges up. |
| Up (Larger Step) |  | W -- Nudges up by a larger amount. |

### Preferences

| Command | Default key (Windows) | Notes |
|---|---|---|
| Audio - Background Color Modulation |  | W -- Activates/Deactivates background color modulation for events/parts in the project window. |
| Audio - Create Audio Images during Record |  | W -- Activates/Deactivates. |
| Audio - Default Warping Algorithm |  | W -- Chooses the next available warping algorithm as the default. |
| Audio - Enable Automatic Hitpoint Detection |  | W -- Activates/Deactivates automatic Hitpoint detection. |
| Audio - Interpolate Audio Waveforms |  | W -- Activates/Deactivates interpolation of audio waveforms. |
| Audio - On Processing Shared Clips |  | W -- Cycles through the options for what should be done when applying processing to shared clips. |
| Audio - Remove Regions/Hitpoints on all Offline Processes |  | W -- Activates/Deactivates removal of hitpoints and regions when offline processes are applied. |
| Audio - Show Event Volume Curves Always |  | W -- Activates/Deactivates visibility of the volume curve (envelope) for an audio event, even if deselected. |
| Audio - Show Hitpoints on Selected Events |  | W -- Activates/Deactivates visibility of the hitpoints when the event is selected. |
| Audio - Show Waveforms |  | W -- Activates/Deactivates visibility of waveforms for audio events. |
| Audio - Snap to Zero Crossing |  | W -- Activates/Deactivates Snap to Zero Crossing. |
| Audio - Time Stretch Tool Algorithm |  | W -- Chooses the next available time stretch algorithm for the time stretch tool. |
| Audio - Treat Muted Audio Events like Deleted |  | W -- Activates/Deactivates. |
| Audio - Use Mouse Wheel for Event Volume and Fades |  | W -- Activates/Deactivates the use of the mouse wheel for modifying the event’s volume and fades. |
| Audio - When Recording Wave Files Larger than 4 GB |  | W -- Switches between “Split Files” and “Use RF64 Format” options for what to do when recording files larger tha... |
| Control Room - Auto Disable Talkback Mode |  | W -- Switches between 3 options for auto disabling the talkback mic. |
| Control Room - Dim Cue during Talkback |  | W -- Activates/Deactivates dimming cues during talkback. |
| Control Room - Exclusive Device Ports for Monitor Channels |  | W -- Activates/Deactivates the option for exclusive device ports for monitor channels. |
| Control Room - Show Control Room Volume in Transport Panel |  | W -- Activates/Deactivates controlling the big red knob of the “Main” section of the Control Room from the trans... |
| Control Room - Use Phones Channel as Preview Channel |  | W -- Activates/Deactivates using Phones as the preview channel. |
| Controls - Knob Mode |  | W -- Cycles between “Circular”, “Relative Circular”, and “Linear” modes for all knobs. |
| Controls - Slider Mode |  | W -- Cycles between “Jump”, “Touch”, “Ramp”, and “Relative” modes for all sliders. |
| Controls - Value Box/Time Control Mode |  | W -- Cycles between “Text Input on Left-Click”, “Increment/Decrement on Left/Right-Click”, and “Increment/Decrem... |
| Editing - Auto Select Events under Cursor. |  | W -- Activates/Deactivates. |
| Editing - Cycle Follows Range Selection |  | W -- Activates/Deactivates. |
| Editing - Default Track Time Type |  | W -- Cycles between “Musical”, “Time Linear”, and “Follow Transport Main Display”. |
| Editing - Delete Overlaps |  | W -- Activates/Deactivates. |
| Editing - Display Warning before Deleting Non-Empty Tracks |  | W -- Activates/Deactivates. |
| Editing - Lock Event Attributes |  | W -- Cycles through “Position”, “Size”, “Position + Size”, “Other”, “Position + Other”, “Size + Other”, “Positio... |
| Editing - Parts Get Track Names |  | W -- Activates/Deactivates. |
| Editing - Quick Zoom |  | W -- Activates/Deactivates. |
| Editing - Select Track on Background Click |  | W -- Activates/Deactivates. |
| Editing - Track Selection Follows Event Selection |  | W -- Activates/Deactivates. |
| Editing - Use Up/Down Navigation Commands for Selecting Tracks only |  | W -- Activates/Deactivates. |
| Editing - ‘Edit Solo’/‘Record in MIDI Editors’ Follow Focus |  | W -- Activates/Deactivates. |
| Editors - Double-click Destination |  | W -- Toggles between “Double-click opens Editor in a Window” and “Double-click opens Editor in Lower Zone”. |
| Editors - Editor Content Follows Event Selection |  | W -- Activates/Deactivates. |
| Editors - Open Command Destination |  | W -- Toggles between “Open Editor Commands Open Editors in a Window” and “Open Editor Commands open Editors in L... |
| Editors - Use Drum Editor when Drum Map is assigned |  | W -- Activates/Deactivates. |
| Event Display - Hide Truncated Event Names |  | W -- Activates/Deactivates. |
| Event Display - Show Event Names |  | W -- Activates/Deactivates. |
| Event Display - Show Overlaps |  | W -- Cycles between “Show Overlaps: Always”, “Show Overlaps: On Mouse Over” and “Show Overlaps: Never”. |
| Event Display - Smallest Track Height To Show Data |  | W -- Cycles between “Minimal”, “One Row”, “Two Rows”, “Three Rows”. |
| Event Display - Smallest Track Height to Show Name |  | W -- Cycles between “Minimal”, “One Row”, “Two Rows”, “Three Rows”. |
| Folders - Show Data on Folder Tracks |  | W -- Cycles between “Always Show Data”, “Never Show Data”, “Hide Data When Expanded”. |
| Folders - Show Event Details |  | W -- Activates/Deactivates. |
| General - Auto Save |  | W -- Activates/Deactivates. |
| General - Enable Usage Logging |  | W; new in Cubase 11 -- What it says. |
| General - Open Projects in Last Used View |  | W -- Cycles between “Never”, “Only External Projects” and “Always”. |
| General - Run Setup on Create New Project |  | W -- Activates/Deactivates. |
| General - Show Tips |  | W -- Activates/Deactivates. |
| General - Use Hub |  | W -- Activates/Deactivates. |
| Markers - Show Marker Lines |  | W; new in Cubase 11 -- Cycles between "Off", "From Active Marker Track" and "From All Marker Tracks". |
| MediaBay - Allow Editing in Results List |  | W -- Activates/Deactivates. |
| MediaBay - Scan Folders Only When MediaBay is Open |  | W -- Activates/Deactivates. |
| MediaBay - Scan Unknown File Types |  | W -- Activates/Deactivates. |
| MediaBay - Show File Extensions in Results List |  | W -- Activates/Deactivates. |
| Metering - Map input Bus Metering to Audio Track (in Direct Monitoring) |  | W -- Activates/Deactivates. |
| MIDI - Add Latency to MIDI-Thru Processing |  | W -- Activates/Deactivates. |
| MIDI - ASIO Latency Compensation Active by Default |  | W -- Activates/Deactivates. |
| MIDI - Audition through MIDI Inserts/Sends |  | W -- Activates/Deactivates. |
| MIDI - Insert Reset Events after Record |  | W -- Activates/Deactivates. |
| MIDI - Legato Mode: Between Selected Notes Only |  | W -- Activates/Deactivates. |
| MIDI - MIDI Latency Mode |  | W -- Cycles between “Low”, “Normal”, “High”. |
| MIDI - MIDI Thru Active |  | W -- Activates/Deactivates |
| MIDI - Never Reset Chased Controllers |  | W -- Activates/Deactivates |
| MIDI - Part Data Mode |  | W -- Cycles through “Lines”, “Scores”, “Drums”, “Blocks” and “No Data”. |
| MIDI - Record-Enable allows MIDI Thru |  | W -- Activates/Deactivates |
| MIDI - Replace Recording in Editors |  | W -- Cycles through “None”, “All” and “Controller”. |
| MIDI - Reset on Stop |  | W -- Activates/Deactivates. |
| MIDI - Select Controllers in Note Range: Use Extended Note Context |  | W -- Activates/Deactivates. |
| MIDI - Show Controllers |  | W -- Activates/Deactivates. |
| MIDI - Snap MIDI Parts to Bars |  | W -- Activates/Deactivates. |
| MIDI - Split MIDI Controllers |  | W -- Activates/Deactivates. |
| MIDI - Split MIDI Events |  | W -- Activates/Deactivates. |
| Plug-ins - Create MIDI Track when Loading VSTi |  | W -- Cycles between “Always ask to”, “Always”, “Do not”. |
| Plug-ins - Open Effect Editor after Loading It |  | W -- Activates/Deactivates. |
| Plug-ins - Plug-in Editors “Always on Top” |  | W -- Activates/Deactivates. |
| Plug-ins - Suspend VST 3 plug-in processing when no audio signals are received |  | W -- Activates/Deactivates. |
| Plug-ins - Synchronize Plug-in Program Selection to Track Selection |  | W -- Activates/Deactivates. |
| Plug-ins - Warn before Removing Modified Effects |  | W -- Activates/Deactivates. |
| Project & MixConsole - Deep Track Folding |  | W -- Activates/Deactivates. |
| Project & MixConsole - Enable Record on Selected Audio Track |  | W -- Activates/Deactivates. |
| Project & MixConsole - Enable Record on Selected MIDI Track |  | W -- Activates/Deactivates. |
| Project & MixConsole - Enable Solo on Selected Track |  | W -- Activates/Deactivates. |
| Project & MixConsole - Enlarge Selected Track |  | W -- Activates/Deactivates. |
| Project & MixConsole - Scroll to Selected Track |  | W -- Activates/Deactivates. |
| Project & MixConsole - Select Channel/Track on Edit Settings |  | W -- Activates/Deactivates. |
| Project & MixConsole - Select Channel/Track on Solo |  | W -- Activates/Deactivates. |
| Project & MixConsole - Sync Selection in Project Window and MixConsole |  | W -- Activates/Deactivates. |
| Record - Deactivate Punch In on Stop |  | W -- Activates/Deactivates. |
| Record - Stop after Automatic Punch Out |  | W -- Activates/Deactivates. |
| Scrub - Use High Quality Scrub Mode |  | W -- Activates/Deactivates. |
| Scrub - Use Inserts While Scrubbing |  | W -- Activates/Deactivates. |
| Tools - Select Tool: Show Extra Info |  | W -- Activates/Deactivates. |
| Tools - Show Horizontal Cross-Hair Cursor Line |  | W -- Activates/Deactivates. |
| Tools - Show Notification when Switching Tool Mode with Key Command |  | W -- Activates/Deactivates. |
| Tools - Show Toolbox on Right-Click |  | W -- Activates/Deactivates. |
| Tools - Show Vertical Cross-Hair Cursor Line |  | W -- “Changes”", does not inform of state. |
| Tools - Zoom Tool Standard Mode: Horizontal Zooming Only |  | W -- Activates/Deactivates. |
| Track & MixConsole Channel Colors - Auto Track/Channel Color Mode |  | W -- Cycles between “Use Track’s Default Color”, “Use Previous Track Color”, “Use Previous Track Color +1”, “Use... |
| Transport - Clicking Locator Range in Upper Part of the Ruler Activates Cycle |  | W -- Activates/Deactivates. |
| Transport - Locate when Clicked in Empty Space |  | W -- Activates/Deactivates. |
| Transport - Playback Toggle Triggers Local Preview |  | W -- Per manual: Allows you to use Space on your keyboard to start/stop local playback of the selected file in t... |
| Transport - Return to Start Position on Stop |  | W -- Activates/Deactivates. |
| Transport - Show Timecode Subframes |  | W -- Activates/Deactivates. |
| Transport - Stop Playback while Winding |  | W -- Activates/Deactivates. |
| Transport - Zoom while Locating in Time Scale |  | W -- Activates/Deactivates. |
| VariAudio - Inhibit warning when applying Offline Processes |  | W -- Per manual: Inhibits the message that warns you when you apply offline processes to audio material that is... |
| VariAudio - Inhibit warning when changing the Sample Data |  | W -- Per manual: Inhibits the message that warns you when you modify audio material that is used in several plac... |
| Video - Extract Audio on Import Video File |  | W -- Activates/Deactivates. |
| VST - Activate ‘Link Panners’ for New Tracks |  | W -- Activates/Deactivates. |
| VST - Auto Monitoring |  | W -- Cycles between “Manual”, “While Record-Enabled”, “While Record Running” and “Tapemachine Style”. |
| VST - Connect Sends Automatically for Each Newly Created Channel |  | W -- Activates/Deactivates. |
| VST - Default Send Level |  | W -- Cycles between “0dB”, “-6dB”, “-12dB”, “-inf. |
| VST - Default Stereo Panner Mode |  | W -- Cycles between “Stereo Dual Panner (Remote Control Devices Only)”, “Stereo Combined Panner”, “Stereo Balanc... |
| VST - Do Not Connect Input/Output Busses When Loading External Projects |  | W -- Activates/Deactivates. |
| VST - Group Channels: Mute Sources as well |  | W -- Activates/Deactivates. |
| VST - Instruments use Automation Read All and Write All |  | W -- Activates/Deactivates. |
| VST - Mute Pre-Send when Mute |  | W -- Activates/Deactivates. |
| VST - Warn on Processing Overloads |  | W -- Activates/Deactivates. |

### Preset

| Command | Default key (Windows) | Notes |
|---|---|---|
| Next |  | W -- Loads the next preset, without opening the preset browser. |
| Open Browser |  | W -- Opens the preset browser when a plug-in is in focus. |
| Previous |  | W -- Loads the previous preset, without opening the preset browser. |

### Process

| Command | Default key (Windows) | Notes |
|---|---|---|
| Envelope |  | W -- Brings up the DOP panel with Envelope loaded. |
| Fade In |  | W -- Brings up the DOP panel with Fade In loaded. |
| Fade Out |  | W -- Brings up the DOP panel with Fade Out loaded. |
| Gain |  | W -- Brings up the DOP panel with Gain loaded. |
| Invert Phase |  | W -- Brings up the DOP panel with Invert Phase loaded. |
| Normalize |  | W -- Brings up the DOP panel with Normalize loaded. |
| Pitch Shift |  | W -- Brings up the DOP panel with Pitch Shift loaded. |
| Remove DC Offset |  | W -- Silently performs a removal of DC Offset. |
| Resample |  | W -- Brings up the DOP panel with Resample loaded. |
| Reverse |  | W -- Silently performs a reversal. |
| Silence |  | W -- Directly applies silence. |
| Stereo Flip |  | W -- Brings up the DOP panel with Stereo Flip loaded. |
| Time Stretch |  | W -- Brings up the DOP panel with Time Stretch loaded. |

### Process Logical Preset

| Command | Default key (Windows) | Notes |
|---|---|---|
| Any logical preset |  | W -- Directly applies the relevant Logical Preset. |

### Process Plug-in

| Command | Default key (Windows) | Notes |
|---|---|---|
| Any plug-in |  | W -- Directly applies (using Direct Offline Processing) the relevant Plug-in on the selected audio event(s). |

### Process Project Logical Editor

| Command | Default key (Windows) | Notes |
|---|---|---|
| Any project logical preset |  | W -- Directly applies the relevant Project Logical Preset. |

### Project

| Command | Default key (Windows) | Notes |
|---|---|---|
| Colors | Alt+Shift+S | O11 -- Brings up the Project Colors Setup window. |
| Open Browser | Ctrl+B | O11 -- Opens the Project Browser window. |
| Open Markers | Ctrl+M | O11 -- Brings up the Markers window |
| Open Pool | Ctrl+P | O11 -- Brings up the Pool |
| Open Tempo Track | Ctrl+T | O11 -- Brings up the Tempo Track |
| Remove Selected Tracks | Shift+Delete | O11 -- Self-explanatory. |
| Set Track/Event Color | Alt+Shift+C | O11 -- Brings up the Colorize Selected Tracks Panel, to colorize selected tracks (and events). |
| Setup | Shift+S | O11 -- Brings up the Project Setup window. |
| Auto Fades Settings |  | W -- Brings up the “Auto Fades - Project” window, where we can select if auto fades will occur, and adjust their... |
| Beat Calculator |  | W -- Brings up the Beat Calculator window, where we can tap a tempo and insert it into the Tempo Track. |
| Bring To Front |  | W -- Brings the Project window to the front, and gives it focus. |
| Divide Track List |  | W -- Creates/Removes a line that divides the project window in two horizontal segments. |
| Duplicate Tracks |  | W -- Self-explanatory. |
| Folding: Fold Tracks |  | W -- Closes the selected folder(s). |
| Folding: Toggle Selected Track |  | W -- Opens/Closes ONE selected folder. |
| Folding: Toggle Tracks |  | W -- Opens/Closes ALL folders. |
| Folding: Unfold Tracks |  | W -- Opens the selected folder(s). |
| Move Selected Tracks to New Folder |  | W -- Self-explanatory. |
| Notepad |  | W -- Opens the Project Notepad |
| Open Layout… |  | W -- Opens the “Open Layout” window for scores. |
| Remove Empty Tracks |  | W -- Self-explanatory. |
| Select Track: Add Next |  | W -- Adds the next track to the selection. |
| Select Track: Add Prev |  | W -- Adds the previous track to the selection. |
| Select Track: Next |  | W -- Selects the next track. |
| Select Track: Prev |  | W -- Selects the previous track. |
| Set Timecode |  | W -- Brings up the Set Timecode at Cursor window, where we can choose the start time of the Timecode. |
| Tempo Detection… |  | W -- Brings up the Tempo Detection Panel. |
| Track Controls Settings |  | W -- Brings up the Track Controls Settings window, in which we can customize the information and buttons shown o... |
| Track Preset: Next |  | W -- Loads the next Track Preset. |
| Track Preset: Open Browser |  | W -- Opens the Track Preset Browser, to choose a Track Preset for the selected track. |
| Track Preset: Previous |  | W -- Loads the previous Track Preset. |
| VST Preset: Next |  | W -- Loads the next VST Preset (for Instruments) |
| VST Preset: Open Browser |  | W -- Opens the VST Preset Browser, to choose a VST Preset for the selected track. |
| VST Preset: Previous |  | W -- Loads the previous VST Preset (for Instruments) |

### Quantize Category

| Command | Default key (Windows) | Notes |
|---|---|---|
| Quantize | Q | O11 -- Applies quantize, using the current settings. |
| AudioWarp Quantize On/Off |  | W -- Enables/Disables AudioWarp Quantize. |
| Auto Quantize On/Off |  | W -- Enables/Disables Auto Quantize. |
| Create Groove Quantize Preset |  | W -- Creates a Groove Quantize Preset from the selection. |
| Freeze MIDI Quantize |  | W -- Per manual: Makes the start and end positions of MIDI events permanent. |
| Quantize MIDI Event Ends |  | W -- Self-explanatory. |
| Quantize MIDI Event Lengths |  | W -- Self-explanatory. |
| Quantize Panel |  | W -- Opens/Closes the floating Quantize Panel. |
| Reset Quantize |  | W -- What it says. |
| Select Next Quantize |  | W -- Selects next quantize value. |
| Select Prev Quantize |  | W -- Selects previous quantize value. |
| Set Quantize to 128th |  | W -- Sets Quantize Grid to 1/128 |
| Set Quantize to 16th |  | W -- Sets Quantize Grid to 1/16 |
| Set Quantize to 1th |  | W -- Sets Quantize Grid to 1/1 |
| Set Quantize to 2th |  | W -- Sets Quantize Grid to 1/2 |
| Set Quantize to 32th |  | W -- Sets Quantize Grid to 1/32 |
| Set Quantize to 4th |  | W -- Sets Quantize Grid to 1/4 |
| Set Quantize to 64th |  | W -- Sets Quantize Grid to 1/64 |
| Set Quantize to 8th |  | W -- Sets Quantize Grid to 1/8 |
| Soft Quantize On/Off |  | W; new in Cubase 11 -- Activates/Deactivates Soft Quantize. |
| Toggle Quantize Dotted |  | W -- Toggles Dotted for the currently selected quantize grid value. |
| Toggle Quantize Triplet |  | W -- Toggles Triplet for the currently selected quantize grid value. |

### Render in Place

| Command | Default key (Windows) | Notes |
|---|---|---|
| Render (with Current Settings) |  | W -- Directly renders the selection with the current render settings. |
| Render Settings... |  | W -- Brings up the "Render Selection" window, where we can adjust the settings, and then render if we want to. |

### Sample Editor

| Command | Default key (Windows) | Notes |
|---|---|---|
| Bypass Warping |  | W -- Bypasses the AudioWarp Section of the Inspector>Editor (Sample Editor) |
| Reanalyze Audio |  | W -- Reanalyzes the audio to prepare it for VariAudio Editing. |
| VariAudio - Bypass VariAudio |  | W -- Bypasses the VariAudio Section of the Inspector>Editor |
| VariAudio - Extract MIDI (no Dialog) |  | W -- Directly Extracts MIDI when Editing VariAudio, using the current settings for the extraction. |
| VariAudio - Extract MIDI… |  | W -- Brings up the Extract MIDI window, where the settings for extracting MIDI from Audio are made. |
| VariAudio - Quantize Pitch |  | W -- Quantizes Pitch. |
| VariAudio - Reset All Changes |  | W -- Resets All Changes for selection. |
| VariAudio - Reset Formant Shift Changes |  | W -- Resets changes made to the “Shift Formant” slider. |
| VariAudio - Reset Pitch Changes |  | W -- Resets changes made to the “Quantize Pitch” slider. |
| VariAudio - Reset Pitch Curve Changes |  | W -- Resets changes made to the “Straighten Curve” slider. |
| VariAudio - Reset Volume Changes |  | W -- Resets changes made to the “Volume” slider. |
| VariAudio - Reset Warp Changes |  | W -- Resets changes made to the segments’ starts and ends. |
| VariAudio - Show MIDI Reference Track |  | W -- Shows/Hide the MIDI reference track assigned. |
| VariAudio - Toggle Pitch Snap Mode |  | W -- Cycles between “Absolute”, "“Relative”, and “Off” for the Pitch Snap Mode. |
| VariAudio - Toggle Smart Control Mode |  | W -- Toggles between “Default” and “All” Smart Controls. |

### Score Align Elements

| Command | Default key (Windows) | Notes |
|---|---|---|
| Bottom |  | W -- Aligns symbols horizontally to the bottom. |
| Center Horizontally |  | W -- Aligns symbols to the center horizontally. |
| Center Vertically |  | W -- Aligns symblols to the center vertically. |
| Dynamics |  | W -- Aligns only dynamics. |
| Left |  | W -- Aligns symbols to the left. |
| Right |  | W -- Aligns symbols to the right. |
| Top |  | W -- Aligns symbols to the top. |

### Score Functions

| Command | Default key (Windows) | Notes |
|---|---|---|
| 100% |  | W -- ? I suspect this is Page Mode zoom, but it doesn’t do anything. |
| 120% |  | W -- ? I suspect this is Page Mode zoom, but it doesn’t do anything. |
| 200% |  | W -- ? I suspect this is Page Mode zoom, but it doesn’t do anything. |
| 300% |  | W -- ? I suspect this is Page Mode zoom, but it doesn’t do anything. |
| 400% |  | W -- ? I suspect this is Page Mode zoom, but it doesn’t do anything. |
| 50% |  | W -- ? I suspect this is Page Mode zoom, but it doesn’t do anything. |
| 600% |  | W -- ? I suspect this is Page Mode zoom, but it doesn’t do anything. |
| 75% |  | W -- ? I suspect this is Page Mode zoom, but it doesn’t do anything. |
| Auto Group Notes |  | W -- Automatically groups notes. |
| Auto Layout |  | W -- Brings up the Auto Layout window. |
| Auto Layout: Bars and Staves |  | W -- Directly applies Auto Layout with the Bars and Staves option. |
| Auto Layout: Hide All Empty Staves |  | W -- Directly applies Auto Layout with the “Hide Empty Staves>All Staves” option. |
| Auto Layout: Hide Empty Staves |  | W -- Directly applies Auto Layout with the “Hide Empty Staves” option . |
| Auto Layout: Move All Bars |  | W -- Directly applies Auto Layout with the “Move Bars>All Staves” option. |
| Auto Layout: Move All Staves |  | W -- Directly applies Auto Layout with the “Move Staves>All Staves” option. |
| Auto Layout: Move Bars |  | W -- Directly applies Auto Layout with the “Move Bars” option. |
| Auto Layout: Move Staves |  | W -- Directly applies Auto Layout with the “Move Staves” option. |
| Auto Layout: Optimize All |  | W -- Directly applies Auto Layout with the “Optimize All” option. |
| Auto Layout: Spread All Pages |  | W -- Directly applies Auto Layout with the “Spread All Pages” option. |
| Auto Layout: Spread Page |  | W -- Directly applies Auto Layout with the “Spread Page” option. |
| Brillenbass… |  | W -- I never encountered this terminology before. |
| Build Accelerando… |  | W -- Brings up a “Grouping” window to select the starting and end values, then creates a feathered “accelerando”... |
| Build N-Tuplet… |  | W -- Brings up the Tuplets window, to build the desired tuplet. |
| Build Repeat… |  | W -- Brings up a “Grouping” window to select the value, and then applies single-note tremolos to the selected no... |
| Build Trill… |  | W -- Brings up a “Build Trill” window, to build a trill. |
| Clear Bar |  | W -- Clears the selected bars. |
| Convert to Grace Note |  | W -- Converts the selected notes to grace notes. |
| Display Markers |  | W -- Displays Markers in the score. |
| Enharmonic Shift : off (automatic) |  | W -- Turns off enharmonic shift and returns to the automatic enharmonic spelling. |
| Enharmonic Shift: # |  | W -- Respells the selected notes enharmonically using sharps, if possible. |
| Enharmonic Shift: ## |  | W -- Respells the selected notes enharmonically using double sharps, if possible. |
| Enharmonic Shift: () |  | W -- Encloses (cautionary) accidentals in parentheseis. |
| Enharmonic Shift: ? |  | W -- Spells all accidentals for selected notes. |
| Enharmonic Shift: b |  | W -- Respells the selected notes enharmonically using flats, if possible. |
| Enharmonic Shift: bb |  | W -- Respells the selected notes enharmonically using double flats, if possible. |
| Enharmonic Shift: no (hide) |  | W -- Hides all accidentals for the selected notes. |
| Explode |  | W -- Brings up an Explode winodw, to adjust the settings for the explosion. |
| Extract Voices |  | W -- Like above, but tracks are created for each voice assigned. |
| Flip |  | W -- Flips stems. |
| Font Settings, Set 1 - x |  | W -- Applies set “x’s” font settings to the selected text. |
| Font Settings, Set 10 - x |  | W -- Applies set “x’s” font settings to the selected text. |
| Font Settings, Set 11 - x |  | W -- Applies set “x’s” font settings to the selected text. |
| Font Settings, Set 12 - x |  | W -- Applies set “x’s” font settings to the selected text. |
| Font Settings, Set 13 - x |  | W -- Applies set “x’s” font settings to the selected text. |
| Font Settings, Set 14 - x |  | W -- Applies set “x’s” font settings to the selected text. |
| Font Settings, Set 15 - x |  | W -- Applies set “x’s” font settings to the selected text. |
| Font Settings, Set 16 - x |  | W -- Applies set “x’s” font settings to the selected text. |
| Font Settings, Set 2 - x |  | W -- Applies set “x’s” font settings to the selected text. |
| Font Settings, Set 3 - x |  | W -- Applies set “x’s” font settings to the selected text. |
| Font Settings, Set 4 - x |  | W -- Applies set “x’s” font settings to the selected text. |
| Font Settings, Set 5 - x |  | W -- Applies set “x’s” font settings to the selected text. |
| Font Settings, Set 6 - x |  | W -- Applies set “x’s” font settings to the selected text. |
| Font Settings, Set 7 - x |  | W -- Applies set “x’s” font settings to the selected text. |
| Font Settings, Set 8 - x |  | W -- Applies set “x’s” font settings to the selected text. |
| Font Settings, Set 9 - x |  | W -- Applies set “x’s” font settings to the selected text. |
| Force Update |  | W -- Forces a redraw of the whole page. |
| Get Info |  | W -- Multifunctional key. |
| Group Notes |  | W -- Groups the selected notes. |
| Hide |  | W -- Hides/shows the selected element. |
| Insert Slur |  | W -- Inserts a slur over the selected notes. |
| Insert Voice: 1 |  | W -- “Arms” Voice 1. |
| Insert Voice: 2 |  | W -- “Arms” Voice 2. |
| Insert Voice: 3 |  | W -- “Arms” Voice 3. |
| Insert Voice: 4 |  | W -- “Arms” Voice 4. |
| Insert Voice: Next |  | W -- “Arms” the next Voice. |
| Insert Voice: Previous |  | W -- “Arms” the previous Voice. |
| Make Chord Symbols |  | W -- Makes Chord Symbols out of the selected notes. |
| Marker Track to Form |  | W -- If you have insert any markers, giving this command will put them in the score as rehearsal marks, with dou... |
| Merge All Staves |  | W -- Merges up to four different staves into one staff, by assigning each staff a voice from 1 to 4. |
| Move To String 1 |  | W -- When working with tablature, you can move a note on other strings to string 1. |
| Move To String 10 |  | W -- When working with tablature, you can move a note on other strings to string 10. |
| Move To String 11 |  | W -- When working with tablature, you can move a note on other strings to string 11. |
| Move To String 12 |  | W -- When working with tablature, you can move a note on other strings to string 12. |
| Move To String 2 |  | W -- When working with tablature, you can move a note on other strings to string 2. |
| Move To String 3 |  | W -- When working with tablature, you can move a note on other strings to string 3. |
| Move To String 4 |  | W -- When working with tablature, you can move a note on other strings to string 4. |
| Move To String 5 |  | W -- When working with tablature, you can move a note on other strings to string 5. |
| Move To String 6 |  | W -- When working with tablature, you can move a note on other strings to string 6. |
| Move To String 7 |  | W -- When working with tablature, you can move a note on other strings to string 7. |
| Move To String 8 |  | W -- When working with tablature, you can move a note on other strings to string 8. |
| Move To String 9 |  | W -- When working with tablature, you can move a note on other strings to string 9. |
| Move To Voice 1 |  | W -- Moves selected note(s) to Voice 1, provided staff settings allow. |
| Move To Voice 2 |  | W -- Moves selected note(s) to Voice 2, provided staff settings allow. |
| Move To Voice 3 |  | W -- Moves selected note(s) to Voice 3, provided staff settings allow. |
| Move To Voice 4 |  | W -- Moves selected note(s) to Voice 4, provided staff settings allow. |
| Move To Voice 5 |  | W -- Moves selected note(s) to Voice 5, provided staff settings allow. |
| Move To Voice 6 |  | W -- Moves selected note(s) to Voice 6, provided staff settings allow. |
| Move To Voice 7 |  | W -- Moves selected note(s) to Voice 7, provided staff settings allow. |
| Move To Voice 8 |  | W -- Moves selected note(s) to Voice 8, provided staff settings allow. |
| Number of Bars |  | W -- Brings up “Number of Bars” window, where we can choose how many bars will fit per system in Page Mode. |
| One down |  | W -- Moves to the next HIGHER Voice. |
| One up |  | W -- Moves to the next LOWER Voice. |
| Paste Note Attributes |  | W -- If you copy a note that is marked with say, tenuto, staccato and marcato and then use this command on an un... |
| Position Panel |  | W -- Brings up the Position Info panel. |
| Reset Layout… |  | W -- Brings up the Reset Layout window. |
| Score Notes to MIDI |  | W -- This command will transform the actual MIDI part to be EXACTLY as the score. |
| Show Bar Repeat Sign |  | W -- Places the “repeat previous bar” musical symbol in the selected bars. |
| Show Chord Track |  | W -- Shows/Hides the Chord Track. |
| Show Regular Notation |  | W -- If you have a selection transformed to rhythmic notation, you can make it “Show Regular Notation” again wit... |
| Show Rhythmic Notation |  | W -- Takes a selection and makes it into Rhythmic Notation. |
| Spacer and Hidden to Layout |  | W -- The “Spacer” part is not clear to me. |
| Verse 1 |  | W -- Moves the selected lyrics to the 1st verse. |
| Verse 2 |  | W -- Moves the selected lyrics to the 2nd verse. |
| Verse 3 |  | W -- Moves the selected lyrics to the 3rd verse. |
| Verse 4 |  | W -- Moves the selected lyrics to the 4th verse. |
| Verse 5 |  | W -- Moves the selected lyrics to the 5th verse. |
| Verse 6 |  | W -- Moves the selected lyrics to the 6th verse. |

### Score Meter Scale

| Command | Default key (Windows) | Notes |
|---|---|---|
| 100% |  | W -- Zooms to 100% both in Edit Mode, and Page Mode. |
| 120% |  | W -- Zooms to 120% both in Edit Mode, and Page Mode. |
| 200% |  | W -- Zooms to 200% both in Edit Mode, and Page Mode. |
| 300% |  | W -- Zooms to 300% both in Edit Mode, and Page Mode. |
| 400% |  | W -- Zooms to 400% both in Edit Mode, and Page Mode. |
| 50% |  | W -- Zooms to 50% both in Edit Mode, and Page Mode. |
| 600% |  | W -- Zooms to 600% both in Edit Mode, and Page Mode. |
| 75% |  | W -- Zooms to 75% both in Edit Mode, and Page Mode. |
| CM |  | W -- Changes the Page Mode ruler to centimeters. |
| Edit Mode: 100% |  | W -- Zooms to 100% when in Edit Mode only. |
| Edit Mode: 150% |  | W -- Zooms to 150% when in Edit Mode only. |
| Edit Mode: 200% |  | W -- Zooms to 200% when in Edit Mode only. |
| Edit Mode: 50% |  | W -- Zooms to 50% when in Edit Mode only. |
| Edit Mode: 80% |  | W -- Zooms to 80% when in Edit Mode only. |
| Fit Page |  | W -- In Page Mode, fits the whole page to the screen. |
| Fit Width |  | W -- In Page Mode, fits the width of the page to the screen. |
| Hide Unused |  | W -- In Edit Mode, Hides Unused staves. |
| Inch |  | W -- Changes the Page Mode ruler to inches. |
| Off |  | W -- Removes the Page Mode ruler. |
| PT |  | W -- Changes the Page Mode ruler to Points. |

### Score Symbol Editor

| Command | Default key (Windows) | Notes |
|---|---|---|
| 100% |  | W -- Zooms to 100% in the Symbol Editor |
| 200% |  | W -- Zooms to 200% in the Symbol Editor |
| 400% |  | W -- Zooms to 400% in the Symbol Editor |
| 600% |  | W -- Zooms to 600% in the Symbol Editor |
| 800% |  | W -- Zooms to 800% in the Symbol Editor |
| Align Bottom |  | W -- Aligns selection in the Symbol Editor to the bottom. |
| Align Center Horizontally |  | W -- Aligns selection in the Symbol Editor in a row, horizontally. |
| Align Center Vertically |  | W -- Aligns selection in the Symbol Editor in a column, vertically. |
| Align Left |  | W -- Aligns the left sides of the selection in the Symbol Editor, vertically. |
| Align Right |  | W -- Aligns the right sides of the selection in the Symbol Editor, vertically. |
| Align Top |  | W -- Aligns the top sides of the selection in the Symbol Editor, horizontally. |
| Bring To Front |  | W -- Brings selection to front. |
| Delete Symbol |  | W -- Deletes the selected symbol on the left. |
| Export Symbol… |  | W -- Brings up the “Eport Graphics” (x missing) window, to export the selected symbol. |
| Export User Symbols… |  | W -- Brings up the “Save Palette…” window, to export the whole palette. |
| Flip +90 |  | W -- Flips the current selection 90 degrees clockwise. |
| Flip -90 |  | W -- Flips the current selection 90 degrees anticlockwise. |
| Group |  | W -- Makes the current selection of elements into a group. |
| Import Symbol… |  | W -- Brings up the “Import Graphics” window, to import a symbol. |
| Import User Symbols… |  | W -- Brings up the “Open Palette…” window, to import a whole palette. |
| Mirror horizontal |  | W -- Mirrors selection along the horizontal axis. |
| Mirror vertical |  | W -- Mirrors selection along the vertical axis. |
| New Symbol |  | W -- Starts a new symbol. |
| Send to Back |  | W -- Sends selection to the back. |
| Ungroup |  | W -- If you have made a selection into a group before, you can disband the group and go back to having independe... |

### Score Symbol Palettes

| Command | Default key (Windows) | Notes |
|---|---|---|
| Chord Symbols |  | W -- Brings up the “Chord Symbols” palette. |
| Clef |  | W -- Brings up the “Clef” palette. |
| Clef etc. |  | W -- Brings up the “Clef etc.” palette. |
| Dynamic Mapping |  | W -- Brings up the “Dynamic Mapping” palette. |
| Dynamics |  | W -- Brings up the “Dynamics” palette. |
| Expression Map |  | W -- Brings up the “Expression Map” palette. |
| Favorites |  | W -- Brings up the “Favorites” palette. |
| Form Symbols |  | W -- Brings up the “Form Symbols” palette. |
| Guitar Symbols |  | W -- Brings up the “Guitar Symbols” palette. |
| Keys |  | W -- Brings up the “Keys” palette. |
| Line/Trill |  | W -- Brings up the “Line/Trill” palette. |
| Note Symbols |  | W -- Brings up the “Note Symbols” palette. |
| Other |  | W -- Brings up the “Other” palette. |
| Time Sign |  | W -- Brings up the “Time Sign” palette. |
| User Symbols |  | W -- Brings up the “User Symbols” palette. |
| Words |  | W -- Brings up the “Words” palette. |

### Scores

| Command | Default key (Windows) | Notes |
|---|---|---|
| Auto Group Notes |  | W -- ? This command does nothing for me. |
| Computer Keyboard Input On/Off |  | W; new in Cubase 11 -- Self-explanatory |
| Find and Replace… |  | W -- Brings up the “Find and Replace” window, where we can Find and Replace text throughout the score. |
| Lyrics from Clipboard |  | W -- If you have some text copied to the clipboard, you can select a note and give this command to insert this t... |
| Move to Next Page |  | W -- Moves the selected system to the next page. |
| Move to Previous Page |  | W -- Moves the selected system to the previous page. |
| Note Editing Overlay On/Off |  | W; new in Cubase 11 -- Brings up an overlay that sits above/below each bar, from which we can modify MIDI length, Display duration... |
| Page Mode |  | W -- Switches between Page Mode/Edit Mode. |
| Score Editor in Lower Zone: Toggle Inspector |  | W -- ? This command does nothing for me. |
| Settings… |  | W -- Brings up the “Score Settings” window. |
| Staff Setup |  | W -- Brings up the “Score Settings” window. |
| Text from Clipboard |  | W -- If you have some text copied to the clipboard, you can select some text and give this command to replace it... |
| User Symbols… |  | W -- Directly opens the “User Symbols Editor”. |

### Scores Statusbar

| Command | Default key (Windows) | Notes |
|---|---|---|
| Toggle Filter: Bar Handles |  | W -- Self Explanatory. |
| Toggle Filter: Cutflag |  | W -- Self Explanatory. |
| Toggle Filter: Grouping |  | W -- Self Explanatory. |
| Toggle Filter: Hidden Notes |  | W -- Self Explanatory. |
| Toggle Filter: Hide |  | W -- Self Explanatory. |
| Toggle Filter: Layout Tool |  | W -- Self Explanatory. |
| Toggle Filter: Quantize |  | W -- Self Explanatory. |
| Toggle Filter: Split Rests |  | W -- Self Explanatory. |
| Toggle Filter: Stems/Beams |  | W -- Self Explanatory. |

### Set Insert Length

| Command | Default key (Windows) | Notes |
|---|---|---|
| 1/1 | Alt+1 | O11 -- Sets Insert Length to whole note. |
| 1/128 | Alt+8 | O11 -- Sets Insert Length to hundred-and-twenty-eighth note. |
| 1/16 | Alt+5 | O11 -- Sets Insert Length to sixteenth note. |
| 1/2 | Alt+2 | O11 -- Sets Insert Length to half note. |
| 1/32 | Alt+6 | O11 -- Sets Insert Length to thirty-second note. |
| 1/4 | Alt+3 | O11 -- Sets Insert Length to quarter note. |
| 1/64 | Alt+7 | O11 -- Sets Insert Length to sixty-fourth note. |
| 1/8 | Alt+4 | O11 -- Sets Insert Length to eighth note. |
| Toggle Dotted | Alt+. | O11 -- Adds/Removes dot to/from the current insert value. |
| Toggle Triplet | Alt+, | O11 -- Modifies current insert length value to be triplets. |

### Tool

| Command | Default key (Windows) | Notes |
|---|---|---|
| Combine Selection Tools On/Off | Alt+Shift+1 | O11 -- Activates/Deactivates the combined Select/Range tools. |
| Draw Tool | 8 | O11 -- Selects the Draw Tool |
| Drumstick Tool | 0 | O11 -- Selects the Drumstick Tool of the Drum Editor. |
| Erase Tool | 5 | O11 -- Selects the Erase Tool |
| Glue Tool | 4 | O11 -- Selects the Glue Tool. |
| Mute Tool | 7 | O11 -- Selects the Mute Tool |
| Next Tool | F10 | O11 -- Selects the next tool, depending on which window has focus. |
| Object Selection Tool | 1 | O11 -- Selects the Object Selection Tool. |
| Play Tool | 9 | O11 -- Selects the Play Tool. |
| Previous Tool | F9 | O11 -- Selects the previous tool, depending on which window has focus. |
| Range Selection Tool | 2 | O11 -- Selects the Range Selection Tool. |
| Split Tool | 3 | O11 -- Selects the Split Tool. |
| Zoom Tool | 6 | O11 -- Selects the Zoom Tool. |
| Audio Tempo Definition Tool |  | W -- In Sample Editor, under Definition, there exists Manual Adjust. |
| Color Tool |  | W -- Selects the color tool. |
| Comp Tool |  | W -- Selects the comp tool. |
| Curve Tool |  | W -- Selects the curve tool. |
| Cut Tool |  | W -- Selects the Cut Notes Tool of the Score Editor. |
| Display Quantize Tool |  | W -- Selects the Display Quantize Tool of the Score Editor. |
| Export Range Tool |  | W -- Selects the Export Range Tool of the Score Editor. |
| Free Warp Tool |  | W -- In Sample Editor, under AudioWarp, there exists Free Warp. |
| Hitpoint Tool |  | W -- In Sample Editor, under Hitpoints, there exists Edit Hitpoints. |
| Insert Note Tool |  | W -- Selects the Insert Note Tool of the Score Editor. |
| Layout Tool |  | W -- Selects the Layout Tool of the Score Editor. |
| Object Selection Tool: Normal Sizing |  | W -- Directly selects the “Normal Sizing” Mode of the Selection Tool. |
| Object Selection Tool: Sizing Applies Time Stretch |  | W -- Directly selects the “Sizing Applies Time Stretch” Mode of the Selection Tool. |
| Object Selection Tool: Sizing Moves Content |  | W -- Directly selects the “Sizing Moves Content” Mode of the Selection Tool. |
| Pop-up Toolbox |  | W -- Brings up the Pop-up Toolbox at the mouse cursor’s position. |
| Score Zoom Tool |  | W -- Selects the Score Zoom Tool. |
| Scrub Tool |  | W -- Selects the Scrub Tool of the Sample Editor. |
| TimeWarp Tool |  | W -- Selects the TimeWarp Tool. |
| Tool 1 |  | W -- Depending on which window has focus, selects the first tool on the toolbar. |
| Tool 10 |  | W -- Depending on which window has focus, selects the tenth tool on the toolbar. |
| Tool 2 |  | W -- Depending on which window has focus, selects the second tool on the toolbar. |
| Tool 3 |  | W -- Depending on which window has focus, selects the third tool on the toolbar. |
| Tool 4 |  | W -- Depending on which window has focus, selects the fourth tool on the toolbar. |
| Tool 5 |  | W -- Depending on which window has focus, selects the fifth tool on the toolbar. |
| Tool 6 |  | W -- Depending on which window has focus, selects the sixth tool on the toolbar. |
| Tool 7 |  | W -- Depending on which window has focus, selects the seventh tool on the toolbar. |
| Tool 8 |  | W -- Depending on which window has focus, selects the eighth tool on the toolbar. |
| Tool 9 |  | W -- Depending on which window has focus, selects the ninth tool on the toolbar. |
| Trim Tool |  | W -- Selects the Trim Tool of the Key Editor. |
| VariAudioTool |  | W -- In Sample Editor, under VariAudio, there exists Edit VariAudio. |

### Track Versions

| Command | Default key (Windows) | Notes |
|---|---|---|
| Duplicate Version | Ctrl+Shift+D | O11 -- Duplicates the current version. |
| New Version | Ctrl+Shift+N | O11 -- Creates a New Version. |
| Next Version | Ctrl+Shift+H | O11 -- Activates the next version. |
| Previous Version | Ctrl+Shift+G | O11 -- Activates the previous version. |
| Assign Common Version ID |  | W -- Assign a Common Version ID to two or more tracks. |
| Create Lanes from Versions |  | W -- When a track has more than one versions, this command will create one more version that will have all previ... |
| Create Versions from Lanes |  | W -- When a track has more than one lanes, this command will create as many new versions as there are lanes. |
| Delete Inactive Versions of All Tracks |  | W -- A project wide version cleaner. |
| Delete Inactive Versions of Selected Tracks |  | W -- If you have settled on the best version for a track and you feel you won’t be needing the other versions an... |
| Delete Version |  | W -- Deletes the currently active version. |
| Rename Version |  | W -- Renames the active version. |
| Select Tracks with Same Version ID |  | W -- If you have used “Assign Common Version ID” to some tracks, you can then use this command to select them. |

### Transport

| Command | Default key (Windows) | Notes |
|---|---|---|
| Activate External Sync | Alt+Shift+T | O11 -- Activates/Deactivates External Synchronization |
| Activate Metronome | C | O11 -- Activates/Deactivates the metronome click. |
| Activate Punch In | I | O11 -- Activates/Deactivates Punch In. |
| Activate Punch Out | O | O11 -- Activates/Deactivates Punch Out. |
| Cycle | Num / | O11 -- Activates/Deactivates the Cycle (Loop). |
| Enter Left Locator | Shift+L | O11 -- Takes you straight to the left locator’s input field. |
| Enter Locator Range Duration | Shift+D | O11 -- Brings up a little panel where you can directly specify the cycle’s (loop’s, locators’ range) Duration. |
| Enter Project Cursor Position | Shift+P | O11 -- Takes you straight to the project cursor’s input field. |
| Enter Punch In Position | Shift+I | O11 -- Brings up a little panel where you can directly specify the punch in and punch out positions, as well as lo... |
| Enter Punch Out Position | Shift+O | O11 -- Brings up a little panel where you can directly specify the punch in and punch out positions, as well as lo... |
| Enter Right Locator | Shift+R | O11 -- Takes you straight to the right locator’s input field. |
| Enter Tempo | Shift+T | O11 -- Brings up a little panel where you can set the tempo, the time signature and activate/deactivate the tempo... |
| Enter Time Signature | Shift+C | O11 -- Brings up a little panel where you can set the tempo, the time signature and activate/deactivate the tempo... |
| Exchange Time Formats | . | O11 -- Exchanges Time Formats between “Bars+Beats” and “Seconds”. |
| Fast Forward | Shift+Num + | O11 -- Self Explanatory. |
| Fast Rewind | Shift+Num - | O11 -- Self Explanatory. |
| Forward | Num + | O11 -- Self Explanatory. |
| Go to Left Locator | Num 1 | O11 -- Sends the project cursor to the left locator. |
| Go to Project Start | Num . / Num , / Num ; | O11; Num , or Num ; depends on keyboard layout (decimal key) -- Sends the project cursor to the very start of the project. |
| Go to Right Locator | Num 2 | O11 -- Sends the project cursor to the right locator. |
| Insert Marker | Insert | O11; Manual: "Insert Marker (Windows only)" -- Inserts a marker at the cursor’s position. |
| Locate Next Event | N | O11 -- Sends the project cursor to the next event’s start/end. |
| Locate Next Hitpoint | Alt+N | O11 -- Sends the project cursor to the next hitpoint. |
| Locate Next Marker | Shift+N | O11 -- Sends the project cursor to the next marker. |
| Locate Previous Event | B | O11 -- Sends the project cursor to the previous event’s end/start. |
| Locate Previous Hitpoint | Alt+B | O11 -- Sends the project cursor to the previous hitpoint. |
| Locate Previous Marker | Shift+B | O11 -- Sends the project cursor to the previous marker. |
| Locate Selection Start | L | O11 -- Sends the project cursor to the selection’s start. |
| Locators to Selection | P | O11 -- Sets the Left Locator to the start of the selection, and the Right Locator to the end of the selection. |
| Loop Selection | Alt+P | O11 -- When you have made a selection and give this command, the locators will be set to the selection (like press... |
| MIDI Retrospective Record: Insert from All MIDI Inputs | Shift+Num * | O11; The 11.0 PDF misprints this as "Shift - Num - -*"; Shift+Num * per the wiki -- Inserts (at the cursor’s position) what’s currently recorded into the buffer from ALL MIDI inputs. |
| Nudge Cursor Left | Ctrl+Num - | O11 -- Nudges (moves) the project cursor left. |
| Nudge Cursor Right | Ctrl+Num + | O11 -- Nudges (moves) the project cursor right. |
| Panel | F2 | O11; Manual: "Panel (Transport panel)" -- Brings up the Transport Panel. |
| Play Selection Range | Alt+Space | O11 -- When you have made a selection and give this command, only this selection will be played. |
| Recall Cycle Marker 1 | Shift+Num 1 | O11 -- Sets the locators to cycle marker 1. |
| Recall Cycle Marker 2 | Shift+Num 2 | O11 -- Sets the locators to cycle marker 2. |
| Recall Cycle Marker 3 | Shift+Num 3 | O11 -- Sets the locators to cycle marker 3. |
| Recall Cycle Marker 4 | Shift+Num 4 | O11 -- Sets the locators to cycle marker 4. |
| Recall Cycle Marker 5 | Shift+Num 5 | O11 -- Sets the locators to cycle marker 5. |
| Recall Cycle Marker 6 | Shift+Num 6 | O11 -- Sets the locators to cycle marker 6. |
| Recall Cycle Marker 7 | Shift+Num 7 | O11 -- Sets the locators to cycle marker 7. |
| Recall Cycle Marker 8 | Shift+Num 8 | O11 -- Sets the locators to cycle marker 8. |
| Recall Cycle Marker 9 | Shift+Num 9 | O11 -- Sets the locators to cycle marker 9. |
| Record | Num * | O11 -- Self Explanatory. |
| Rewind | Num - | O11 -- Self explanatory. |
| Set Left Locator to Project Cursor Position | Ctrl+Num 1 | O11 -- Sets the coordinates of the Left Locator to be those of the current position of the project cursor. |
| Set Marker 1 | Ctrl+1 | O11 -- Inserts marker number 1. |
| Set Marker 2 | Ctrl+2 | O11 -- Inserts marker number 2. |
| Set Marker 3 | Ctrl+Num 3 / Ctrl+3 | O11 -- Inserts marker number 3. |
| Set Marker 4 | Ctrl+Num 4 / Ctrl+4 | O11 -- Inserts marker number 4. |
| Set Marker 5 | Ctrl+Num 5 / Ctrl+5 | O11 -- Inserts marker number 5. |
| Set Marker 6 | Ctrl+Num 6 / Ctrl+6 | O11 -- Inserts marker number 6. |
| Set Marker 7 | Ctrl+Num 7 / Ctrl+7 | O11 -- Inserts marker number 7. |
| Set Marker 8 | Ctrl+Num 8 / Ctrl+8 | O11 -- Inserts marker number 8. |
| Set Marker 9 | Ctrl+Num 9 / Ctrl+9 | O11 -- Inserts marker number 9. |
| Set Right Locator to Project Cursor Position | Ctrl+Num 2 | O11 -- Sets the coordinates of the Right Locator to be those of the current position of the project cursor. |
| Start | Enter | O11; Enter = numeric-keypad Enter -- Self explanatory |
| StartStop | Space | O11 -- Self explanatory |
| Stop | Num 0 | O11 -- Self explanatory |
| To Marker 1 | Shift+1 | O11; in official 11 default list, not in the wiki |
| To Marker 2 | Shift+2 | O11; in official 11 default list, not in the wiki |
| To Marker 3 | Num 3 / Shift+3 | O11; in official 11 default list, not in the wiki |
| To Marker 4 | Num 4 / Shift+4 | O11; in official 11 default list, not in the wiki |
| To Marker 5 | Num 5 / Shift+5 | O11; in official 11 default list, not in the wiki |
| To Marker 6 | Num 6 / Shift+6 | O11; in official 11 default list, not in the wiki |
| To Marker 7 | Num 7 / Shift+7 | O11; in official 11 default list, not in the wiki |
| To Marker 8 | Num 8 / Shift+8 | O11; in official 11 default list, not in the wiki |
| To Marker 9 | Num 9 / Shift+9 | O11; in official 11 default list, not in the wiki |
| Audio Record Mode |  | W -- Cycles through Audio Recording Modes “Keep History”, “Cycle History + Replace” and “Replace”. |
| Auto Quantize in Record |  | W -- MIDI only. |
| Exchange Left & Right Locator Positions |  | W -- The position of the left locator becomes the position of the right locator, and the position of the right l... |
| Go to Project End |  | W -- Sends the project cursor to the end of the project. |
| Go to Punch In Position |  | W -- Sends the project cursor to the punch in’s position. |
| Go to Punch Out Position |  | W -- Sends the project cursor to the punch out’s position. |
| Insert Cycle Marker |  | W -- Inserts a cycle marker at the current cycle (loop, locators range). |
| Jog Left |  | W -- Jogs to the left. |
| Jog Right |  | W -- Jogs to the right. |
| Locate Selection End |  | W -- Sends the project cursor to the selection’s end. |
| Lock Punch Points to Locators |  | W -- Self-explanatory. |
| Lock Record |  | W -- Giving this command after you’ve started recording will Lock the record button. |
| Metronome Setup |  | W -- Brings up the Metronome Setup window. |
| MIDI Cycle Record Mode |  | W -- Cycles the MIDI Cycle Record Mode between “Mix”, “Overwrite”, “Keep Last”, “Stacked” and “Mix-Stacked (No M... |
| MIDI Record Mode |  | W -- Cycle the MIDI Record Mode between “New Parts”, “Merge” and “Replace”. |
| MIDI Retrospective Record: Empty All Buffers |  | W -- When you play notes on a keyboard without recording, these go into the “buffer”. |
| MIDI Retrospective Record: Insert from Track Input as Cycle Recording |  | W -- If you jam with your keyboard over a set cycle (loop, locators range) but you didn’t press record, you can... |
| MIDI Retrospective Record: Insert from Track Input as Linear Recording |  | W -- If you jam with your keyboard but you didn’t press record, you can use this command to insert what you’ve p... |
| Nudge +1 Bar |  | W -- Nudges (moves) the project cursor one bar forward. |
| Nudge +1 Frame |  | W -- Nudges (moves) the project cursor one frame forward. |
| Nudge -1 Bar |  | W -- Nudges (moves) the project cursor one bar back. |
| Nudge -1 Frame |  | W -- Nudges (moves) the project cursor one frame back. |
| Play from Selection End |  | W -- When you have made a selection and give this command, the project will start playing from the end of that s... |
| Play from Selection Start |  | W -- When you have made a selection and give this command, the project will start playing from the start of that... |
| Play until Next Marker |  | W -- When you give this command, the project will be played up to the next marker. |
| Play until Selection End |  | W -- When you have made a selection and give this command, the project will stop playing at the end of that sele... |
| Play until Selection Start |  | W -- When you have made a selection and give this command, the project will stop playing at the start of that se... |
| Post-roll from Selection End |  | W -- When you have made a selection and give this command, playback will start from the end of that selection an... |
| Post-roll from Selection Start |  | W -- When you have made a selection and give this command, playback will start from the start of that selection... |
| Pre-roll to Selection End |  | W -- When you have made a selection and give this command, playback will start from the end of that selection mi... |
| Pre-roll to Selection Start |  | W -- When you have made a selection and give this command, playback will start from the start of that selection... |
| Project Synchronization Setup |  | W -- Brings up the Project Synchronization Setup window. |
| Recall Cycle Marker X |  | W -- Brings up a little window where we type the number of the cycle marker to set the locators to. |
| Record: Punch In & Out/Re-Record |  | W -- Switches between “Common Record Modes: Punch In/Out” and “Common Record Modes: Re-record” Comment: The way... |
| Record: Start at Cursor/Left Locator |  | W -- Switches between “Common Record Modes: Start Recording at Project Cursor Position” and “Common Record Modes... |
| Restart from Last Stop Position |  | W -- Sounds self explanatory. |
| Return to Start Position |  | W -- Sounds self explanatory. |
| Set Punch In to Project Cursor Position |  | W -- Sets the coordinates of Punch In’s position to be those of the current position of the project cursor. |
| Set Punch Out to Project Cursor Position |  | W -- Sets the coordinates of Punch Out’s position to be those of the current position of the project cursor. |
| Set Punch Points to Selection Range |  | W -- Sets the Punch In and Punch Out position to the selection. |
| Shuttle Play 1/2x |  | W -- Self explanatory. |
| Shuttle Play 1/4x |  | W -- Self explanatory. |
| Shuttle Play 1/8x |  | W -- Self explanatory. |
| Shuttle Play 1x |  | W -- Self explanatory. |
| Shuttle Play 2x |  | W -- Self explanatory. |
| Shuttle Play 4x |  | W -- Self explanatory. |
| Shuttle Play 8x |  | W -- Self explanatory. |
| Shuttle Play Reverse 1/2x |  | W -- Self explanatory. |
| Shuttle Play Reverse 1/4x |  | W -- Self explanatory. |
| Shuttle Play Reverse 1/8x |  | W -- Self explanatory. |
| Shuttle Play Reverse 1x |  | W -- Self explanatory. |
| Shuttle Play Reverse 2x |  | W -- Self explanatory. |
| Shuttle Play Reverse 4x |  | W -- Self explanatory. |
| Shuttle Play Reverse 8x |  | W -- Self explanatory. |
| StartStopPreview |  | W -- In Sample Editor, this command starts/stops the Audition. |
| To Cycle Marker 1 |  | W -- Sets the project cursor to the start of cycle marker 1. |
| To Cycle Marker 2 |  | W -- Sets the project cursor to the start of cycle marker 2. |
| To Cycle Marker 3 |  | W -- Sets the project cursor to the start of cycle marker 3. |
| To Cycle Marker 4 |  | W -- Sets the project cursor to the start of cycle marker 4. |
| To Cycle Marker 5 |  | W -- Sets the project cursor to the start of cycle marker 5. |
| To Cycle Marker 6 |  | W -- Sets the project cursor to the start of cycle marker 6. |
| To Cycle Marker 7 |  | W -- Sets the project cursor to the start of cycle marker 7. |
| To Cycle Marker 8 |  | W -- Sets the project cursor to the start of cycle marker 8. |
| To Cycle Marker 9 |  | W -- Sets the project cursor to the start of cycle marker 9. |
| To Cycle Marker X |  | W -- Brings up a little window where we type the number of the cycle marker on the left side of which the projec... |
| Toggle: Cycle follow when locating to Markers |  | W -- Determines what happens when locating to a marker (NOT a cycle marker). |
| Unlock Record |  | W -- Unlocks record if locked. |
| Use Post-roll |  | W -- Activates/Deactivates Post-roll. |
| Use Pre-/Post-Roll |  | W -- Activates/Deactivates both Pre-roll AND Post-roll. |
| Use Pre-roll |  | W -- Activates/Deactivates Pre-roll. |
| Use Precount |  | W -- Activates/Deactivates Precount. |
| Use Tempo Track |  | W -- Switches between using the Tempo Track and Fixed Tempo. |
| Use Video Follow Edit Mode |  | W -- Activates/Deactivates. |

### Video

| Command | Default key (Windows) | Notes |
|---|---|---|
| Mute all video tracks |  | W -- Mutes/Unmutes the Video Track. |

### VRPlayerRemote

| Command | Default key (Windows) | Notes |
|---|---|---|
| GoPro VR Player Remote |  | W -- Brings up the GoPro VR Player Remote. |

### Window Zones

| Command | Default key (Windows) | Notes |
|---|---|---|
| Show Next Page | Ctrl+Alt+Down / Page Down | O11 -- Self explanatory. |
| Show Next Tab | Ctrl+Alt+Right | O11 -- Self explanatory. |
| Show Previous Page | Ctrl+Alt+Up / Page Up | O11 -- Self explanatory. |
| Show Previous Tab | Ctrl+Alt+Left | O11 -- Self explanatory. |
| Show/Hide Info Line | Ctrl+I | O11 -- Self explanatory. |
| Show/Hide Left Zone | Ctrl+Alt+L / Alt+I | O11 -- Self explanatory. |
| Show/Hide Lower Zone | Ctrl+Alt+E / Ctrl+Alt+B | O11 -- Self explanatory. |
| Show/Hide Overview | Alt+O | O11 -- Self explanatory. |
| Show/Hide Right Zone | Ctrl+Alt+R | O11 -- Self explanatory. |
| Show/Hide Transport Zone | Ctrl+Alt+T | O11; Listed as "Show/Hide Transport Zone" in the 11.0.41 wiki -- Self explanatory. |
| Show/Hide Upper Zone | Ctrl+Alt+U | O11 -- Self explanatory. |
| Show/Hide Regions |  | W -- Self explanatory. |
| Show/Hide Status Line |  | W -- Self explanatory. |

### Windows

| Command | Default key (Windows) | Notes |
|---|---|---|
| Close All |  | W -- Self explanatory |
| Close All Plug-in Windows |  | W -- Self explanatory |
| Maximize |  | W -- Self explanatory |
| Minimize |  | W -- Self explanatory |
| Minimze All |  | W -- Self explanatory |
| Restore All |  | W -- Self explanatory |
| Select Next Plug-in Window |  | W -- Self explanatory |
| Show/Hide Desktop |  | W -- Self explanatory. |
| Show/Hide Plug-ins |  | W -- Self explanatory |

### Workspaces

| Command | Default key (Windows) | Notes |
|---|---|---|
| New | Ctrl+Num 0 | O11 -- Self explanatory. |
| No Workspace | Alt+Num 0 | O11 -- Unloads workspaces. |
| Update Workspace | Alt+U | O11 -- If you make changes to a workspace and then give this command, the workspace will be updated, and the chang... |
| Workspace 1 | Alt+Num 1 | O11 -- Directly launches Workspace 1 |
| Workspace 2 | Alt+Num 2 | O11 -- Directly launches Workspace 2 |
| Workspace 3 | Alt+Num 3 | O11 -- Directly launches Workspace 3 |
| Workspace 4 | Alt+Num 4 | O11 -- Directly launches Workspace 4 |
| Workspace 5 | Alt+Num 5 | O11 -- Directly launches Workspace 5 |
| Workspace 6 | Alt+Num 6 | O11 -- Directly launches Workspace 6 |
| Workspace 7 | Alt+Num 7 | O11 -- Directly launches Workspace 7 |
| Workspace 8 | Alt+Num 8 | O11 -- Directly launches Workspace 8 |
| Workspace 9 | Alt+Num 9 | O11 -- Directly launches Workspace 9 |
| Workspace X | Ctrl+Alt+Num 0 | O11 -- Brings up a little window in which we type the number of the workspace to load. |
| Organize |  | W -- Brings up the Workspaces Organizer Panel. |

### Zoom

| Command | Default key (Windows) | Notes |
|---|---|---|
| Zoom Full | Shift+F | O11 -- Zooms horizontally so that the whole project (start of first event to the end of the last event) fits on th... |
| Zoom In | H | O11 -- Zooms in horizontally. |
| Zoom in On Waveform Vertically | Alt+H | O11 -- Makes waveforms in events bigger. |
| Zoom In Tracks | Ctrl+Down | O11 -- This command acts upon the vertical size of the selected track(s), enlarging them by one row each time. |
| Zoom In Vertically | Shift+H | O11 -- This command actus upon the vertical size of all tracks, enlarging them by one row each time. |
| Zoom Out | G | O11 -- Zooms out horizontally. |
| Zoom Out of Waveform Vertically | Alt+G | O11 -- Makes waveforms in events smaller. |
| Zoom Out Tracks | Ctrl+Up | O11 -- This command acts upon the vertical size of the selected track(s), shrinking them by one row each time. |
| Zoom Out Vertically | Shift+G | O11 -- This command actus upon the vertical size of all tracks, shrinking them by one row each time. |
| Zoom to Event | Shift+E | O11 -- Zooms the corresponding editor to fit the selected event. |
| Zoom to Selection | Alt+S | O11 -- Zooms horizontally AND vertically, so that the current selection fits the screen. |
| Zoom Tracks Exclusive | Z | O11 -- Greatly increases the track height of the selected track(s). |
| Redo Zoom |  | W -- Redoes a Zoom Undo |
| Undo Zoom |  | W -- Undoes Zoom |
| Zoom 4 Tracks |  | W -- Zooms so that 4 tracks fit the screen vertically. |
| Zoom 8 Tracks |  | W -- Zooms so that 8 tracks fit the screen vertically. |
| Zoom Cycle Marker 1 |  | W -- Zooms to Cycle Marker 1 so that it fits the screen horizontally. |
| Zoom Cycle Marker 2 |  | W -- Zooms to Cycle Marker 2 so that it fits the screen horizontally. |
| Zoom Cycle Marker 3 |  | W -- Zooms to Cycle Marker 3 so that it fits the screen horizontally. |
| Zoom Cycle Marker 4 |  | W -- Zooms to Cycle Marker 4 so that it fits the screen horizontally. |
| Zoom Cycle Marker 5 |  | W -- Zooms to Cycle Marker 5 so that it fits the screen horizontally. |
| Zoom Cycle Marker 6 |  | W -- Zooms to Cycle Marker 6 so that it fits the screen horizontally. |
| Zoom Cycle Marker 7 |  | W -- Zooms to Cycle Marker 7 so that it fits the screen horizontally. |
| Zoom Cycle Marker 8 |  | W -- Zooms to Cycle Marker 8 so that it fits the screen horizontally. |
| Zoom Cycle Marker 9 |  | W -- Zooms to Cycle Marker 9 so that it fits the screen horizontally. |
| Zoom MEM |  | W -- This command MEMorizes the current zoom situation. |
| Zoom N Tracks |  | W -- Brings up a little window where we select the number of tracks. |
| Zoom Preset 1 |  | W -- Instantly recalls Zoom Preset 1. |
| Zoom Preset 2 |  | W -- Instantly recalls Zoom Preset 2. |
| Zoom Preset 3 |  | W -- Instantly recalls Zoom Preset 3. |
| Zoom Preset 4 |  | W -- Instantly recalls Zoom Preset 4. |
| Zoom Preset 5 |  | W -- Instantly recalls Zoom Preset 5. |
| Zoom to Locators |  | W -- Zooms to the locators’ position. |
| Zoom to Selection Horizontally |  | W -- This command will only zoom horizontally, so that the current selection fits the screen. |
| Zoom Tracks 1 Row |  | W -- Directly sets the track height to 1 row. |
| Zoom Tracks 2 Rows |  | W -- Directly sets the track height to 2 rows. |
| Zoom Tracks 3 Rows |  | W -- Directly sets the track height to 3 rows. |
| Zoom Tracks 4 Rows |  | W -- Directly sets the track height to 4 rows. |
| Zoom Tracks Full |  | W -- Shrinks the track height of all tracks, sot that they can all fit in one screen vertically. |
| Zoom Tracks Minimal |  | W -- Shrinks the track height of all tracks to minimal. |
| Zoom Tracks N Rows |  | W -- Brings up a “Type in number of rows” window, where we type the number of rows we wish all tracks to be in s... |
| Zoom ZAP |  | W -- Recalls the Zoom snapshot saved when you used “Zoom MEM”. |

## Later-version differences (for reference, from the Cubase 14 docs; NOT Cubase 11 defaults)

The Cubase 14 "Default Key Commands" page differs from the Cubase 11 list as follows:

| Cubase 14 command | Cubase 14 default | Cubase 11 status |
|---|---|---|
| Edit > Rename Selected Events | F2 | No default in 11. F2 is Transport > Panel. |
| Edit > Rename First Selected Track | Alt+F2 | Exists in 11 (wiki) with no default |
| Edit > Move Event Start/Range Start to Cursor | Ctrl+L | Called "Move to Cursor" in 11 |
| Edit > Move Events to Front | U | Called "Move to Front (Uncover)" in 11 |
| Project > Tap Tempo | Shift+Space | Not in the 11 default list |
| Project > Open Browser | (not listed) | Ctrl+B in 11 |
| Focus > Confirm / Edit / Next / Previous | Alt+Shift+Space / Ctrl+Alt+Return / Tab / Shift+Tab | 11: only the wiki gives Confirm = Alt+Return |
| Marker > Add Position Marker on Active Track | Insert | 11: Transport > Insert Marker = Insert |
| Transport > Loop Selection Solo / Play Selection Solo | Alt+Shift+P / Ctrl+Alt+Space | Not in 11 |
| Window Zones > Show/Hide Channel | Ctrl+Alt+C | Not in 11. Show/Hide Upper Zone (Ctrl+Alt+U in 11) is no longer listed. |
| Nudge > Top/Bottom Up/Down | Alt(+Shift)+Up/Down | Not in 11 |
| Devices > Audio Performance Monitor | F12 | Called "Audio Performance" in 11 |

## Key Commands.xml: location and format

### Where Cubase 11 stores key commands (Windows)

* **Active key commands and macros**: `%APPDATA%\Steinberg\Cubase 11_64\Key Commands.xml`, which expands to `C:\Users\<user>\AppData\Roaming\Steinberg\Cubase 11_64\Key Commands.xml`.
  * The Cubase 11 manual says that preference files are stored in `\Users\<user name>\AppData\Roaming\Steinberg\<program name>\`, and that the Start menu has a shortcut to this folder (Operation Manual, "Preferences" chapter).
  * The folder name `Cubase 11_64` is confirmed by the night tool's README, which gives `C:\Users\<user>\AppData\Roaming\Steinberg\Cubase 11_64\Key Commands.xml` for Cubase 11 (https://github.com/t5mat/night), and by forum posts that use the same `Cubase <ver>_64` pattern for 7, 8, 9.5 and 10.5. For example, https://forums.steinberg.net/t/key-commands-overview-as-html-page/108583 gives `%APPDATA%\Steinberg\Cubase 10.5_64`.
  * The 11 manual says that key commands "are stored as Preferences that are used for all your projects".
* **Saved key-command presets** (dialog > Presets > Store): `%APPDATA%\Steinberg\Cubase 11_64\Presets\KeyCommands\<preset name>.xml`. This comes from Steinberg's "Preferences of Cubase and Nuendo" page (https://www.steinberg.help/r/preferences-of-cubase-and-nuendo) and forum posts such as https://forums.steinberg.net/t/cubase-9-key-commands/95539. Loading a preset "replaces the current key command settings **and macros**" (Cubase 11 manual), so presets use the same format and include macros.
* **Factory presets** (Pro Tools, Logic Pro, Ableton Live, Sonar layouts) are in the program folder, e.g. `C:\Program Files\Steinberg\Cubase 11\Presets\KeyCommands\`. This path is inferred from the Cubase 15 layout `Program Files\Steinberg\Cubase 15\Presets\KeyCommands\...` and was not checked for 11.
* The Profile Manager (Cubase 11) also keeps copies of key commands inside user profiles.
* Cubase reads this file at startup and rewrites it when it saves its preferences, at the latest on exit. **Edits made to the file while Cubase is running are overwritten.** Cubase also re-adds its factory macros when it rewrites the file (https://forums.steinberg.net/t/how-to-remove-factory-macros/837957). Back up the file before editing it.

### XML structure

The root element is `<KeyCommands>`, with two lists:

1. `<list name="Categories" type="list">`. Each `<item>` is one category: `<string name="Name" value="<internal category name>"/>` plus `<list name="Commands" type="list">`. Each command is an `<item>` with:
   * `<string name="Name" value="<internal command name>"/>`
   * **one key**: `<string name="Key" value="Ctrl+Shift+Z" wide="true"/>`
   * **several keys**: `<list name="Key" type="string"><item value="Del"/><item value="Backspace"/></list>`
   * **no key**: the item contains only the `Name` string.
2. `<list name="Macros" type="list">`. Each `<item>` is one macro: `<string name="Name" value="<macro name>"/>` plus `<list name="Commands" type="list">`, whose `<item>`s each hold `<string name="Category" value="..."/>` and `<string name="Name" value="..."/>`, in execution order.

**Macros are stored in `Key Commands.xml`.** Both factory and user macros go in the same `<list name="Macros">` (https://forums.steinberg.net/t/how-to-remove-factory-macros/837957). A macro's **key** is not stored in the `Macros` list. It is stored as a command item named after the macro inside the `Categories` list, under the category `<string name="Name" value="Macro"/>`. The night tool reads and writes macros at exactly these XPaths: `/KeyCommands/list[@name='Macros']/item` and `/KeyCommands/list[@name='Categories']/item/string[@name='Name' and @value='Macro']/../list[@name='Commands']`.

**Is the file a complete snapshot or only the changes?** The evidence points to a **complete snapshot of the current assignments, including default keys**, not a list of changes relative to the defaults. Users of the HTML viewer saw factory-default commands in the file, for example `Quantize` (default Q) and Show/Hide Infoview (default Ctrl+I) (thread #54/55 linked below), so keys that still have their default value are written too. Community parsers also handle command items that have no `Key` child, so the file lists commands **without** keys too. For example, the KeyCommand Utility VBS script only reads an item when it has two child nodes (Name and Key), and the test fixture in YogeGod/dawsu-hitsounding-editor includes `<item><string name="Name" value="Unbound"/></item>`. Factory preset files are 180-330 KB, which fits a full command list. One forum user did say that "the xml file ... only has info about the assigned keys" (https://forums.steinberg.net/t/key-commands-overview-as-html-page/108583). **Not verified on a real Cubase 11 file: check one before relying on it.** A reader should therefore treat every command whose item has no `Key` as unassigned, and should not fall back to the default table for it.

**Key string notation**: modifiers are joined with `+` in the order `Ctrl`, `Alt`, `Shift`, e.g. `Ctrl+Alt+S`. Single keys appear as `H`, `Esc`, `Del`, `Backspace`, `F2`. **Numeric-keypad keys use `Pad`**, e.g. `Shift+Pad +` (seen in the dawsu test fixture; check the other keypad names against a real file). macOS files use `Cmd` and `Option`, e.g. `Option+E` in a Steinberg `Key Commands.xml` from macOS: https://github.com/vindennl48/dotfiles/blob/HEAD/macos/user/Preferences/smtg-frame/Key%20Commands.xml.

**The file stores internal English names, not the names shown in the dialog.** Examples:

* Categories: `AddTrack` (dialog: Add Track), `TrackVersions` (Track Versions), `Devices` (Devices/Studio), `Mixer` (MixConsole commands), `Process Project Logical Editor`, `Window Zones` and `Render in Place` (all from https://github.com/t5mat/night/blob/HEAD/night.xml).
* Commands can also sit in a different category than the dialog shows. "Show/Hide Infoview" and "Show/Hide Overview" are stored under `Editors` but shown under Window Zones, and `Quantize` is stored under `MIDI` but shown under "Quantize Category" (https://forums.steinberg.net/t/key-commands-overview-as-html-page/108583, post #54/55). The dialog is localized; the XML is always English.
* Edit commands may use internal names such as `Activate/Deactivate` (dialog: Activate/Deactivate Focused Object) and `Flip/Invert` (dialog: Invert). These were seen in the `Key Commands.xml` of the Steinberg `smtg-frame` component, not in a Cubase file, so they may differ in Cubase.
* In the `Process Plugin` category, the command names have a 34-character plug-in identifier in front of the plug-in name. The KeyCommand Utility script strips it with `Mid(d, 35)` (https://forums.steinberg.net/t/keycommand-utility-now-testing-mac-support/26446).

### Example snippet

The snippet below follows the structure above, with values taken from the cited files. It is not copied verbatim from one Cubase 11 file.

```xml
<?xml version="1.0" encoding="utf-8"?>
<KeyCommands>
   <list name="Categories" type="list">
      <item>
         <string name="Name" value="Edit"/>
         <list name="Commands" type="list">
            <item>
               <string name="Name" value="Undo"/>
               <string name="Key" value="Ctrl+Z" wide="true"/>
            </item>
            <item>
               <string name="Name" value="Delete"/>
               <list name="Key" type="string">
                  <item value="Del"/>
                  <item value="Backspace"/>
               </list>
            </item>
            <item>
               <string name="Name" value="Select All on Tracks"/>   <!-- no key assigned -->
            </item>
         </list>
      </item>
      <item>
         <string name="Name" value="Transport"/>
         <list name="Commands" type="list">
            <item>
               <string name="Name" value="Fast Forward"/>
               <string name="Key" value="Shift+Pad +" wide="true"/>
            </item>
         </list>
      </item>
      <item>
         <string name="Name" value="Macro"/>                         <!-- key assignments of macros -->
         <list name="Commands" type="list">
            <item>
               <string name="Name" value="My Macro"/>
               <string name="Key" value="Ctrl+Alt+Shift+M" wide="true"/>
            </item>
         </list>
      </item>
   </list>
   <list name="Macros" type="list">                                   <!-- macro definitions -->
      <item>
         <string name="Name" value="My Macro"/>
         <list name="Commands" type="list">
            <item>
               <string name="Category" value="Edit"/>
               <string name="Name" value="Select All"/>
            </item>
            <item>
               <string name="Category" value="Edit"/>
               <string name="Name" value="Copy"/>
            </item>
         </list>
      </item>
   </list>
</KeyCommands>
```

A real minimal Steinberg-written file, the `Key Commands.xml` of the Sampler Track component (https://github.com/vindennl48/dotfiles/blob/HEAD/macos/user/Preferences/Sampler%20Track/Key%20Commands.xml), confirms the element names exactly:

```xml
<?xml version="1.0" encoding="utf-8"?><KeyCommands>   <list name="Categories" type="list">      <item>         <string name="Name" value="Zoom"/>         <list name="Commands" type="list">            <item>               <string name="Name" value="Zoom In"/>               <string name="Key" value="H" wide="true"/>            </item>            <item>               <string name="Name" value="Zoom Out"/>               <string name="Key" value="G" wide="true"/>            </item>         </list>      </item>   </list></KeyCommands>
```

### Other references

* Forum: "Key Commands Overview as HTML Page" (XSL viewer for Key Commands.xml): https://forums.steinberg.net/t/key-commands-overview-as-html-page/108583
* Forum: "KeyCommand Utility" (VBS/Perl parser): https://forums.steinberg.net/t/keycommand-utility-now-testing-mac-support/26446
* Forum: "List of All Key Commands in 10.5.20" (xlsx/pdf, same author as the 11 wiki): https://forums.steinberg.net/t/list-of-all-key-commands-in-10-5-20-pdf-and-xlsx-available/149720
* XSL parser handling both `string[@name='Key']` and `list[@name='Key']/item`: https://github.com/janminor/cubase/blob/HEAD/CubaseKeyCommands.html

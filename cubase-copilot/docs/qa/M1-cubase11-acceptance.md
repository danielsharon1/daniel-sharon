# M1 acceptance test: Cubase 11 on Daniel's PC

Daniel's test plan (2026-11-29). Run on a **copy** project; every step goes through the Copilot chat in Hebrew, without mouse or typing in Cubase, unless the step is marked *guide*.

| # | Say in Copilot | Expected in Cubase | How it's done (Mackie Control) | Status |
|---|---|---|---|---|
| 1 | תפתח פרויקט חדש בשם "בדיקה של AI" | New empty project saved under that name | No MCU path; key command + Windows dialog: **guide** step | guide |
| 2 | תפתח סינת' הליון סוניק | Instrument track with **HALion Sonic SE** | F2 opens Add Track; the user picks the instrument (the dialog defaults to the last one used); Copilot reads it back in INSTRUMENT mode | **REAL-OK** (runs 2, 6): track created, instrument read back ("TB-303", with the hint to pick HALion) |
| 3 | תפתח ערוץ אפקט עם רוורב | FX channel whose first insert is a reverb | F5 opens Add Track; the user picks the effect; Copilot reads the FX channel's insert | **REAL-OK** (runs 2, 6): "אומת: ValhallaVintageVerb" |
| 4 | תשלח מהסינת לרוורב | Send of the synth track routed to the FX channel, on | LAST: bus page 04 (redrawn with NAME/VALUE), on/off page 02 | **REAL-OK** (runs 5, 6): send 1 = FX 1, active, in the Inspector |
| 5 | תשים לימיטר על הסטריאו אאוט | Limiter in a Stereo Out insert | **Automatic in the plugin**: SHIFT+button 7 (I/O busses), SELECT Stereo Out, EDIT → Channel Settings, first free slot, Brickwall Limiter; verified in MASTER mode. Guided in the Edge app | **REAL-OK** (run 19: 6/6 loads and 6/6 undos on the first request) |
| 6 | תטען את הקומפרסור של קיוביס על הבס | Cubase's **Compressor** in a free insert of the bass track | **Automatic in the plugin**: Channel Settings, first free pre-fader slot, Compressor; verified in PLUG-INS mode. Guided in the Edge app | **REAL-OK** (runs 15–19), with undo through "No Effect" |
| 7 | בטל (after each of 2–6) | The step is undone | UNDO (0x46) for tracks; sends set off and back to "No Bus" | **REAL-OK**: tracks (runs 2–7); send undo verified in the Inspector and reported correctly (run 7) |

## Fully automatic inside the plugin (runs 8–14, 2026-11-30)
Daniel's request: no dropdown and no manual step. Inside the Copilot VST3 these now run end to end on Cubase 11.0.41, verified live:
- **תפתח סינת [שם]**: the plugin fills Cubase's Add Track dialog (posted click on the Instrument field, the name typed into the plug-in search, Enter, BM_CLICK on "Add Track") and reads the instrument back. HALion Sonic SE, Serum, Retrologue and Padshop opened. A name Cubase only matches fuzzily ("Zebra7" → Zebra2) makes Copilot ask whether to keep or remove it.
- **תפתח ריוורב / תפתח ערוץ אפקט עם X בשם Y**: an FX channel with the effect and the name (WM_SETTEXT on the Name field).
- **תשנה את השם של ערוץ N ל-X**: via Channel Settings (MCU EDIT, double-click the name, WM_SETTEXT + Enter), confirmed by the window title or, for Hebrew on instrument tracks, by the Mackie display. Hebrew names are remembered, because Mackie shows them as "???".
- **תזיז את הפיידר של X ל-6-**: −6.13 dB, from the measured fader table.
- Requests Copilot doesn't understand go to `%APPDATA%\CubaseCopilot\requests-to-teach.jsonl`.
- **תשים קומפרסור על ערוץ N / תשים לימיטר על הסטריאו אאוט** (runs 15–19): the first free pre-fader insert slot (read over Mackie) is clicked in Channel Settings, the name typed into Cubase's search, Enter; the slot is read back, the plugin's editor brought to the front, and "בטל" removes it through the slot's arrow and "No Effect". Cubase sometimes closes a Channel Settings window right after opening it (Stereo Out about 1 in 3), so Copilot only counts a window that stays open and sends EDIT again (`M1-live-run-17.md` … `-19.md`).
- **Step by step with Daniel (runs 20–27):** Copilot reads the installed plug-ins from Cubase's own caches (54 instruments, 387 effects on Daniel's PC) and matches Hebrew names by sound. Synths by Hebrew name (Zebra2, Kontakt, miniKORG, Spector, Pianoteq), channel types (audio, MIDI, group, FX, instrument), FX channels (RoomWorks, StereoDelay, ValhallaVintageVerb, Timeless 3), inserts by Hebrew name (Saturn 2, Replika, VORTEX Trip, Pro-Q 3, StudioChorus, Quadrafuzz v2 after a question), and sends from three synths to three FX channels (5 sends, second send slot, by name and by number) with undo, all verified live. Unknown names get a question with the closest installed ones and go to the teach list (`M1-live-run-20.md` … `-27.md`, `M1-plugin-inventory.md`).
Still guided: a new project. Not supported yet: removing an effect by name (Copilot says so; "בטל" removes one it just added).

Also verified on the real Cubase 11.0.41 inside the plugin (runs 3–6): Add Track confirmed by the plugin itself, channel list, mute/unmute, pan (R30, L20), volume (−3.14 for −3), MixConsole kept open, reconnect after closing and reopening the Copilot window, status line "Cubase 11.0.41". Reports: `M1-live-run-2.md` … `M1-live-run-7.md`.

## Pass criteria
- Each step's result is read back from the Mackie display (or the LED, for switches) and shown in the chat. No step reports success without read-back.
- Copilot never turns V-Pot 3 in PLUG-INS, MASTER or INSTRUMENT. On Cubase 11 that loads every plugin it passes, opens its editor and can stop Cubase at modal dialogs (see `M1-probe.md`).
- No dialog is left open in Cubase after a step. If one is, Copilot says so.
- Nothing outside the copy project changes.

## Answered by the probe on Cubase 11.0.41 (`M1-probe.md`, `M1-probe-part2.md`)
1. Display: channel names on the lower row ("Audi01"); PAN header or values on the upper row; selected-channel modes show "<mode>  <full name>  Page:NN/NN" on the lower row. PLUG-INS " IFX 1   No Effect", MASTER " MFX 1   No Effect" / "Master FX", INSTRUMENT "  User   On   <instrument>", LAST pages Level / On / Pre / bus.
2. V-Pot 3 loads every effect it passes and opens its editor; switching away from a changed plugin raises "Discard all changes…?". Unlicensed plugins raise license dialogs. Multi-tick turns did not skip entries while Cubase was busy.
3. Long names show in full on page 01 (up to ~30 characters).
4. In Cubase mode, MCU 0x53 is SHIFT, not Enter, and no MCU button confirms dialogs. The VST3 plugin presses Enter in "Add Track" itself; in the Edge app the user does.
5. Not needed: instruments come from instrument tracks (F2).

## Setup status (2026-11-29)
loopMIDI is installed with the two Copilot MCU ports, the Mackie Control device is set up in Cubase 11, and Copilot.vst3 0.3 passed Cubase's plugin scan (Fx|Tools). Settings backup: `%USERPROFILE%\CubaseCopilot\backup\`.

## Implementation notes (0.4)
- Plugin and instrument loading is guided on Cubase 11; Copilot selects the channel, opens the MixConsole (only if it is not open, checked by window title inside the plugin), and verifies afterwards. A request by category ("רוורב") is met by any plugin of that category.
- Chat commands are queued, so "בטל" never overtakes an action that is still running.
- Simulator: m1/test/mock-mcu.js models the Cubase 11 behaviour measured by the probe, and counts V-Pot 3 turns (must stay 0).

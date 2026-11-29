# M1 acceptance test: Cubase 11 on Daniel's PC

Daniel's test plan (2026-11-29). Run on a **copy** project; every step goes through the Copilot chat in Hebrew, without mouse or typing in Cubase, unless the step is marked *guide*.

| # | Say in Copilot | Expected in Cubase | How it's done (Mackie Control) | Status |
|---|---|---|---|---|
| 1 | תפתח פרויקט חדש בשם "בדיקה של AI" | New empty project saved under that name | No MCU path; key command + Windows dialog: **guide** step | guide |
| 2 | תפתח סינת' הליון סוניק | Instrument track with **HALion Sonic SE** | F2 opens Add Track; the user picks the instrument (the dialog defaults to the last one used); Copilot reads it back in INSTRUMENT mode | **REAL-OK** (runs 2, 6): track created, instrument read back ("TB-303", with the hint to pick HALion) |
| 3 | תפתח ערוץ אפקט עם רוורב | FX channel whose first insert is a reverb | F5 opens Add Track; the user picks the effect; Copilot reads the FX channel's insert | **REAL-OK** (runs 2, 6): "אומת: ValhallaVintageVerb" |
| 4 | תשלח מהסינת לרוורב | Send of the synth track routed to the FX channel, on | LAST: bus page 04 (redrawn with NAME/VALUE), on/off page 02 | **REAL-OK** (runs 5, 6): send 1 = FX 1, active, in the Inspector |
| 5 | תשים לימיטר על הסטריאו אאוט | Limiter in a Stereo Out insert | **Guided** load in the MixConsole; verified in MASTER mode | **REAL-OK** (runs 3, 6): "אומת: Limiter" |
| 6 | תטען את הקומפרסור של קיוביס על הבס | Cubase's **Compressor** in a free insert of the bass track | **Guided** load; verified in PLUG-INS mode by stepping V-Pot 1 | read-back REAL-OK (runs 2, 6); not run with the Compressor itself |
| 7 | בטל (after each of 2–6) | The step is undone | UNDO (0x46) for tracks; sends set off and back to "No Bus" | tracks REAL-OK; send undo works in Cubase (runs 5, 6), the "couldn't verify" reply is fixed in the next build |

Also verified on the real Cubase 11.0.41 inside the plugin (runs 3–6): Add Track confirmed by the plugin itself, channel list, mute/unmute, pan (R30, L20), volume (−3.14 for −3), MixConsole kept open, reconnect after closing and reopening the Copilot window, status line "Cubase 11.0.41". Reports: `M1-live-run-2.md` … `M1-live-run-6.md`.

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

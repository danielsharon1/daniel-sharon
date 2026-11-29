# M1 acceptance test: Cubase 11 on Daniel's PC

Daniel's test plan (2026-11-29). Run on a **copy** project; every step goes through the Copilot chat in Hebrew, without mouse or typing in Cubase, unless the step is marked *guide*.

| # | Say in Copilot | Expected in Cubase | How it's done (Mackie Control) | Status |
|---|---|---|---|---|
| 1 | תפתח פרויקט חדש בשם "בדיקה של AI" | New empty project saved under that name | No MCU path; key command + Windows dialog: **guide** step or computer use | not run |
| 2 | תפתח סינת' הליון סוניק | Instrument track with **HALion Sonic SE** (the Cubase 11 bundled edition, not full HALion Sonic) | F2 Add Track/Instrument dialog, or SHIFT+INSTRUMENT rack mode (V-Pot 1 slot, V-Pot 3 instrument) | rack load implemented, simulator PASS; real Cubase not run |
| 3 | תפתח ערוץ FX עם רוורב | FX channel whose first insert is a reverb (RoomWorks / REVerence) | F5 Add Track/FX Channel dialog, then SENDS mode V-Pot 3 = effect in the FX channel's first insert | not run |
| 4 | תשלח מהסינת' לרוורב | Send 1 of the synth track routed to the reverb FX channel, on | Selected-channel send mode ("LAST"): bus-destination page, rotate that send's V-Pot | guide for now (LAST button not identified) |
| 5 | תשים לימיטר על הסטריאו אאוט | Limiter in a Stereo Out insert | MASTER mode: slot / on / effect type | guide for now (MASTER button not identified) |
| 6 | תטען את הקומפרסור של קיוביס על הבס | Default **Compressor** in the next free insert of the bass track | PLUG-INS mode page 01: V-Pot 1 slot, V-Pot 2 on/off, V-Pot 3 effect type | implemented, simulator PASS; real Cubase not run |
| 7 | בטל (after each of 2–6) | The step is undone | Copilot journal → MCU Undo / reset the slot to "No Effect" | not run |

## Pass criteria
- Each step's result is read back from the Mackie display (or the LED, for switches) and shown in the chat. No step reports success without read-back.
- Loading a plugin may not step through more than ~30 plugins. If Cubase loads every plugin it passes while scrolling, the search is capped and the slot goes back to "No Effect" when the target isn't found.
- No dialog is left open in Cubase after a step. If one is, Copilot says so.
- Nothing outside the copy project changes.

## Open questions to answer on the real Cubase 11 (record the exact LCD text)
1. In PLUG-INS / MASTER / SENDS / INSTRUMENT / LAST modes: the upper and lower LCD rows on page 01, and the MIDI note of each mode button.
2. Does V-Pot 3 load each effect as it scrolls, or only on V-Pot push?
3. How are long plugin names shown? Within 7 characters, "RoomWorks" and "RoomWorks SE" look the same.
4. Do the MCU Enter (note 0x53) and Cancel (0x52) buttons confirm and cancel Cubase dialogs?
5. Does loading an instrument into the rack ask "Create associated MIDI track?"

## Blocker (2026-11-29)
loopMIDI's installer needs Windows UAC approval at the PC, and Daniel is away. Nothing is installed and Cubase hasn't been touched. Settings backup: `%USERPROFILE%\CubaseCopilot\backup\`.

## Implementation notes (2026-11-29)
- Effect and instrument selection use a galloping search on V-Pot 3: it assumes an alphabetical list with the empty entry first, capped at 30 moves for effects and 20 for instruments. If the target isn't found, the slot is returned to empty and Copilot offers the guide.
- An empty slot is recognized from truncated text ("No Effe", "No VST ").
- Chat commands are queued, so "בטל" never overtakes an action that is still running.
- Simulator: m1/test/mock-mcu.js loads a plugin on every V-Pot move, the worst case; real Cubase may differ.

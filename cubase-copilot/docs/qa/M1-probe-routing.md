# M1 probe P47: MCU ROUTING (0x28) pages

Date: 2026-12-04, 17:13–17:30 local time. Daniel idle, Codex idle.

**Setup:**
- Cubase 11.0.41, empty project, Copilot on Stereo Out.
- "תפתח ערוץ אודיו" ×2 and "תפתח ערוץ מידי" through Copilot gave Audio 01, Audio 02 (stereo) and MIDI 01.
- Bank: strips 1–3 = Audio 01, Audio 02, MIDI 01.

**Method:** the LCD bytes below are the raw SysEx `f0 00 00 66 14 12 <offset> <text> f7`, as Cubase sent it.
- "off" is the position in the row (0–55); the lower row is offset 56+.
- Times are ms from the start of each sniff.
- **Cubase sends only the changed span of the LCD**, not the whole row. A reader must keep a 2×56 model and apply each write at its offset.

**Restored at the end:**
- All values were set back and checked on the LCD: Audio 01 output Stereo Out, monitor Off, input Stereo In, gain 0.0 dB; MIDI 01 input All MIDI Inputs.
- The routing page was set back to 1.
- Cubase was then quit with Don't Save and restarted empty. Copilot is connected ("אין עדיין ערוצים בפרויקט"); Click ON, Tempo Track ON.

## 4. Paging (answered first)
- **ROUTING (0x28)** enters the mode **on the page used last**. Pressing it again does nothing: it stays on the same page.
- **CHANNEL ◀/▶ (0x30/0x31) switch the pages.** There are **5** pages, and they stop at the ends (no wrap):

| Page | Upper row header (offsets 0 / 16 / 45) |
|---|---|
| 1 | `Routing` · `Output Bus` · `Page:01/05` |
| 2 | `Routing` · `Monitor` · `Page:02/05` |
| 3 | `Routing` · `Input Bus` · `Page:03/05` |
| 4 | `Routing` · `Input Gain` · `Page:04/05` |
| 5 | `Routing` · `Input Phase` · `Page:05/05` |

  - Yes, the header reads **"Page:0N/05"** at offset 45 (cell 7–8).
  - On a page switch Cubase rewrites only the digits that changed, e.g. `off51 "3"` for 2→3, or `off22 "Bus "` + `off51 "3"`.
- **Lower row** in Routing mode: the **6-character channel names**, `Audi01 Audi02 MIDI01` (offsets 56, 63, 70). They are written when the mode is entered (seen when coming from FX Send) and stay. Values **never** go to the lower row.

## 1. Where the values appear
On every page the values are shown on the **UPPER row**, one 7-character cell per strip: offset 0 = strip 1, 7 = strip 2, 14 = strip 3, … The value is up to 6 characters and is padded or right-aligned to the cell.
- **After a V-Pot turn**, the whole upper row is replaced with all strips' values.
  - Example after +1 on strip 1, page 1: `off0 |Left-S Stereo Micros      |` and `off45 |          |`.
  - About **1.2 s later** the header comes back (`off0 |Routing         Output Bus|`, `off45 |Page:01/05|`).
  - So the **values vanish after ~1.2 s**.
- **NAME/VALUE (0x34) on**: the upper row shows the values (same format) and **keeps** them, checked 4 s later. Pressing it again brings back the header.
- Just entering the page shows only the header, not the values.
- Rings (CC 0x30+strip) also change per page: Output Bus 04/04/02 at entry; Monitor 0x20 (Off) and 0x6b (On); Input Bus 0x0b/0x0b/0x02; Input Gain 0x56 (centre) for audio, 0x20 for MIDI.

| Page | Values at entry (with NAME/VALUE), strips 1–3 | After strip-1 +1 | After −1 |
|---|---|---|---|
| 1 Output Bus | `Stereo Stereo Micros` | `Left-S Stereo Micros` (**Audio 01's output really changed** to the next output, "Left-S…") | `Stereo Stereo Micros` (back to Stereo Out) |
| 2 Monitor | `   Off    Off    Off` | `   On     Off    Off` | `   Off    Off    Off` |
| 3 Input Bus | `Stereo Stereo AllMID` | (already the last entry: no write) | `No Bus Stereo AllMID` |
| 4 Input Gain | ` 0.0dB  0.0dB       ` (MIDI: blank) | ` 0.8dB  0.0dB` | ` 0.0dB  0.0dB` |

Note: a V-Pot turn on these pages **changes the routing in Cubase straight away**; it isn't a preview.

## 2. Monitor page
- Values: **`   On  `** and **`   Off `**. The text is centred in the 7-character cell: `   On     Off    Off   ` as written at offset 0.
- It is **not a toggle**:
  - **+1 sets On** (ring 0x6b);
  - **−1 sets Off** (ring 0x20);
  - +1 while already On, or −1 while already Off, sends nothing.
- **Cubase follows:** after +1 the Monitor button (speaker) of Audio 01 in the project track list lit orange. After −1 it was grey again (checked by PrintWindow of the track header).
- MIDI 01 also shows `Off` on this page. I didn't turn it.

## 3. Input Bus page
- **Audio track (stereo)** reachable values: only **`No Bus`** and **`Stereo`** (Stereo In). +1 from Stereo In wrote nothing (6 turns); −1 gave `No Bus`; further −1 wrote nothing. Restored to Stereo.
- **Mono input bus:** not added. Audio Connections is a custom-drawn dialog, and adding a bus changes the PC's saved audio connections. That isn't "easy" or read-only, so I skipped it. A stereo track lists only stereo inputs anyway.
  - Expect the same 6-character cut, e.g. a bus "Mono In" → `Mono I`.
- **MIDI track** on page 3 shows its **MIDI input**. The full list in order, from turning strip 3:

| ring | LCD (6 chars, exact) | likely meaning |
|---|---|---|
| 01 | `NotCon` | Not Connected |
| 02 | `AllMID` | All MIDI Inputs (the default) |
| 04 | `ChordP` | Chord Pads |
| 05 | `   V49` | Alesis V49 (right-aligned) |
| 07 | `MIDIIN` | a "MIDIIN…" port |
| 08 | `Focusr` | Focusrite USB MIDI |
| 0a | `Copilo` | Copilot MCU loopMIDI port |
| 0b | (no text write: same 6 characters) | the second Copilot loopMIDI port |

  - The two Copilot ports have the same 6 characters, so **only the ring position tells them apart**. Cubase wrote no text for that step.
  - Restored to `AllMID`.
- **MIDI track on page 1 (output):** `Micros` (Microsoft GS Wavetable Synth, the default MIDI output in an empty project; there is no instrument).
- **Page 4 (Input Gain)** for a MIDI track: blank cell; turning it changes nothing.

## Summary for implementation
- **Reading:**
  1. ROUTING;
  2. CHANNEL ◀/▶ until the header reads `Page:0N/05`;
  3. NAME/VALUE on;
  4. read the upper row cells (7 characters per strip, 6 significant);
  5. NAME/VALUE off.
- **Setting:** turn the V-Pot ±1 per step. Monitor is +1 = On, −1 = Off. Input/Output bus step through a list in Cubase's order, which can be read back by turning and watching the cell; that cell's text appears even with NAME/VALUE off, for 1.2 s.
- **Ambiguity:** names cut to 6 characters can collide (two "Copilo" ports).

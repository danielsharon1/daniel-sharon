# M1 probe: Daniel's "limiter −3 dB" request, plug-in parameters over Mackie, presets

Date: 2026-12-01, 08:20–08:55 local time (UTC 06:20–06:55). Cubase 11.0.41, plug-in 0.7.0 (836800c). Rules: no PrintWindow on Copilot, EDIT never with SHIFT, nothing saved, licensing prompts left alone. All coordinates are physical pixels (125 %, 3440×1440).

## Part A: Daniel's session (read-only)

At 08:20 the PC was in use: last input 0–1 s ago in every 5-second sample for 30 s, and Codex showed light CPU. I stopped and asked Daniel; he said he was done, and that the open project was only a test and could be closed without saving. Afterwards Codex's computer-use helper used 0 CPU and user input had been idle for more than 12 s.

**What was in Cubase** (MCU, read-only: MASTER/PLUG-INS, V-Pot 1 only):
- Tracks: **FabFilter Twin 3 01** (no inserts), **HALion Sonic SE 01** (IFX 1 **Guitar Rig 6**)
- Stereo Out: MFX 1 Copilot, MFX 2 **Brickwall Limiter**, MFX 3 **Brickwall Limiter** (a second one), MFX 4 **TR5 De Esser**, MFX 5–8 empty
- The editor "Stereo Out: Ins. 2 - Brickwall Limiter" was open; the Copilot window was closed.

**Chat transcript and log: lost.** The Copilot window was closed. When I reopened it through the slot's "e" button, the web view reloaded: the chat starts with the greeting again, and the diagnostics log starts at `06:26:06.329 # driver: mackie` (the moment of reopening). **Copilot keeps neither the chat nor the log after its window closes.** Persisting both to `%APPDATA%\CubaseCopilot` would make such reports possible.

**requests-to-teach.jsonl**, Daniel's lines from this morning (all "not-understood"):
```
{"at":"2026-12-01T06:12:26.031Z","text":"FabFilter Twin 3 01","reason":"not-understood"}
{"at":"2026-12-01T06:13:12.218Z","text":"תטען בו תופים","reason":"not-understood"}
{"at":"2026-12-01T06:14:37.323Z","text":"תמחק את הלימיטר","reason":"not-understood"}
{"at":"2026-12-01T06:15:15.475Z","text":"רשמתי להוריד/למחוק לא לשים חדש","reason":"not-understood"}
{"at":"2026-12-01T06:16:16.730Z","text":"זה לא מה שביקשתי","reason":"not-understood"}
```
The limiter request itself isn't in the file, because it was taken as an insert. The second Brickwall Limiter in MFX 3 and probably the TR5 De Esser in MFX 4 come from it. "D10" is probably how Daniel read "De Esser". This fits the developer's own diagnosis: master plus an effect type was treated as a placement, and "3 dB" became an effect name.

The test project was then closed with Don't Save (Daniel's OK); it had never been saved, so there's no file.

## Part B1: plug-in parameters over Mackie (fresh empty project)

Setup through Copilot: "תפתח ערוץ אודיו" → Audio 01, "תשים דיליי על ערוץ 1" → StereoDelay in IFX 1.

### PLUG-INS mode (channel inserts)
- Page 1: `IFX 1    On       StereoDelay` / `Inserts         Audio 01   Page:01/04`. V-Pot 1 selects the slot. (V-Pot 3 on page 1 was never turned.)
- **Pages 2..N are the parameters of the slot selected with V-Pot 1, 8 per page.** Lower row = plug-in name + track + page. Upper row: 7-character names with NAME/VALUE off, values with it on.
- StereoDelay (21 parameters, pages 02–04):
  ```
  p2 names : Bypass Delay1 TempoS1 SyncNo1 Feedba1 Mix1 Pan1 Filter1
  p2 values: Off    150.0  On      1 / 1   50.0 %  50.0 % -100 % 50.0 H
  p3 names : Filter1 Filter1 Filter1 Delay2 TempoS2 SyncNo2 Feedba2 Mix2
  p3 values: On      15.00   On      550.0  On      1 / 1   50.0 %  50.0 %
  p4 names : Pan2 Filter2 Filter2 Filter2 Filter2 (3 empty cells)
  p4 values: 100 % 50.0 H On 15.00 On
  ```
  Page right past the last page stays on the last page.
- **V-Pot turn on Mix1 (V-Pot 6, page 2):** +1 → 50.8 %, +5 more → 54.7 %, then −6 → 50.0 %. **About 0.78 % per tick (1/128 of the range).** The plug-in GUI followed (Mix knob and readout 54.7 %), and both LCD and GUI were back at 50.0 % afterwards.
- **V-Pot push (0x20+n):** no effect. One push on Mix1 and one on Bypass changed nothing (Bypass stayed Off); a second push changed nothing either.
- **Third-party, ValhallaDelay** (Copilot: "תשים ValhallaDelay על ערוץ 1" → IFX 2). With V-Pot 1 on IFX 2, the page count changed to 06, so the pages follow the selected slot:
  ```
  p2: Mix 50.0 % | DelaySt Single | DelayLS Msec | DelayLN 1/16 | DelayL_ 300.0 | DelayRS Msec | DelayRN 1/16 | DelayR_ 300.0
  p3: DelaySp 0.0 ms | DelaySp 0.0 % | DelayRa 61.8 % | RepeatS Swell | TapA On | TapB On | TapC On | TapD On
  p4: Feedbac 70.0 % | Width 100.0 | DriveIn 0.0 dB | Age 50.0 % | Diffusi OFF | DiffSiz 100.0 | LowCut 10 Hz | HighCut 20000
  p5: ModRate 0.50 H | ModDept 50.0 % | Wow 50.0 % | Flutter 50.0 % | FreqShi 0.0 Hz | FreqDet 0.10 H | PitchSh 0.00 s | PitchDe 0.0 ce
  p6: Mode Tape | Era Past | Ducking 0.0 % | Reserv2 0.0 % | Reserv3 0.0 | Reserv4 0.0 | Bypass Off
  ```
- **Copilot bug found on the way:** "תשים ולהאלה דיליי על ערוץ 1" loaded **StereoDelay**: the category word "דיליי" beat the brand name. (I undid it, then used the Latin name.)

### MASTER mode (Stereo Out inserts): Brickwall Limiter
Copilot: "תשים לימיטר על הסטריאו אאוט" → MFX 2. MASTER (0x51), V-Pot 1 → MFX 2, page right:
```
MFX p1: MFX 1 On Copilot / Master FX Page:01/02   (after V-Pot 1 +1: MFX 2 On Brickwall Limiter)
p2 names : Thresho Release AutoRel Bypass Link GainRed
p2 values: -3.0 d  5.0 ms  Off     Off    On   0
lower    : Master FX       Brickwall Limiter            Page:02/02
```
- **Threshold reads in dB.** V-Pot 1 on page 2 (on page 1 that knob is the slot selector): +1 → −2.8 dB, +5 → −2.1 dB, −6 → −3.0 dB. **About 0.15 dB per tick** (a −20…0 dB range over 128 steps), with display rounding to 0.1 dB.
- So "lower the limiter by 3 dB" = Threshold −3 dB ≈ 20 ticks down. Read the value text back and correct to the target (e.g. −6.0 dB).

### INSTRUMENT mode
- **HALion Sonic SE** (strip 2): page 1 `User On HALion Sonic SE` / `Instrument  HALion Sonic SE 01- Instr  Page:01/65`. **65 pages**, per slot S1…S16: Quick Controls QC1–QC10 (`S1 QC1 … S1 QC10`, 50.0) and the slot mixer (`S2 Mute Off | S2 Solo Off | S2 Volume 0.0 | S2 Pan C | S2 Send… -oo`). These are Quick Controls and slot-mixer parameters, not the synth's own parameters.
- **Retrologue** (strip 3): 2 pages; page 2 = its 8 Quick Controls: `FilterCutoff 22000 | FilterRes 0.0 | FilterDrive 0.0 | FilterEnv 0.0 | DCFAttack 0 | DCFDecay 30 | DCAAttack 0 | DCADecay 30`.

## Part B2: presets

Every plug-in window has Cubase's header: power, bypass, R, W, (a), ←, [side-chain/MIDI for some], a **preset field**, ▲ ▼ and a **▼ menu**. Its position depends on how many buttons sit before it:

| Window | Client size | Preset field (client px) | Fraction |
|---|---|---|---|
| 02 - Retrologue | 1145×835 | (331,16) | (0.289, 0.019) |
| 01 - HALion Sonic SE | 1125×916 | (261,16) | (0.232, 0.017) |
| Audio 01: Ins. 1 - StereoDelay | 736×526 | (336,16) | (0.457, 0.030) |
| 03 - Serum_x64 | 900×767 | (291,16) | (0.323, 0.021) |

The header is a fixed 16 px band, so finding the field by pixels in the header row (left of the ▲▼ arrows) is better than a fraction. ▲ is about +72 px, ▼ about +98 px and the menu about +121 px to the right of the field centre (Retrologue).

**A posted click on the preset field opens a window titled "Results"** (MediaBay preset browser), with a search field (orange when it has text) and a results list:
- Instruments: 1267×573 with Filters (Content Set / Category / Sub Category / Sub Style) and Results. Position per plug-in (Retrologue 330,215; HALion 263,215; Serum 295,215).
- Effects: 517×573, Results only (StereoDelay at 340,215).
- The search field keeps the last search ("bass" for Retrologue, "LUCKY" for HALion). It has a ✕ at client (≈1240,96) on the big window. A posted click in the field gives a caret (focus child); Unicode typing then filters. **Ctrl+A via SendKeys types a literal "a"**, so clear with the ✕ instead.
- **Enter in the search field does NOT load.** **A double-click on a result row loads the preset and closes Results.** The first double-click sometimes only focuses the window (StereoDelay needed a second one), so double-click, check that Results is gone, and retry once.

Results:
- **Retrologue:** double-click "Tiger Blood" → loaded (Cubase header and Retrologue's own bar both show it). Search "Synth Bassdrum 01" → 1 result → double-click → loaded "Synth Bassdrum 01".
- **HALion Sonic SE:** search "Piano" → 94 results → double-click "[GM 001] Acoustic Grand Piano" → loaded into HALion's slot 1 (header "[GM 001] Acousti…", HALion shows "[GM001]Ac...GrandPiano"). Cubase's browser works for HALion; HALion's own browser (LOAD tab) wasn't needed.
- **StereoDelay (effect):** 26 presets; search "Ping Pong" → double-click (2nd try) → loaded "Ping Pong".
- **Serum_x64 (VST2):** Results opens but shows **0 presets** (no MediaBay content for this VST2). The header ▼ menu has only Load Preset… / Save Preset… / Save as Default Preset / Import FXP/FXB… (file dialogs, no program list). Serum's presets are only in its own browser ("- Init -" bar). **Not generic.**

**Summary:** for Steinberg instruments and effects, and most VST3 with MediaBay presets, the generic path is: preset field → "Results" → search → double-click the row → check the header text. VST2 plug-ins without MediaBay content have no generic path in Cubase.

## End state
Everything I opened is closed. Cubase is on a fresh, empty, unsaved project (the probe project was closed with Don't Save), with Copilot loaded on Stereo Out and its window open on the chat.

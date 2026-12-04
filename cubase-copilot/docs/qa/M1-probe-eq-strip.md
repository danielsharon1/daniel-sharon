# M1 probe P48: EQ, SHIFT+EQ, Channel Strip and Quick Controls over MCU

Date: 2026-12-04, 20:00–20:45 local time. Daniel idle (5+ minutes), Codex idle.

## Setup
- Unsaved empty project, created through Copilot: **Audio 01** (strip 1) and **Retrologue 01** (strip 2). The Retrologue window was closed.
- Raw MCU from my sniffer.

## Method and conventions
- Cubase sends only the changed spans of the LCD. Before each read I cycled the modes (SEND, PLUG-IN, Channel Strip, ROUTING, INSTRUMENT, MASTER, PAN) so that my 2×56 model is filled. The rows below are that full model.
- SHIFT is **0x53** in this setup; **0x46 (UNDO) was never pressed**. SHIFT+EDIT was never used.
- Each value change was checked in Channel Settings or the plug-in window by PrintWindow.
- Every value changed was restored. Cubase was then quit with Don't Save and restarted empty, with Copilot connected; Click ON, Tempo Track ON.

## 1. EQ (0x2C), Audio 01 selected
- **LCD:**
  - Upper row `EQ1FreqEQ1GainEQ2FreqEQ2GainEQ3FreqEQ3GainEQ4FreqEQ4Gain`.
  - Lower row `EQFlip          Audio 01                     Page:01/01`.
  - The header is **"EQFlip"**, followed by the channel's full name.
- **V-Pots:** 1 = EQ1 Freq, 2 = EQ1 Gain, 3 = EQ2 Freq, 4 = EQ2 Gain, 5 = EQ3 Freq, 6 = EQ3 Gain, 7 = EQ4 Freq, 8 = EQ4 Gain. There's no Q or On on this page.
- **Values** (NAME/VALUE on): `100.0H  0.0dB 800.0H  0.0dB 2000Hz  0.0dB 12000H  0.0dB`.
  - Frequency is cut to 6 characters ("100.0H", "12000H"; "2000Hz" fits).
  - Gain is " 0.0dB".
- **Rings at entry:** 04 / 56 / 06 / 56 / 07 / 56 / 0a / 56. Frequency is a dot position; gain is 0x56, the boost/cut centre.
- **Band 2 gain** (V-Pot 4):
  - +1 → ` 0.4dB` (**step 0.4 dB**); −1 → `-0.0dB`.
  - After +1 then −1 the value isn't an exact 0: Channel Settings also shows "-0.0dB". It's gone after the restart.
  - **Band 2 does not switch on by itself.** In Channel Settings the 2 LMF power icon stayed grey and the curve stayed flat at +0.4 dB.
  - Values show for about 1.2 s on the upper row, then the label returns (same as Routing).
- **V-Pot push:**
  - **Odd knob** (0x20, EQ1 Freq): the label changes to ` EQ 1 Q`. The knob now edits Q; Channel Settings didn't change. Re-entering EQ resets it to Freq.
  - **Even knob** (0x21, EQ1 Gain): **toggles band 1 On/Off.** Channel Settings showed "1 LO" lit blue, with its fields active. A second push turned it off. The LCD shows no change for this.
- **Pages:** CHANNEL ◀/▶ (0x30/0x31) do nothing; it's `Page:01/01`.

## 2. SHIFT+EQ (0x53 held + 0x2C): different from item 1
- **LCD:**
  - Upper row `EQ1GainEQ1FreqEQ2GainEQ2FreqEQ3GainEQ3FreqEQ4GainEQ4Freq`. **Gain comes first, then Freq.**
  - Lower row `EQ              Audio 01                     Page:01/02`. The header is **"EQ"**, and there are **2 pages**.
- **Values page 1:** ` 0.0dB 100.0H -0.0dB 800.0H  0.0dB 2000Hz  0.0dB 12000H`.
- **Page 2** (0x31): `Page:02/02`.
  - Labels ` EQ 1 QEQ 1 On EQ 2 QEQ 2 On EQ 3 QEQ 3 On EQ 4 QEQ 4 On`.
  - Values `   1.0    Off    1.0    Off    1.0    Off    1.0    Off`.
- **Band 2 gain** (V-Pot 3 here): +1 → ` 0.4dB`, −1 → `-0.0dB`. The same 0.4 dB step.
- **`EQ 2 On`** (page 2, V-Pot 4):
  - **+1 → `   On  `**, a second +1 changes nothing, **−1 → `   Off `**.
  - It isn't a toggle: the direction sets the state, the same as Monitor in P47.
  - Restored to Off.
- **Summary:** SHIFT+EQ is the better mode for Copilot. It has explicit **EQ n On** knobs (+1/−1) and **Q**, and the header "EQ" with `Page:0N/02`.

## 3. Channel Strip (0x2D), Audio 01
- **Page 1:**
  - LCD upper row `  Gate    ` … `   Not Loaded` …
  - Lower row `ChanStrip       Audio 01                     Page:01/01`. With a module loaded it becomes `Page:01/02`.
  - **V-Pot 1** = category, **V-Pot 2** = On/Off, **V-Pot 3** = module type. V-Pot 8 shows `Off` once a module is loaded; its meaning wasn't checked.
- **V-Pot 1 categories, in order:** `Gate`, `Comp`, `EQ`, `Tools`, `Sat`, `Limit`. Turning beyond them changes nothing.
  - **Every time the mode is entered, it starts at Gate.**
  - V-Pot 3 shows `Not Loaded` for every category of a new track. For EQ it is blank, because the strip EQ is the channel EQ.
- **V-Pot 3, in Comp:** `Not Loaded` → `Standard Compressor` → `Tube Compressor` → `VintageCompressor`.
  - **Turning V-Pot 3 loads the module immediately.**
  - −1 back to `Not Loaded` unloads it.
  - The other categories weren't swept.
- **V-Pot 2 (On/Off), with Standard Compressor loaded:** LCD `On` → −1 → `Off` → +1 → `On`.
  - In Channel Settings ▸ Channel Strip, the **only pixels that changed were the power circle next to the "Channel Strip" title**: hollow for Off, filled for On.
  - **The Compressor module's own header didn't change.** So V-Pot 2 seems to switch the **whole Channel Strip section**, not just the module. Please treat it with care.
- **Page 2** (0x31, with Standard Compressor):
  - Lower row `Standard CompresAudio 01                     Page:02/02` (the module name cut to 16 characters).
  - Upper labels ` THRES  RATIO  ATTACKRELEASEMAKE UP`.
  - Values `-20.0  2.00:1 1.0 ms 500 ms 0.0 dB`. Five parameters on V-Pots 1–5; 6–8 empty.
- **Restored:** the compressor was unloaded (V-Pot 3 back to `Not Loaded`). The Channel Strip circle is back to hollow, as at the start. The Channel Settings tab was set back to Equalizer.

## 4. Quick Controls (Retrologue 01 selected, strip 2 via 0x19)
- **SHIFT+MASTER (0x53 + 0x51)** and **SHIFT+PLUG-IN (0x53 + 0x2B)** both show **the same "VST QC" page**:
  - Lower row `VST QC          Retrologue 01- Instr         Page:01/01`.
  - Upper row `FilterCFilterRFilterDFilterEDCFAttaDCFDecaDCAAttaDCADeca`. These are Retrologue's 8 default QCs: Filter Cutoff, Filter Resonance, Filter Drive, Filter Envelope, DCF Attack, DCF Decay, DCA Attack, DCA Decay.
  - Values: ` 22000    0.0    0.0    0.0     0     30      0     30`.
- **QC 2 (Filter Resonance), +1:**
  - LCD `   0.8 `.
  - In the open `01 - Retrologue` window, only the **RESONANCE knob moved**, from 0 to a small value. That was the only pixel difference in the whole window.
  - −1 → `   0.0 ` (restored).
  - So one turn **does change the synth parameter**.

## 5. Undo entries and other findings
- **Edit ▸ History** (menu id 184) after all of the above lists only `1 Add Track (Audio 01)` and `2 Add Track (Retrologue 01)`.
  - **No undo entries** for the EQ gain/Q/On, the Channel Strip module load, unload and On/Off, or the QC change.
  - So Cubase's Undo can't revert these. Copilot has to undo them itself, by turning back.
- The **EQ +1/−1 is not an exact round trip** (`-0.0dB`). For an exact restore, read the start value and turn until the LCD shows the same text. Even then a tiny remainder can stay.
- Re-entering EQ resets the Freq/Q push state, and re-entering Channel Strip resets the category to Gate. Copilot should always re-select after entering.

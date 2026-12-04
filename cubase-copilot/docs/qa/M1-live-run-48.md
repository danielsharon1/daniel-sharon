# M1 live run 48 (build 305a7c2): EQ, Quick Controls, Channel Strip

Date: 2026-12-04, 21:32–22:27 local time (the Cubase clock shows 9:37 PM for the first track). Daniel idle (329 s of no input before start), Codex idle.

## Setup
- Installed build: Copilot.vst3 6,087,680 bytes, 12/04 18:43:10, the CI build of 305a7c2.
- Cubase 11.0.41: Don't Save, Create Empty, Copilot on Stereo Out.
- **Audio 01** and **Retrologue 01** were made through Copilot; the `01 - Retrologue` window was left open.
- Checks:
  - Channel Settings (PrintWindow);
  - pixel diffs of the Retrologue window and the MixConsole;
  - MCU LCD from my sniffer.
- Nothing was saved.

Harness change: my sniffer cut each MIDI message at 40 bytes, so LCD writes over 32 characters were cut. It now keeps 80 bytes; the rows below marked "full" have all 56 characters.

## A. Channel EQ (Audio 01)

| # | Request | Copilot | Cubase (Channel Settings / LCD) | Verdict |
|---|---|---|---|---|
| A1 | מה ה-EQ של אודיו 1 | "על איזה ערוץ לשנות EQ?" + buttons | — | **FAIL**: "אודיו 1" not resolved (bug 3 of run 47, fixed in 0eada75, not in this build) |
| A1' | מה ה-EQ של Audio 01 | "ה-EQ של Audio 01: בנד 1: כבוי, 100 Hz, 0.0 dB, Q 1 … בנד 4: כבוי, 12 kHz, 0.0 dB, Q 1" (Mackie EQ) | matches | **PASS** |
| A2 | תוריד 3 דציבל ב-800 הרץ באודיו 1 | the channel question | unchanged | FAIL (same) |
| A2' | … ב-Audio 01 | "EQ של Audio 01, בנד 2: כבוי, 800 Hz, 0.0 dB, Q 1 → דלוק, 800 Hz, -3.0 dB, Q 1" | LCD ` 0.0dB 100.0H -3.0dB 800.0H …`, page 2 `EQ 2 On` = `On`. Channel Settings: **2 LMF on, −3.0 dB, 800.0 Hz** | **PASS** (exactly −3.0) |
| A2 בטל | בטל | "ביטלתי: EQ של Audio 01." | band 2 `-0.0dB`, off | **PASS** (the known −0.0 rest) |
| A3 | תעלה את הבנד השני ב-2 דציבל ב-Audio 01 | "… בנד 2 … → דלוק, 800 Hz, +1.9 dB" | 2 LMF on, **1.9 dB** | **PASS**, minor: +1.9, not +2.0. Band 2 started at −0.0 (a tiny negative remainder), so 5 steps of 0.4 gave 1.9. |
| A4 | בוסט של 2 דציבל ב-5 קילו ב-Audio 01 | "… בנד 4: כבוי, 12 kHz … → דלוק, 5.2 kHz, +1.9 dB" | 4 HI on, **5150Hz**, 1.9 dB | **PASS** (the nearest band, band 4, moved from 12000 to 5150 Hz) |
| A5 | תעשה לואו קאט ב-100 ב-Audio 01 | "פתחתי את Channel Settings של Audio 01. לואו-קאט, היי-קאט וסוג הבנד … לא נגישים דרך Mackie Control: הם ב-Channel Settings, באזור Pre (Low Cut / High Cut) …" | Channel Settings open | **PASS** |
| A6 | תאפס את האקווליזר של Audio 01 | "איפסתי את ה-EQ של Audio 01: כל הבנדים על 0 dB וכבויים." | all bands 0/−0.0 dB, off; **band 4 frequency stays 5150 Hz** | **PASS** (note: reset doesn't restore frequencies) |
| A6 בטל | בטל | "ביטלתי: EQ של Audio 01." | bands 2 and 4 back on at 1.9 dB | **PASS** |

A4 details:
- Freq reads `5150Hz` on the LCD (full row ` 0.0dB 100.0H -0.0dB 800.0H  0.0dB 2000Hz -0.0dB 5150Hz `). It's 6 characters, not "5.0kHz".
- 12000 Hz reads `12000H`.
- The log line: `mcu eq Audi01: {"ok":true,"band":4,"before":{"gain":0,"freq":12000,"q":1,"on":false},"after":{"gain":1.9,"freq":5150,"q":1,"on":true}}`.
- The log has no turn count. The whole request took about 3 s (sent 19:46:38.9, logged 19:46:41.8). It landed at 5150, not 5000; the frequency step there is apparently about 50 Hz or more.

## B. Quick Controls (Retrologue 01)

| # | Request | Copilot | Check | Verdict |
|---|---|---|---|---|
| B1 | תוריד את הקאטאוף ברטרולוג | (FilterC lowered) | Retrologue: the only pixels that changed are the **CUTOFF knob** (594–644, 274–338). MixConsole: **all faders still 0.00**; the only change is that the selection moved to Retrologue 01. | **PASS** (the fader did not move) |
| B1 בטל | בטל | "ביטלתי: FilterC ב-Retrologue 01." | Retrologue window identical to before (no pixel diff) | **PASS** |
| B2 | תעלה את הרזוננס ברטרולוג ב-4 | "FilterR ב-Retrologue 01: 0.0 → 3.9." | only the RESONANCE knob changed (688–724, 216–256) | **PASS** |
| B3 | מה האטאק של הפילטר ברטרולוג | "את זה עוד לא למדתי…" | — | **FAIL**: not understood (QC 5 is `DCFAtta` = DCF Attack) |
| B4 | תוריד את הקאטאוף באודיו 1 | "על איזה ערוץ לשנות Cutoff?" | — | FAIL ("אודיו 1", fixed later) |
| B4' | תוריד את הקאטאוף ב-Audio 01 | **"FilterC ב-Audio 01 נשאר 22000 (כנראה בקצה הטווח)."** | nothing changed anywhere | **FAIL**, see below |
| restore | תחזיר את הרזוננס ברטרולוג ל-0 | "FilterR ב-Retrologue 01: 3.9 → 0.0." | identical to the start | **PASS** |

**B4' cause:**
- With Audio 01 selected, Cubase's VST QC page still shows **Retrologue's** QC labels and values. My sniffer, strip 1 selected, SHIFT+MASTER:
  - lower row `VST QC          Audio 01`, `Page:01/01`;
  - upper row `FilterCFilterRFilterDFilterEDCFA…` (Cubase wrote it when the page was entered);
  - values ` 22000    0.0    0.0    0.0 …`.
- So the labels can't tell that Audio 01 has no QCs.
- Copilot's turn read `{"label":"FilterC","knob":1,"before":"22000","after":"22000","changed":false}`. The same turn on Retrologue does change it.
- Suggestion: for an audio track, or when the header names a channel that isn't an instrument and a turn changes nothing, answer "אין ל-Audio 01 Quick Controls".

## C. Channel Strip (Audio 01)

| # | Request | Copilot | Channel Settings ▸ Channel Strip | Verdict |
|---|---|---|---|---|
| C1 | תשים קומפרסור בסטריפ של אודיו 1 | "על איזה ערוץ לשנות את ה-Channel Strip?" | — | FAIL ("אודיו 1") |
| C1' | … של Audio 01 | **the same question** | — | **FAIL**: even "של Audio 01" isn't resolved in strip requests. "ב-Audio 01" also asks (C2–C5). Every strip request below needed the **Audio 01 button** on the card. |
| C1'' | (clicked "Audio 01") | "הוספתי Standard Compressor ל-Channel Strip של Audio 01." | Comp slot **Standard …or** | **PASS** |
| C2 | תשנה את הקומפרסור בסטריפ ב-Audio 01 לווינטג' + button | "ב-Channel Strip של Audio 01: Standard Compressor → VintageCompressor." | **VintageCo…or** | **PASS** |
| C3 | תוריד את הת'רשהולד של הקומפרסור בסטריפ ב-Audio 01 ל--30 + button | **"ב-קומפרסור של Audio 01 אין Threshold. יש: Comp, Vinta, geCompr, essor."** | unchanged | **FAIL**, see below |
| C3 בטל | בטל | "ביטלתי: Channel Strip של Audio 01." | **back to Standard Compressor** (it undid C2, since C3 changed nothing: run 47 bug 4) | bug 4 (fixed later) |
| C4 | מה הקומפרסור בסטריפ ב-Audio 01 + button | "ב-Channel Strip של Audio 01, קומפרסור: Standard Compressor." | Standard | **PASS** |
| C3 again | (threshold, Standard) + button | "… אין Threshold. יש: Comp, Standa, rdComp, ressor." | unchanged | **FAIL** (same) |
| C5 | תוריד את הקומפרסור מהסטריפ ב-Audio 01 + button | "הורדתי את Standard Compressor מה-Channel Strip של Audio 01." | Comp slot empty ("Comp") | **PASS** |
| C5 בטל | בטל | "ביטלתי: Channel Strip של Audio 01." | Standard Compressor back | **PASS** |

**C3 cause, from my sniffer:**
- Steps: strip 1 selected, 0x2D, V-Pot 1 +1 (Comp), CHANNEL ▶ (0x31), NAME/VALUE.

```
 2638 L off  0 |ChanStrip       Audio 01|
 2638 L off 45 |Page:01/01|
 2655 U off  0 |  Gate|
 2655 U off 16 |   Not Loaded|
 5903 U off  2 |Comp|
 5903 U off 16 |VintageCompressor|
 (0x31 and NAME/VALUE: no LCD write at all)
```

- With a module that is **already loaded**, selecting its category with V-Pot 1 leaves the lower row at `Page:01/01`, and **CHANNEL ▶ does nothing**.
  - In P48 page 2 appeared (`Page:01/02`) only right after the module was loaded with V-Pot 3, in the same visit.
- So Copilot parsed **page 1** as the parameter page. It took the 7-character cells of the upper row: `  Comp`, then the module name cut into cells: "Vinta", "geCompr", "essor".
- Suggestions:
  - Check the header for `Page:0N/0M` with M > 1 before reading parameters.
  - If page 2 isn't offered, try to re-trigger the page count, for example V-Pot 3 −1 then +1. (Not tried, because it changes the module.)
  - Never treat page 1 as a parameter page.

**Full upper row with a module loaded**, as you asked:
- Built from the full-length writes: Cubase wrote `  Gate` at 0, then `Comp` at 2, and the module at **col 15** (Standard, 19 characters) or **col 16** (Vintage, 17 characters). "Not Loaded" is written at col 16 with 3 leading spaces.
- Columns 6–14 and 35–55 got no writes on this page (blank).

```
Standard: "  Comp         Standard Compressor                     "
Vintage:  "  Comp          VintageCompressor                      "
```

- Category in columns 0–7 and module in columns 14–48 both fit.
- The page-1 header is on the **lower** row (`ChanStrip       Audio 01` … `Page:01/0N` at col 45).

## D. Edit ▸ History
After all of the above, Edit ▸ History (menu id 184) shows only:

```
1 Add Track  Executed  Track: Audio 01
2 Add Track  Executed  Track: Retrologue 01
```

No entries for the EQ, QC or Channel Strip changes. **PASS** (nothing added).

## Summary
- **Works:**
  - EQ read, cut and boost with the right band and band-on;
  - frequency move to the nearest band;
  - Low Cut explanation;
  - EQ reset and its undo;
  - QC cutoff and resonance (knob moves, fader doesn't) and their undo;
  - strip load, change type, read, remove, and their undo;
  - nothing in Cubase's History.
- **Fails:**
  1. "מה האטאק של הפילטר ברטרולוג" is not understood.
  2. For Audio 01, QC answers "FilterC נשאר 22000": Cubase shows Retrologue's QCs.
  3. Strip parameters: page 2 isn't reachable for an already-loaded module, so Copilot answers with the wrong parameter list.
  4. Strip requests don't resolve "של Audio 01" or "ב-Audio 01" (needs the button).
  5. "אודיו 1" in general (fixed in 0eada75, to be checked in run 49).
- **Minor:**
  - +2 dB lands at +1.9 after a −0.0 start;
  - EQ reset keeps moved frequencies (5150 Hz).

## End state
- EQ reset (band 4 frequency still 5150 Hz), Retrologue resonance 0.0, Standard Compressor back in the strip after the final "בטל". Nothing saved.
- Cubase is restarted (Don't Save) for run 49, which resets all of this.

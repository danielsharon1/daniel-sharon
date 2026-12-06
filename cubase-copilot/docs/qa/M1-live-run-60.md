# M1 live run 60 (2026-12-06)

Build: c2c6752 (CI zip 2fc9e5a) on Cubase 11.0.41, Mackie Control, Focusrite Scarlett 2i4 (Focusrite USB ASIO), Alesis V49.
Empty project, one stereo audio track (Audio 01), Copilot on Stereo Out Ins. 1. Nothing saved; the project was thrown away afterwards.

Note for every run: this Cubase does not open a plug-in's editor by itself after an insert, so Copilot's inserts show no editor window.
Inserts were verified through Copilot's Mackie read-back and its log.

## A. Plug-in engine (run 59 items)

| # | Phrase | Result | What happened |
|---|---|---|---|
| A1a | תוריד את ה-Threshold בפרו-סי ב-5 | FAIL | Pro-C 2 was on Ins. 1. Copilot asked "איזו הגדרה של Fresh Air לשנות?" with Fresh Air's chips: פרו-סי resolved to Fresh Air. |
| A1b | תעלה את המיקס בסאטורן ל-90 | OK (limit) | It picked Saturn 2 correctly. Its reply: Saturn 2 doesn't expose its settings to Cubase through Mackie, so the editor was opened. |
| A1c | תעלה את ה-High Air בפרש אייר | OK | Fresh Air on Audio 01: HighAir 0 % → 10 %. |
| A1d | תוריד את הקומפרסור באופטו | PARTIAL | The right plug-in (bx_opto), but it asked "איזו הגדרה של bx_opto לשנות?" (ScFl, Out, Peak, Speed, Bank, Mix, Sol, ScF, Power). "הקומפרסור" isn't mapped to a parameter. |
| A2 | תשים דיקיי 3 שניות בוואלהלה | PARTIAL | ValhallaVintageVerb Decay: 4.00 s → 2.93 s (run 59: 2.79). Still not exactly 3. |
| A3 | ל-100, then a plain raise of High Air in Fresh Air | OK | First 10 % → 100 %. Then "100 % → 100 %" with "כבר במקסימום, אז לא השתנה". No drop. |
| A4a | תעלה את ה-Output Level בפרו-קיו ב-2 | BUG | Pro-Q 3 got two changes: GainSca 100.0 % → 101.6 % *and* OutputL 0.00 → +2.27 dB. Two issues: Gain Scale was touched, and +2.27 is not +2. |
| A4b | תוריד את פרו-קיו מערוץ 1 | FAIL | It was read as "lower a parameter": it asked which Pro-Q setting (OutputI, OutputP, HostByp, Receive, AutoGain, Band1…). "תוריד את <plugin> מערוץ N" should mean remove. |
| A4c | תסיר את פרו-קיו מערוץ 1 (after the edit) | OK | "הסרתי את Pro-Q 3 מ-Insert 6 של Audio 01". Copilot handled the Discard/Keep dialog itself; no dialog was left open. |
| A5 | Timeless 3 added, then תעלה את ה-Mix בטיימלס | OK | It says Timeless 3 doesn't expose its settings through Mackie and opened its editor ("Audio 01: Ins. 6 - Timeless 3" window). |
| A6a | תוסיף מיני קורג | FAIL | "את זה עוד לא למדתי. שמרתי את הבקשה…" The instrument add by nickname is not understood. |
| A6b | תעלה רזוננס במיני קורג | FAIL (follows A6a) | With no miniKORG present it asked "על איזה ערוץ לשנות Resonance?" with an Audio 01 chip. It should say miniKORG isn't in the project, or offer to add it. |
| A7 | תוסיף Amplifikation Vermilion לערוץ 1 | OK | "פתחתי AmplifikationVermili ב-Insert 7 של Audio 01". Inserted, no new track. |
| A8 | תוריד את הקומפרסור באופטו → (question) → לא → בטל | OK | "הבקשה האחרונה ("לא") לא שינתה משהו… לבטל את הפעולה שלפניה: AmplifikationVermili ב-Audio 01?" After לבטל אותה: "ביטלתי: AmplifikationVermili ב-Audio 01". |

## B. Hardware engine (new)

| # | Phrase | Result |
|---|---|---|
| B1 | איזה כרטיס קול מחובר? | OK |
| B2 | מה מחובר למחשב? | OK |
| B3 | המקלדת לא עובדת | OK |
| B4 | V49 unplug and replug | NOT RUN: it needs a physical USB unplug. Daniel wasn't at the PC. |
| B5 | תראה לי את קיצורי המקלדת | OK: it opened Cubase's Key Commands window, not the hardware answer. |

Exact replies:

- **B1:** "כרטיס קול: Focusrite, עם הדרייבר Focusrite USB ASIO. Cubase כבר עובד עם Focusrite USB ASIO." Chips: [לפתוח את Studio Setup] [לא צריך].
- **B2:** "כרטיס קול: Focusrite, עם הדרייבר Focusrite USB ASIO. Cubase כבר עובד עם Focusrite USB ASIO. V49 (Alesis): הנגינה עובדת מיד דרך All MIDI Inputs. לכפתורים ולפדים אין ל-Cubase 11 תמיכה מובנית: ב-Studio Setup ← Track Quick Controls בוחרים MIDI Input = V49 ומלמדים כל כפתור (Learn), או מגדירים Generic Remote." Same chips.
  - Correctly left out: Bome, loopMIDI, the MIDI 2.0 loopbacks, iPhone Bluetooth, Copilot's MCU ports.
  - Focusrite USB MIDI (the 2i4's own MIDI port) is in the detected list but not mentioned. That's fine.
  - V49 is ticked in All MIDI Inputs, so no warning was expected and none was given.
- **B3:** the B2 V49 text plus "אם היא מחוברת ולא מנגנת: בערוץ הסינת Input = All MIDI Inputs והמוניטור או ה-Record דלוקים; וב-Studio Setup ← MIDI Port Setup הסימון "In 'All MIDI Inputs'" ליד V49. אם חיברת אותה אחרי ש-Cubase נפתח, ייתכן שצריך לסגור ולפתוח את Cubase."

Support-log line (identical for B1, B2 and B3):

```
hardware {"midi":["V49","MIDIIN2 (V49)","Focusrite USB MIDI"],"audio":["Speakers (Focusrite Usb Audio)","Analogue 1 + 2 (Focusrite Usb Audio)"],"asio":["Focusrite USB ASIO","Generic Low Latency ASIO Driver"],"driver":"Focusrite USB ASIO"}
```

This matches the PC.
- Port Setup lists V49 and MIDIIN2 (V49) as inputs, plus the Focusrite USB MIDI port.
- The ASIO drivers are Focusrite USB ASIO and Generic Low Latency.
- The selected driver is Focusrite USB ASIO.
- Not listed, and correctly not offered: Realtek, NVIDIA HDMI, MixTrack Platinum FX (old entry in Port Setup.xml, not connected).

## Sweep notes (from the trial before this run)

- AmpliTube 5 shows a Windows message box titled "שגיאה" on insert, with buttons אישור/ביטול. The visible text ends with "…problems, or 'Cancel' to suppress these warnings in case of cascading warnings!" It is a plug-in warning box, not a license prompt. The sweep presses ביטול.
- The sweep was fixed on my side:
  - it no longer waits for an editor window;
  - Copilot's log times are UTC, so it now uses UTC.
- 6-plug-in trial (previous build): Ampeg insert ok, 12 params. Amplifikation Creme and Vermilion created a track (fixed in this build, see A7). AmpliTube 5 ok, 0 params. Auto-Key and Auto-Tune Pro ok. All removals ok.

## New bugs for the peer
1. פרו-סי → Fresh Air (A1a).
2. "תוריד את <plugin> מערוץ N" is taken as "lower a parameter" instead of remove (A4b).
3. A relative raise on Pro-Q 3 Output Level also changed Gain Scale, and overshot: +2.27 instead of +2 (A4a).
4. תוסיף מיני קורג → "לא למדתי" (A6a); then a resonance request with no miniKORG asks for a channel (A6b).
5. "הקומפרסור" on bx_opto isn't mapped to a parameter (A1d).
6. Valhalla Decay to 3 s → 2.93 s (A2).

## Retest of 5805e2c (CI zip df9aedf)

| # | Phrase | Result | What happened |
|---|---|---|---|
| 1 | תוריד את ה-Threshold בפרו-סי ב-5 (Pro-C 2 and Fresh Air on Audio 01) | OK | Pro-C 2 Threshold -18.00 → -23.20. Right plug-in; the step overshoots by 0.2. |
| 2a | תוסיף פרו-קיו לערוץ 1 | OK | "פתחתי Pro-Q 3 ב-Insert 3 של Audio 01". No new track. |
| 2b | תעלה את ה-Output Level בפרו-קיו ב-2 | OK | Only OutputL changed: 0.00 → +2.27 dB. No GainSca or OutputP change. The +2.27 is the plug-in's step. |
| 2c | תוריד את פרו-קיו מערוץ 1 | FAIL | Still asks which Pro-Q setting to change (OutputI, OutputP, HostByp, Receive, AutoGain, Band1…). It doesn't remove. |
| 3 | תוריד את הקומפרסור באופטו | OK | bx_opto Peak: 0 → 0, "כבר במינימום, אז לא השתנה". Mapped to Peak, which is at its minimum by default. |
| 4 | תוסיף מיני קורג | OK | "נוצר ערוץ miniKORG 01 (2 ערוצים)… פתחתי miniKORG בערוץ miniKORG 01". |
| 5 | תוסיף אופטו לערוץ 1 (no opto present) | OK | "יש כמה אפקטים שמתאימים ל"אופטו". איזה מהם?" [bx_opto] [TR5 Opto Comp] [ביטול]. Choosing bx_opto inserted it on Ins. 4. |
| 6 | תעלה רזוננס במיני קורג (miniKORG 01 present) | FAIL | "לא מצאתי הגדרה כזו ב-miniKORG 01 (יש בו 148)…" |

Retest 6 detail:
- copilot.params holds 71 names for "miniKORG": MasterP, Portame, BenderO, VCO1Mod, VCO1Sca, EffectO, VCO2Mod, VCO2Pit, VCOBala, Vibrato, … ReverbM, MasterO, Bypass.
- It holds only 7 for "miniKORG 01".
- No Cutoff/Peak/Reso (filter) names are among them. Either the Mackie list Copilot read is shorter than the 148 it reports, or the filter section isn't exposed under those names.

## Retest of c8ba4e2 (CI zip 39a96ef)

| Phrase | Result | What happened |
|---|---|---|
| מה אפשר לשנות ב-Baby Comeback? | OK | It listed the parameters (DelayMo, DelayTi, Flavor, Ping-Po, Feedback, Wet/Out, Dry/Out, Ducker, Backgro…). |
| תעלה את ה-Mix ב-Baby Comeback | OK? | Dry/Out 100.00 → 113.00. It picked Dry/Out for "Mix"; Wet/Out may be the better match. |
| תוסיף Black Box Analog Design HG-2 לערוץ 1 | FAIL | "ביקשת Black Box Analog Design HG-2, אבל ב-Cubase אין אפקט בשם הזה, והחיפוש שלו טען את הקרוב ביותר: Black Box Analog D-2. להשאיר אותו?" [להשאיר] [להסיר]. The plug-in is the right one; Cubase cuts its name to "Black Box Analog D-2". |
| מה אפשר לשנות / Mix ב-Black Box Analog Design HG-2 | FAIL | "לא מצאתי Black Box Analog Design HG-2 ב-Audio 01." The full VST3 name isn't matched to Cubase's cut name "Black Box Analog D-2". |
| תוריד את פרו-קיו מערוץ 1 (after an OutputL edit) | OK | "הסרתי את Pro-Q 3 מ-Insert 3 של Audio 01". |
| תוסיף bx_rockrack V3 לערוץ 1 | OK | "פתחתי bx_rockrack V3 ב-Insert 3 של Audio 01". |
| תעלה רזוננס במיני קורג (miniKORG 01 present) | FAIL | Still "לא מצאתי הגדרה כזו ב-miniKORG 01 (יש בו 148)". |

## Retest of 4d4c97c (CI zip 8331a94)

| Phrase | Result | What happened |
|---|---|---|
| תוסיף Black Box Analog Design HG-2 לערוץ 1 | OK | "פתחתי Black Box Analog D-2 ב-Insert 1 של Audio 01". No keep/remove question. |
| מה אפשר לשנות ב-Black Box Analog Design HG-2? | OK | It listed the parameters (Air In, AltTube, SatF, Saturat, InputGa, Density, Cal., Air, Bank, MeterMo, Mix, Output…). |
| תעלה את ה-Mix ב-Black Box Analog Design HG-2 | OK | Mix 100 → 100, "כבר במקסימום". |
| תעלה את ה-Mix ב-Baby Comeback | FAIL | Still Dry/Out 100.00 → 113.00. Wet/Out exists, but Dry/Out was chosen. |
| תעלה רזוננס במיני קורג | OK | "ב-miniKORG 01 אין Resonance. ההגדרות של הפילטר שלו: TravelV, Travele, BrightO. אפשר לבקש אחת מהן בשמה." |

Sweep note: in batch 2, EVE-MP5 was graded "no insert" only because its log line hadn't reached disk 75 s after the batch. The chat shows "פתחתי EVE-MP5 ב-Insert 1 של Audio 01". The grading wait is now 150 s.

## Retest of 35b23f0 / 07a465c (CI zip c306cfa)

| Phrase | Result | What happened |
|---|---|---|
| תוסיף Graillon 2 לערוץ 1 | OK | "פתחתי Auburn Sounds Gr2-64 ב-Insert 1 של Audio 01". |
| מה אפשר לשנות ב-Graillon 2? | FAIL | Still "על איזה ערוץ לשנות? …" [Audio 01]. The settings path doesn't map Graillon 2 to the placed "Auburn Sounds Gr2-64". |
| תסיר את Graillon 2 מערוץ 1 | OK | "הסרתי את Auburn Sounds Gr2-64 מ-Insert 1 של Audio 01". |
| תוסיף Guitar Rig 6 לערוץ 1 | OK | Insert 1, no new track. |
| תוסיף I Wish לערוץ 1 | OK | Insert 2, no question. |
| תוסיף MAGC לערוץ 1 | OK | Insert 3, no question. |
| תעלה את ה-Mix ב-Baby Comeback | OK | Wet/Out 100.00 → 113.00. |
| תעלה את ה-Mix ב-MCompressor | FAIL | "MCompressor ב-Audio 01: Maximiz Off → On". MCompressor has no Mix parameter (Gain, Outputg, Attack, Release, RMSleng, Threshold, Ratio, Kneemod, Kneesiz, Linkcha, Maximiz, Customs, Param 1-4, previou, next(Pr, Bypass, Program). "Mix" fuzzy-matched "Maximiz", and the switch was turned on. It should say there is no Mix. |

Sweep notes:
- Batch 4 (46–60): all inserts OK. MFreqShifter (the last one in the batch) was again graded "no insert" because of a late log flush; the chat shows "פתחתי MFreqShifter ב-Insert 1".
- The sweep now sends a harmless question before grading, to force the log to disk.

## Retest on CI zip 2df12b3

| Phrase | Result | What happened |
|---|---|---|
| מה אפשר לשנות ב-Graillon 2? (placed as "Auburn Sounds Gr2-64") | PASS | It lists Graillon's parameters (… Inertia, Allow C … Allow B yes, Inv.1st/Inv.2nd no). Footer example: "תעלה את ה-inf… ב-Auburn Sounds Gr2-64". |
| תעלה את ה-Mix ב-MCompressor | PASS | "ב-MCompressor אין Mix. איזו הגדרה של MCompressor לשנות?" with chips Gain, Outputg, Threshold, Release, RMSleng, Attack, Kneesiz, Linkcha, Ratio, Kneemod, ביטול. Nothing changed. ביטול → "לא שיניתי כלום." |

Sweep batch 5 (61–75): MMetronome failed. "תוסיף MMetronome לערוץ 1" → "המטרונום דלוק" (אומת בכפתור ה-Click ב-Cubase). The plug-in name was taken as the metronome command, and nothing was inserted. The other 14 inserted and removed fine.

## Retest on CI zip 86fd52f

| Phrase | Result | What happened |
|---|---|---|
| תוסיף MMetronome לערוץ 1 | PASS | "פתחתי MMetronome ב-Insert 1 של Audio 01." The Click button was not touched. |
| תסיר את MMetronome מערוץ 1 | PASS | "הסרתי את MMetronome מ-Insert 1 של Audio 01." |
| תדליק את המטרונום | PASS | "המטרונום כבר דולק." (read from the Click button). The metronome is ON by Daniel's default setting, so it was left on. |

Sweep batch 6 (76–90):
- FAIL: "תוסיף Ozone 9 Elements לערוץ 1" → "יש כמה אפקטים שמתאימים ל"ozone". איזה מהם?" [Ozone Imager 2] [Ozone 9 Elements]. The exact name with a digit doesn't win.
- FAIL: "תוסיף Ozone Imager 2 לערוץ 1" → "ביקשת Imager, אבל ב-Cubase אין אפקט בשם הזה… טען … Ozone Imager 2. להשאיר אותו?" "Ozone" was dropped from the request. The list, Mix and remove requests then answered "לא מצאתי Imager ב-Audio 01" (remove: "יש שם: Ozone Imager 2"). It stayed in slot 1.
- OK (Mackie / learned): MSaturator 24/22, MSpectralPan 43/40, MStereoExpander 13/13, MStereoScope 3/3, MTremolo 16/16, MTuner 27/24, MUtility 41/35, MVibrato 19/18, MWaveFolder 16/16, MWaveShaper 31/31, Neutron 3 Elements 99/92, P11 Abyss 64/57, P42 Climax 43/37. P42 Climax Mix changed 0% D → 10% D.

## Retest on CI zip a9f543d (Ozone)

| Phrase | Result | What happened |
|---|---|---|
| תוסיף Ozone 9 Elements לערוץ 1 | PASS | "פתחתי Ozone 9 Elements ב-Insert 1 של Audio 01." No question. |
| תוסיף Ozone Imager 2 לערוץ 1 | PASS | "פתחתי Ozone Imager 2 ב-Insert 2 של Audio 01." No "ביקשת Imager". |
| מה אפשר לשנות ב-Ozone Imager 2? | PASS | It lists Width 0.00, GlobalB Off, EnableS Off, Stereoi 6.00. |
| תעלה את ה-Mix ב-Ozone Imager 2 | PASS | "ב-Ozone Imager 2 אין Mix. איזו הגדרה…" with chips. Nothing changed. |
| תסיר את Ozone Imager 2 / Ozone 9 Elements מערוץ 1 | PASS | Both removed (Insert 2, then Insert 1). |

Sweep batch 7 (91–105) is being rerun. Copilot answered more slowly on the FabFilter plug-ins than the sweep's per-step wait, so its replies piled up one step behind and the grading shifted. The per-step waits are now 28/32/24/26 s.
Seen in the chat during that batch (Copilot bugs):
- "תוסיף Parallel Aggressor לערוץ 1" → "יש כמה אפקטים שמתאימים ל"parallel aggressor". איזה מהם?" [ParallelAggressor] [Parallel Aggressor]. Two installed formats; written with the space, the exact name should win.
- "תסיר את Parallel Aggressor מערוץ 1" (it wasn't on the channel, because the question above was still open) → "למחוק את Audio 01? אפשר לבטל עם "בטל"." [מחיקה] [ביטול]. Removing an effect that isn't present must not offer to delete the track. Nothing was pressed.

## Retest on CI zip e2d4cb7 (Parallel Aggressor), long waits (32 s per step)

| Phrase | Result | What happened |
|---|---|---|
| תוסיף Parallel Aggressor לערוץ 1 | PASS | "פתחתי Parallel Aggressor ב-Insert 1 של Audio 01." No question. |
| תסיר את Parallel Aggressor מערוץ 1 | PASS | "הסרתי את Parallel Aggressor מ-Insert 1 של Audio 01." |
| תסיר את Parallel Aggressor מערוץ 1 (again, now absent) | PASS | "אין אפקטים ב-Audio 01." No delete-track prompt; the track stayed. |
| תוסיף פרלל אגרסור לערוץ 1 | PASS | "פתחתי Parallel Aggressor ב-Insert 1 של Audio 01." |
| תסיר את פרלל אגרסור מערוץ 1 | PASS | "הסרתי את Parallel Aggressor מ-Insert 1 של Audio 01." |

Sweep batch 7 rerun (91–105, longer waits, build a9f543d): all 15 inserted and removed.
- params (Mackie / learned): P914 FFB 28/28, Parallel Aggressor 21/21, Pro-C 2 42/26, Pro-DS 19/17, Pro-G 33/30, Pro-MB 149/90, Pro-Q 3 345/260, Pro-R 86, pureComp 9/9, pureLimit 7/7, pureVerb 7/7, Replika 20/14, Saturation Knob 3/2, Saturn 2 0. Pro-L 2: no params line.
- Mix: Pro-MB 100.0% → 109.4% (Mix can go above 100%). Pro-R no change at 100%. pureVerb 30 → 36.
- Mix on Replika jumped from 75%/25 to 0%/100: one "raise" moved it to the far end.

## Retest on CI zip 2744bf9 (batch 7/8 fixes)

| Phrase | Result | What happened |
|---|---|---|
| תעלה את ה-Mix ב-Replika, then בטל | PASS | Mix 25/75% → 35/65% (one nudge). בטל → "ביטלתי: Mix ב-Replika." |
| תעלה את ה-Mix ב-Pro-MB (at 100%) | PASS | "Pro-MB ב-Audio 01: Mix כבר על 100.0%, כלומר רק האפקט נשמע. לא שיניתי." (hint: "אפשר לבקש ערך מדויק, למשל 120%, אם הפלאגין מאפשר") |
| תוריד, then תעלה, the Mix in Pro-MB | PASS | 100.0% → 90.55%, then 90.55% → 100.0%. |
| תעלה את ה-Mix ב-Supercharger, then בטל | PASS | "100% / → 10/90%" (one nudge, not 0/100). בטל → "ביטלתי: Mix ב-Supercharger." |
| תוסיף SpectraLayers לערוץ 1 | PASS | "SpectraLayers לא נטען כ-Insert. ב-Cubase 11 הוא הרחבת ARA: בוחרים אירוע אודיו בחלון הפרויקט, ואז Audio ← Extensions ← SpectraLayers. לא שיניתי כלום ב-Audio 01." (tag "VST3 OnlyARA"). Nothing was loaded. |
| Shadow Hills Mastering Compressor: insert, list, remove | PASS | Insert: "פתחתי ShadowHillsMastering ב-Insert 4". The list shows its params (DRe2, DAt2, DRa2, DTh2, Met2, Tra2, SCF2, DGa2, Bank, SCHP, Mix 100, Mode Stereo, VURe, Key In…). Remove: "הסרתי את ShadowHillsMastering מ-Insert 4". |

Sweep batch 9 (121–135) is being rerun.
- The first run never reached Copilot: after the batch restart, Copilot's window was open but behind the MixConsole, so every step was refused ("NOT typed"). Nothing was typed anywhere.
- The sweep now brings Copilot's window to the front before each step.
- lsread.js also crashed on a leveldb file that was copied while being written; it now keeps what it has read.

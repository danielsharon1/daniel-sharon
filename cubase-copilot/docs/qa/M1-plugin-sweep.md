# M1 plug-in sweep

Every installed plug-in was driven through Copilot in Cubase 11 (runs of 2026-12-06 to 2026-12-08, builds up to 974c015).
Effects: add on Audio 01, "מה אפשר לשנות", raise Mix, remove. Instruments: "תפתח <name>" on a new instrument track, then the list question.
"names" counts the distinct parameter names Copilot learned; Mix "no change (100)" means Copilot said it was already at maximum.

## VST3 effects (195)

| # | Plug-in | Vendor | Insert | Params | Names | Mix | Remove | Notes |
|---|---|---|---|---|---|---|---|---|
| 1 | Ampeg SVTVR Classic | Plugin Alliance | ok (slot 1) | 12 | 11 |  | ok |  |
| 2 | Amplifikation Creme | Kuassa | ok (slot 1) | 46 | 45 |  | ok |  |
| 3 | Amplifikation Vermilion | Kuassa | ok (slot 1) | 47 |  |  | ok |  |
| 4 | AmpliTube 5 | IK Multimedia | ok (slot 1) | 0 |  |  | ok | popup '‏‏שגיאה' [clicked 'ביטול'] |
| 5 | Auto-Key | Antares | ok (slot 1) | 1 | 1 |  | ok |  |
| 6 | Auto-Tune Pro | Antares | ok (slot 1) | 25 | 19 |  | ok |  |
| 7 | Baby Comeback | BABY Audio | ok (slot 1) |  |  |  | ok |  |
| 8 | Basslane | Tone Projects | ok (slot 1) | 12 |  |  | ok |  |
| 9 | Black Box Analog Design HG-2 | Plugin Alliance | ok (retest) |  |  |  | ok | Cubase cuts the name; matched since 2744bf9 (retest pass) |
| 10 | bx_cleansweep V2 | Plugin Alliance | ok (slot 2) | 9 | 8 |  | ok |  |
| 11 | bx_console Focusrite SC | Plugin Alliance | ok (slot 2) | 67 |  |  | ok |  |
| 12 | bx_masterdesk | Plugin Alliance | ok (slot 2) | 23 | 23 |  | ok |  |
| 13 | bx_opto | Plugin Alliance | ok (slot 2) | 10 | 10 | no change (100) | ok |  |
| 14 | bx_rockrack V3 | Plugin Alliance | ok (retest) |  |  |  | ok | name matching fixed; retest pass (M1-live-run-60.md) |
| 15 | bx_rockrack V3 Player | Plugin Alliance | ok (slot 2) | 4 |  |  | ok |  |
| 16 | bx_solo | Plugin Alliance | ok (slot 1) | 2 | 2 |  | ok |  |
| 17 | bx_subfilter | Plugin Alliance | ok (slot 1) | 8 | 7 |  | ok |  |
| 18 | Comeback Kid | BABY Audio | ok (slot 1) | 23 | 22 |  | ok |  |
| 19 | Crystalline | BABY Audio | ok (slot 1) | 32 |  |  | ok |  |
| 20 | DC1A3 | Klanghelm | ok (slot 1) | 8 |  | no change (100.0) | ok |  |
| 21 | dearVR MICRO | Dear Reality | ok (slot 1) | 10 | 8 |  | ok |  |
| 22 | DevilSpring | Lostin70s | ok (slot 1) | 6 |  | changed 0.50 -> 0.56 | ok |  |
| 23 | Dirty Tape | Softube | ok (slot 1) | 7 | 7 |  | ok |  |
| 24 | Efektor CH3604 | Kuassa | ok (slot 1) | 11 | 11 | changed 0.5000 -> 0.5629 | ok |  |
| 25 | Efektor OD3603 | Kuassa | ok (slot 1) | 10 | 9 |  | ok |  |
| 26 | Efektor RV3604 | Kuassa | ok (slot 1) | 9 | 9 |  | ok |  |
| 27 | El Juan Limiter | Korneff Audio | ok (slot 1) | 14 | 11 |  | ok |  |
| 28 | elysia niveau filter | Plugin Alliance | ok (slot 1) | 5 |  |  | ok |  |
| 29 | EVE-AT4 | Kuassa | ok (slot 1) | 14 | 14 |  | ok |  |
| 30 | EVE-MP5 | Kuassa | ok (slot 1) | 24 | 18 |  | ok |  |
| 31 | Fresh Air | Slate Digital | ok (slot 1) | 4 | 4 |  | ok |  |
| 32 | Gatekeeper | Polyverse Music | ok (slot 1) | 402 |  |  | ok |  |
| 33 | Graillon 2 | Auburn Sounds | ok (retest) |  |  |  | ok | Cubase cuts the name; matched since 2744bf9 (retest pass) |
| 34 | Guitar Rig 6 | Native Instruments | ok (retest) |  |  |  | ok | name matching fixed; retest pass (M1-live-run-60.md) |
| 35 | HoRNetAnalogStage | HoRNet | ok (slot 2) | 138 |  |  | ok |  |
| 36 | I Heart NY | BABY Audio | ok (slot 2) | 5 | 5 |  | ok |  |
| 37 | I Wish | Polyverse Music | ok (retest) |  |  |  | ok | name matching fixed; retest pass (M1-live-run-60.md) |
| 38 | IVGI2 | Klanghelm | ok (slot 2) | 10 |  |  | ok |  |
| 39 | Little Plate | Soundtoys | ok (slot 2) | 5 | 5 | no change (100.0) | ok |  |
| 40 | Lunar Lander | Pulsar Modular | ok (slot 2) | 32 | 31 |  | ok |  |
| 41 | Maag EQ2 | Plugin Alliance | ok (slot 2) | 10 | 10 |  | ok |  |
| 42 | MadFilter | Rast Sound | ok (slot 2) | 10 |  |  | ok |  |
| 43 | MAGC | MeldaProduction | ok (retest) |  |  |  | ok | name matching fixed; retest pass (M1-live-run-60.md) |
| 44 | Magic Dice | BABY Audio | ok (slot 2) | 3 | 3 |  | ok |  |
| 45 | Manipulator | Polyverse Music | ok (slot 1) | 194 | 87 |  | ok |  |
| 46 | MAutopan | MeldaProduction | ok (slot 1) | 15 | 15 |  | ok |  |
| 47 | MAutoPitch | MeldaProduction | ok (slot 1) | 27 | 27 |  | ok |  |
| 48 | MBandPass | MeldaProduction | ok (slot 1) | 18 | 16 |  | ok |  |
| 49 | MBitFun | MeldaProduction | ok (slot 1) | 98 | 86 |  | ok |  |
| 50 | MCCGenerator | MeldaProduction | ok (slot 1) | 48 | 20 |  | ok |  |
| 51 | MChannelMatrix | MeldaProduction | ok (slot 1) | 259 | 6 |  | ok |  |
| 52 | MCharmVerb | MeldaProduction | ok (slot 1) | 32 | 28 |  | ok |  |
| 53 | MComb | MeldaProduction | ok (slot 1) | 71 | 28 |  | ok |  |
| 54 | MCompressor | MeldaProduction | ok (slot 1) | 20 | 20 |  | ok |  |
| 55 | MConvolutionEZ | MeldaProduction | ok (slot 1) | 10 | 10 |  | ok |  |
| 56 | MEqualizer | MeldaProduction | ok (slot 1) | 54 | 38 |  | ok |  |
| 57 | MFlanger | MeldaProduction | ok (slot 1) | 25 | 25 |  | ok |  |
| 58 | MFreeformPhase | MeldaProduction | ok (slot 1) | 5 | 5 |  | ? | remove not seen in the log (last in its batch, or a cut name) |
| 59 | MFreqShifter | MeldaProduction | ok (retest) |  |  |  | ok | log flushed late; the chat shows it inserted |
| 60 | Micro | FabFilter | ok (slot 1) | 9 |  |  | ok |  |
| 61 | MixBox | IK Multimedia | ok (slot 1) | 164 | 12 |  | ok |  |
| 62 | MJUCjr | Klanghelm | ok (slot 1) | 6 | 5 |  | ok |  |
| 63 | MLoudnessAnalyzer | MeldaProduction | ok (slot 1) | 9 | 9 |  | ok |  |
| 64 | MMetronome | MeldaProduction | ok (retest) |  |  |  | ok | was taken for the metronome; fixed, retest pass |
| 65 | MNoiseGenerator | MeldaProduction | ok (slot 1) | 58 | 41 |  | ok |  |
| 66 | MNotepad | MeldaProduction | ok (slot 1) | 4 | 4 |  | ok |  |
| 67 | MOscillator | MeldaProduction | ok (slot 1) | 17 | 16 |  | ok |  |
| 68 | MOscilloscope | MeldaProduction | ok (slot 1) | 3 | 3 |  | ok |  |
| 69 | Movement | Output | ok (slot 1) | 0 |  |  | ok |  |
| 70 | MPhaser | MeldaProduction | ok (slot 1) | 22 | 22 |  | ok |  |
| 71 | MRatio | MeldaProduction | ok (slot 1) | 12 | 11 |  | ok |  |
| 72 | MRatioMB | MeldaProduction | ok (slot 1) | 131 | 80 |  | ok |  |
| 73 | MRecorder | MeldaProduction | ok (slot 1) | 14 | 14 |  | ok |  |
| 74 | MRingModulator | MeldaProduction | ok (slot 1) | 18 | 13 |  | ok |  |
| 75 | MSaturator | MeldaProduction | ok (slot 1) | 24 | 22 |  | ok |  |
| 76 | MSpectralPan | MeldaProduction | ok (slot 1) | 43 | 40 |  | ok |  |
| 77 | MStereoExpander | MeldaProduction | ok (slot 1) | 13 | 13 |  | ok |  |
| 78 | MStereoScope | MeldaProduction | ok (slot 1) | 3 | 3 |  | ok |  |
| 79 | MTremolo | MeldaProduction | ok (slot 1) | 16 | 16 |  | ok |  |
| 80 | MTuner | MeldaProduction | ok (slot 1) | 27 | 24 |  | ok |  |
| 81 | MUtility | MeldaProduction | ok (slot 1) | 41 | 35 |  | ok |  |
| 82 | MVibrato | MeldaProduction | ok (slot 1) | 19 | 18 |  | ok |  |
| 83 | MWaveFolder | MeldaProduction | ok (slot 1) | 16 | 16 |  | ok |  |
| 84 | MWaveShaper | MeldaProduction | ok (slot 1) | 31 | 31 |  | ok |  |
| 85 | Neutron 3 Elements | iZotope, Inc. | ok (slot 1) | 99 | 92 |  | ok |  |
| 86 | Ozone 9 Elements | iZotope, Inc. | ok (retest) |  |  |  | ok | name matching fixed; retest pass (M1-live-run-60.md) |
| 87 | Ozone Imager 2 | iZotope, Inc. | ok (retest) |  |  |  | ok | name matching fixed; retest pass (M1-live-run-60.md) |
| 88 | P11 Abyss | Pulsar Modular | ok (slot 2) | 64 | 57 |  | ok |  |
| 89 | P42 Climax | Pulsar Modular | ok (slot 2) | 43 | 37 | changed 0% D -> 10% D | ok |  |
| 90 | P914 FFB | Pulsar Modular | ok (slot 1) | 28 | 28 |  | ok |  |
| 91 | Parallel Aggressor | BABY Audio | ok (slot 1) | 21 | 21 |  | ok |  |
| 92 | Pro-C 2 | FabFilter | ok (slot 1) | 42 | 26 |  | ok |  |
| 93 | Pro-DS | FabFilter | ok (slot 1) | 19 | 17 |  | ok |  |
| 94 | Pro-G | FabFilter | ok (slot 1) | 33 | 30 |  | ok |  |
| 95 | Pro-L 2 | FabFilter | ok (slot 1) |  |  |  | ok |  |
| 96 | Pro-MB | FabFilter | ok (slot 1) | 149 | 90 | changed 100.0% -> 109.4% | ok |  |
| 97 | Pro-Q 3 | FabFilter | ok (slot 1) | 345 | 260 |  | ok |  |
| 98 | Pro-R | FabFilter | ok (slot 1) | 86 |  | no change (100%) | ok |  |
| 99 | pureComp | sonible | ok (slot 1) | 9 | 9 |  | ok |  |
| 100 | pureLimit | sonible | ok (slot 1) | 7 | 7 |  | ok |  |
| 101 | pureVerb | sonible | ok (slot 1) | 7 | 7 | changed 30 -> 36 | ok |  |
| 102 | Replika | Native Instruments | ok (slot 1) | 20 | 14 | changed 75%/25 -> 0%/100 | ok |  |
| 103 | Saturation Knob | Softube | ok (slot 1) | 3 | 2 |  | ok |  |
| 104 | Saturn 2 | FabFilter | ok (slot 1) | 0 |  |  | ok |  |
| 105 | Schoeps Double MS | Plugin Alliance | ok (slot 1) | 14 | 9 |  | ok |  |
| 106 | SDRR2tube | Klanghelm | ok (slot 1) | 18 | 17 |  | ok |  |
| 107 | Shadow Hills Mastering Compressor | Plugin Alliance | ok (slot 1) |  |  |  | ok |  |
| 108 | Simplon | FabFilter | ok (slot 1) | 18 |  |  | ok |  |
| 109 | Smooth Operator | BABY Audio | ok (slot 1) | 20 | 16 |  | ok |  |
| 110 | Spaced Out | BABY Audio | ok (slot 1) | 46 | 27 |  | ok |  |
| 111 | Spaz | Two Clicks | ok (slot 1) | 2 | 2 |  | ok |  |
| 112 | SpectraLayers | Steinberg | ok (slot 1) |  |  |  | ? | ARA-only, Copilot says so |
| 113 | SPL Attacker Plus | Plugin Alliance | ok (slot 2) | 7 | 7 | no change (100.00) | ok |  |
| 114 | SPL Free Ranger | Plugin Alliance | ok (slot 2) | 8 | 8 |  | ok |  |
| 115 | Super VHS | BABY Audio | ok (slot 2) | 9 | 9 | no change (100.00) | ok |  |
| 116 | Supercharger | Native Instruments | ok (slot 2) | 8 | 8 | changed 100% / -> 0%/100 | ok |  |
| 117 | TAIP | BABY Audio | ok (slot 1) | 15 | 15 | no change (100) | ok |  |
| 118 | TAL-Reverb-2 | TAL-Togu Audio Line | ok (slot 1) | 14 | 12 |  | ok |  |
| 119 | Tape MELLO-FI | Arturia | ok (slot 1) | 16 | 16 |  | ? | remove not seen in the log (last in its batch, or a cut name) |
| 120 | TDR VOS SlickEQ | Tokyo Dawn Labs | ok (slot 1) | 22 | 22 |  | ok |  |
| 121 | TENSjr | Klanghelm | ok (slot 1) | 8 | 8 | no change (WET) | ok |  |
| 122 | Timeless 3 | FabFilter | ok (slot 1) | 0 |  |  | ok | exposes no parameters over Mackie (honest answer) |
| 123 | TONEX | IK Multimedia | ok (slot 1) | 41 | 41 | no change (100) | ok |  |
| 124 | TR5 Black 76 | IK Multimedia | ok (slot 1) | 6 | 6 |  | ok |  |
| 125 | TR5 Brickwall Limiter | IK Multimedia | ok (slot 1) | 5 |  |  | ok |  |
| 126 | TR5 British Channel | IK Multimedia | ok (slot 1) | 34 | 32 |  | ok |  |
| 127 | TR5 Bus Compressor | IK Multimedia | ok (slot 1) | 8 | 8 |  | ok |  |
| 128 | TR5 Classic Clipper | IK Multimedia | ok (slot 1) | 4 | 4 |  | ok |  |
| 129 | TR5 Classic Comp | IK Multimedia | ok (slot 1) | 8 | 8 |  | ok |  |
| 130 | TR5 Classic EQ | IK Multimedia | ok (slot 1) | 20 |  |  | ok |  |
| 131 | TR5 Classic Multi Band Limiter | IK Multimedia | ok (slot 1) | 11 |  |  | ok |  |
| 132 | TR5 Comprexxor | IK Multimedia | ok (slot 1) | 27 | 23 |  | ok |  |
| 133 | TR5 CSR Hall | IK Multimedia | ok (slot 1) | 26 | 26 | no change (100.00) | ok |  |
| 134 | TR5 CSR Inverse | IK Multimedia | ok (slot 1) | 23 | 23 | no change (100.00) | ok |  |
| 135 | TR5 CSR Plate | IK Multimedia | ok (slot 1) | 28 | 25 | no change (100.00) | ok |  |
| 136 | TR5 CSR Room | IK Multimedia | ok (slot 1) | 22 | 21 | no change (100.00) | ok |  |
| 137 | TR5 De Esser | IK Multimedia | ok (slot 1) | 3 | 3 |  | ok |  |
| 138 | TR5 Dyna-Mu | IK Multimedia | ok (slot 1) | 15 | 12 |  | ok |  |
| 139 | TR5 EQ-73 | IK Multimedia | ok (slot 1) | 12 | 12 |  | ok |  |
| 140 | TR5 EQ-81 | IK Multimedia | ok (slot 1) | 20 | 18 |  | ok |  |
| 141 | TR5 EQP-1A | IK Multimedia | ok (slot 1) | 10 | 10 |  | ok |  |
| 142 | TR5 EQ-PA | IK Multimedia | ok (slot 1) | 15 | 15 |  | ok |  |
| 143 | TR5 EQ-PB | IK Multimedia | ok (slot 1) | 16 | 15 |  | ok |  |
| 144 | TR5 EQ-PG | IK Multimedia | ok (slot 1) | 16 | 16 |  | ok |  |
| 145 | TR5 EQual | IK Multimedia | ok (slot 1) | 131 | 84 |  | ok |  |
| 146 | TR5 Fame Studio Reverb | IK Multimedia | ok (slot 1) | 10 |  |  | ok |  |
| 147 | TR5 Joe Chiccarelli Vocal Strip | IK Multimedia | ok (retest) |  |  |  | ok | was caught by the Channel Strip intent; fixed, pass on 4c8102e (29 params) |
| 148 | TR5 Leslie | IK Multimedia | ok (slot 1) | 42 | 33 |  | ok |  |
| 149 | TR5 Linear Phase EQ | IK Multimedia | ok (slot 1) | 38 |  |  | ok |  |
| 150 | TR5 Master EQ-432 | IK Multimedia | ok (slot 1) | 15 | 8 |  | ok |  |
| 151 | TR5 Master Match | IK Multimedia | ok (slot 1) | 1 | 1 |  | ok |  |
| 152 | TR5 Metering | IK Multimedia | ok (slot 1) | 1 | 1 |  | ok |  |
| 153 | TR5 Mic Room | IK Multimedia | ok (slot 1) | 6 | 6 |  | ok |  |
| 154 | TR5 One | IK Multimedia | ok (slot 1) | 10 | 10 |  | ok |  |
| 155 | TR5 Opto Comp | IK Multimedia | ok (slot 1) | 7 | 7 |  | ok |  |
| 156 | TR5 Precision Comp-Limiter | IK Multimedia | ok (slot 1) | 12 |  |  | ok |  |
| 157 | TR5 Quad Compressor | IK Multimedia | ok (slot 1) | 41 | 17 |  | ok |  |
| 158 | TR5 Quad Image | IK Multimedia | ok (slot 1) | 9 | 9 |  | ok |  |
| 159 | TR5 Quad Limiter | IK Multimedia | ok (slot 1) | 33 | 17 |  | ok |  |
| 160 | TR5 Saturator X | IK Multimedia | ok (slot 1) | 5 | 5 |  | ok |  |
| 161 | TR5 Space Delay | IK Multimedia | ok (slot 1) | 24 | 24 |  | ok |  |
| 162 | TR5 Stealth Limiter | IK Multimedia | ok (slot 1) | 3 | 3 |  | ok |  |
| 163 | TR5 Suite | IK Multimedia | ok (slot 1) | 17 | 17 |  | ok |  |
| 164 | TR5 Sunset Sound Studio Reverb | IK Multimedia | ok (slot 1) | 8 |  |  | ? | removed per the chat ("TR5SunsetSoundStudio") |
| 165 | TR5 Tape Echo | IK Multimedia | ok (slot 1) | 15 | 12 |  | ok |  |
| 166 | TR5 Tape Machine 24 | IK Multimedia | ok (slot 1) | 14 | 14 |  | ok |  |
| 167 | TR5 Tape Machine 440 | IK Multimedia | ok (slot 1) | 14 | 14 |  | ok |  |
| 168 | TR5 Tape Machine 80 | IK Multimedia | ok (slot 1) | 14 | 14 |  | ok |  |
| 169 | TR5 Tape Machine 99 | IK Multimedia | ok (slot 1) | 13 | 13 |  | ok |  |
| 170 | TR5 TASCAM 388 | IK Multimedia | ok (slot 1) | 16 | 16 |  | ok |  |
| 171 | TR5 TASCAM PORTA ONE | IK Multimedia | ok (slot 1) | 12 | 12 |  | ok |  |
| 172 | TR5 TEAC A-3340S | IK Multimedia | ok (slot 1) | 14 | 14 |  | ok |  |
| 173 | TR5 TEAC A-6100 MKII | IK Multimedia | ok (slot 1) | 14 | 14 |  | ok |  |
| 174 | TR5 VC-670 | IK Multimedia | ok (slot 1) | 10 | 8 |  | ok |  |
| 175 | TR5 White 2A | IK Multimedia | ok (slot 1) | 4 | 4 |  | ok |  |
| 176 | TR5 White Channel | IK Multimedia | ok (slot 1) | 35 | 33 |  | ok |  |
| 177 | ValhallaDelay | Valhalla DSP, LLC | ok (slot 1) | 39 | 38 | changed 50.0 % -> 60.2 % | ok |  |
| 178 | ValhallaFreqEcho | Valhalla DSP, LLC | ok (slot 1) | 9 | 9 |  | ok |  |
| 179 | ValhallaPlate | Valhalla DSP, LLC | ok (slot 1) | 13 | 13 | no change (100.0) | ok |  |
| 180 | ValhallaRoom | Valhalla DSP, LLC | ok (slot 1) | 21 | 19 | no change (100.00) | ok |  |
| 181 | ValhallaShimmer | Valhalla DSP, LLC | ok (slot 1) | 14 | 14 |  | ok |  |
| 182 | ValhallaSpaceModulator | Valhalla DSP, LLC | ok (slot 1) | 7 |  |  | ok |  |
| 183 | ValhallaSupermassive | Valhalla DSP, LLC | ok (slot 1) | 19 | 19 | changed 50.0 % -> 60.2 % | ok |  |
| 184 | ValhallaUberMod | Valhalla DSP, LLC | ok (slot 1) | 36 | 33 | changed 50.00 -> 56.30 | ok |  |
| 185 | ValhallaVintageVerb | Valhalla DSP, LLC | ok (slot 1) | 18 | 18 | no change (100.0) | ok |  |
| 186 | Vinyl | iZotope | ok (slot 1) | 17 | 16 |  | ok |  |
| 187 | Vocal Doubler | iZotope, Inc. | ok (slot 1) | 5 | 5 |  | ok |  |
| 188 | VocalSynth 2 | iZotope, Inc. | ok (slot 1) | 188 | 94 |  | ok |  |
| 189 | Volcano 3 | FabFilter | ok (slot 1) | 0 |  |  | ok | exposes no parameters over Mackie (honest answer) |
| 190 | Voltage Modular FX | Cherry Audio | ok (slot 1) |  |  |  | ok | list question fixed in a501da8/3fc03cf (retest 136ed01 pass); its 40 params are named only 1-40 |
| 191 | VORTEX Trip | Daniel Sharon | ok (slot 1) | 12 | 12 | no change (100) | ok |  |
| 192 | Wider | Polyverse Music | ok (slot 1) | 2 | 2 |  | ok |  |
| 193 | Youlean Loudness Meter 2 | Youlean | ok (slot 1) | 1 |  |  | ok |  |
| 194 | Zebrify | u-he | ok (slot 1) | 515 |  |  | ok |  |
| 195 | ZRev | u-he | ok (slot 1) | 33 |  |  | ok |  |

## Cubase built-in effects (Steinberg) (53)

| # | Plug-in | Vendor | Insert | Params | Names | Mix | Remove | Notes |
|---|---|---|---|---|---|---|---|---|
| 1 | AmpSimulator | Steinberg | ok (slot 1) | 11 | 11 |  | ok |  |
| 2 | Bitcrusher | Steinberg | ok (slot 1) | 6 | 6 | no change (100) | ok |  |
| 3 | Brickwall Limiter | Steinberg | ok (slot 1) | 6 | 6 |  | ok |  |
| 4 | Chopper | Steinberg | ok (slot 1) | 9 | 9 | no change (100) | ok |  |
| 5 | Compressor | Steinberg | ok (slot 1) | 14 | 14 |  | ok |  |
| 6 | CurveEQ | Steinberg | ok (slot 1) | 4 | 4 |  | ok |  |
| 7 | DaTube | Steinberg | ok (slot 1) | 4 | 4 | no change (100) | ok |  |
| 8 | DeEsser | Steinberg | ok (slot 1) | 14 | 14 |  | ok |  |
| 9 | Distortion | Steinberg | ok (slot 1) |  |  |  | ? | Cubase search lists the whole category first; pick-in-selector flow pass on 136ed01 |
| 10 | Distroyer | Steinberg | ok (slot 2) | 14 | 13 | changed 50 % -> 60 % | ok |  |
| 11 | DJ-Eq | Steinberg | ok (slot 2) | 7 |  |  | ok |  |
| 12 | DualFilter | Steinberg | ok (slot 2) | 3 | 3 |  | ok |  |
| 13 | EnvelopeShaper | Steinberg | ok (slot 2) | 5 | 5 |  | ok |  |
| 14 | Expander | Steinberg | ok (slot 2) | 10 | 10 |  | ok |  |
| 15 | Frequency | Steinberg | ok (slot 2) | 241 | 178 |  | ok |  |
| 16 | Gate | Steinberg | ok (slot 1) | 13 | 13 |  | ok |  |
| 17 | GEQ-10 | Steinberg | ok (slot 1) | 16 | 16 |  | ok |  |
| 18 | GEQ-30 | Steinberg | ok (slot 1) | 36 | 36 |  | ok |  |
| 19 | Grungelizer | Steinberg | ok (slot 1) | 9 | 9 | changed 50 -> 56 | ok |  |
| 20 | Input Filter | Steinberg | FAIL |  |  |  | ? | hidden by Cubase; Copilot says so |
| 21 | Limiter | Steinberg | ok (slot 1) |  |  |  | ? | search loads Brickwall Limiter first; pick-in-selector flow |
| 22 | LoopMash FX | Steinberg | ok (slot 2) | 6 | 3 |  | ok |  |
| 23 | Magneto II | Steinberg | ok (slot 2) | 10 | 10 |  | ok |  |
| 24 | Maximizer | Steinberg | ok (slot 2) | 8 | 8 |  | ok |  |
| 25 | Metalizer | Steinberg | ok (slot 2) | 10 | 10 | no change (100) | ok |  |
| 26 | ModMachine | Steinberg | ok (slot 2) | 30 | 26 | changed 50 % -> 60 % | ok |  |
| 27 | MonoDelay | Steinberg | ok (slot 2) | 10 | 8 | changed 50.0 % -> 60.2 % | ok |  |
| 28 | MorphFilter | Steinberg | ok (slot 2) | 6 | 6 |  | ok |  |
| 29 | MultibandCompressor | Steinberg | ok (slot 2) | 50 | 47 |  | ok |  |
| 30 | MultibandEnvelopeShaper | Steinberg | ok (slot 2) |  |  |  | ? | works; the grader missed Cubase's cut name |
| 31 | MultibandExpander | Steinberg | ok (slot 1) | 54 | 51 |  | ok |  |
| 32 | MultiTap Delay | Steinberg | ok (slot 1) | 0 |  |  | ok | exposes no parameters over Mackie (honest answer) |
| 33 | Noise Gate | Steinberg | ok (slot 1) |  |  |  | ok | hidden by Cubase (legacy class, not in the insert list); Copilot says so |
| 34 | PingPongDelay | Steinberg | ok (slot 2) | 12 | 10 | changed 50.0 % -> 60.2 % | ok |  |
| 35 | Quadrafuzz v2 | Steinberg | ok (slot 2) | 94 | 78 |  | ok |  |
| 36 | RingModulator | Steinberg | ok (slot 2) |  |  |  | ok | search loads MRingModulator first; pick-in-selector flow |
| 37 | SoftClipper | Steinberg | ok (slot 3) | 6 | 6 |  | ok |  |
| 38 | Squasher | Steinberg | ok (slot 3) | 59 | 53 |  | ok |  |
| 39 | Standard Compressor | Steinberg | ok (slot 3) |  |  |  | ok | search loads Compressor first; pick-in-selector flow |
| 40 | Standard Limiter | Steinberg | ok (slot 4) |  |  |  | ok | search loads another plug-in first; pick-in-selector flow |
| 41 | StepFilter | Steinberg | ok (slot 5) | 268 | 268 | no change (100) | ok |  |
| 42 | StereoDelay | Steinberg | ok (slot 5) | 21 | 15 |  | ok |  |
| 43 | StudioEQ | Steinberg | ok (slot 5) | 21 | 21 |  | ok |  |
| 44 | Tape Saturation | Steinberg | ok (slot 5) |  |  |  | ok | search loads another plug-in first; pick-in-selector flow |
| 45 | ToneBooster | Steinberg | ok (slot 6) | 5 | 5 |  | ok |  |
| 46 | Tranceformer | Steinberg | ok (slot 1) | 11 | 11 | no change (100) | ok |  |
| 47 | Tube Compressor | Steinberg | ok (slot 1) | 16 | 16 | changed 50 % -> 60 % | ok |  |
| 48 | Tube Saturation | Steinberg | ok (slot 1) |  |  |  | ok | probably another plug-in first in the search; pick-in-selector flow |
| 49 | VintageCompressor | Steinberg | ok (slot 2) | 10 | 10 | no change (100) | ok |  |
| 50 | VST Amp Rack | Steinberg | ok (slot 2) | 169 | 53 |  | ok |  |
| 51 | VST Bass Amp | Steinberg | ok (slot 2) | 246 | 66 |  | ok |  |
| 52 | VSTDynamics | Steinberg | ok (slot 2) | 30 | 23 |  | ok |  |
| 53 | WahWah | Steinberg | ok (slot 2) | 9 | 9 |  | ok |  |

## VST2-only effects (24)

| # | Plug-in | Vendor | Insert | Params | Names | Mix | Remove | Notes |
|---|---|---|---|---|---|---|---|---|
| 1 | BabyComeback | BABY Audio | ok (slot 1) | 11 |  |  | ok |  |
| 2 | BC Chorus 4 VST(Mono) | Blue Cat Audio | ok (slot 1) |  |  |  | ok |  |
| 3 | BC Chorus 4 VST(Stereo) | Blue Cat Audio | ok (slot 1) |  |  |  | ok |  |
| 4 | BC Free Amp VST | Blue Cat Audio | ok (slot 1) |  |  |  | ok |  |
| 5 | ComebackKid | BABY Audio | ok (slot 1) | 23 |  |  | ok |  |
| 6 | DYNASAUR | AnalogObsession | ok (slot 1) | 42 | 35 |  | ok |  |
| 7 | EfektorCH3604 | Kuassa | ok (slot 1) | 11 |  | changed 0.5000 -> 0.5629 | ok |  |
| 8 | EfektorRV3604 | Kuassa | ok (slot 1) | 9 |  |  | ok |  |
| 9 | freeTILT x64 | Mixland | ok (slot 1) | 5 | 5 |  | ok |  |
| 10 | IHeartNY | BABY Audio | ok (slot 1) | 5 |  |  | ok |  |
| 11 | Limiter6-x64 | Vladislav Goncharov | ok (slot 1) | 33 | 33 |  | ok |  |
| 12 | LoudMax64 | Thomas Mundt | ok (slot 1) | 6 | 6 |  | ? | remove not seen in the log (last in its batch, or a cut name) |
| 13 | MagicDice | BABY Audio | ok (slot 1) | 3 | 3 |  | ok |  |
| 14 | MagicSwitch | BABY Audio | ok (slot 1) | 3 |  | no change (100.00) | ok |  |
| 15 | MixConvert | Steinberg Media Technologies | ok (slot 1) | 38 |  |  | ok |  |
| 16 | Movement_x64 | Output | ok (slot 1) | 0 |  |  | ok |  |
| 17 | OTT_x64 | Xfer Records | ok (slot 1) | 20 | 16 |  | ok |  |
| 18 | PanCake2-64bit | Cableguys | ok (slot 1) | 0 |  |  | ok |  |
| 19 | RareSE | AnalogObsession | ok (retest) |  |  |  | ok | insert asked for a channel; fixed in 20391f0, pass on a6687a2 |
| 20 | ReValver 4 x64 | Peavey Electronics | ok (slot 1) | 27 | 27 |  | ok |  |
| 21 | SmoothOperator | BABY Audio | ok (slot 1) | 20 | 16 |  | ok |  |
| 22 | SpacedOut | BABY Audio | ok (slot 1) | 46 | 27 |  | ok |  |
| 23 | SuperVHS | BABY Audio | ok (slot 1) | 9 |  | no change (100.00) | ok |  |
| 24 | SurroundPan | Steinberg Media Technologies | ok (slot 1) |  |  |  | ok | not offered on a stereo channel; extra window: Channel Settings : Audio 01 [stereo] |

## VST3 instruments (28)

| # | Instrument | Vendor | Params | Notes |
|---|---|---|---|---|
| 1 | Analog Lab V | Arturia |  |  |
| 2 | BBC Symphony Orchestra | Spitfire Audio | 300 |  |
| 3 | Surrealistic MG-1 Plus | Cherry Audio | 37 |  |
| 4 | Harmonus | Lostin70s | 30 |  |
| 5 | KeysOfThe70s | Lostin70s | 29 |  |
| 6 | DSynth | Daniel Sharon | 73 |  |
| 7 | One | FabFilter |  | opened Cubase menu commands; fixed, pass on 709004d |
| 8 | Twin 3 | FabFilter | 0 |  |
| 9 | Hammond B-3X | IK Multimedia | 154 |  |
| 10 | Komplete Kontrol | Native Instruments | 0 |  |
| 11 | Kontakt | Native Instruments | 528 |  |
| 12 | miniKORG | KORG | 148 |  |
| 13 | LABS | Spitfire Audio | 49 |  |
| 14 | MODO BASS 2 | IK Multimedia | 1 | only Bypass; gets the "doesn't expose" answer since 709004d |
| 15 | MODO DRUM | IK Multimedia | 1 | only Bypass |
| 16 | Pendulate | Newfangled Audio | 406 |  |
| 17 | Pianoteq 8 STAGE | Modartt | 94 |  |
| 18 | TB-303 | Roland Cloud | 151 |  |
| 19 | SampleTank 4 | IK Multimedia | 0 |  |
| 20 | Serum | Xfer Records | 317 |  |
| 21 | HALion Sonic SE | Steinberg Media Technologies |  |  |
| 22 | Padshop | Steinberg Media Technologies | 8 |  |
| 23 | Retrologue | Steinberg Media Technologies | 8 |  |
| 24 | Syntronik 2 | IK Multimedia | 401 |  |
| 25 | Voltage Modular | Cherry Audio | 129 |  |
| 26 | Zebra2 | u-he | 778 |  |
| 27 | Zebralette | u-he | 93 |  |
| 28 | ZebraHZ | u-he | 0 |  |

## Cubase built-in instruments (5)

| # | Instrument | Vendor | Params | Notes |
|---|---|---|---|---|
| 1 | LoopMash | Steinberg | 53 |  |
| 2 | Prologue | Steinberg | 168 |  |
| 3 | Spector | Steinberg | 137 |  |
| 4 | Mystic | Steinberg | 141 |  |
| 5 | Groove Agent SE | Steinberg |  | Automat placeholder rows hidden, pass on 136ed01 |

## VST2-only instruments (10)

| # | Instrument | Vendor | Params | Notes |
|---|---|---|---|---|
| 1 | AGML2 | Ample Sound | 102 |  |
| 2 | Hybrid_x64 | AIR Music Technology | 688 |  |
| 3 | MiniGrand_x64 | AIR Music Technology | 7 |  |
| 4 | MPC Beats64 | Akai Professional | 1 |  |
| 5 | Sylenth1 | LennarDigital | 244 |  |
| 6 | SynthMasterPlayer | KV331 Audio | 17 |  |
| 7 | T-Force Alpha Plus x64 | Mastrcode Music |  | list question fixed in 7b2dd0d (pass on 52a94bc); parameter changes (MainVol, LFO2Pha, LFO2Fre, OSC1Oct) pass on a124da2 to f4f6a64 |
| 8 | TyrellN6(x64) | u-he | 93 |  |
| 9 | UVIWorkstationVSTx64 | UVI | 129 |  |
| 10 | Velvet_x64 | AIR Music Technology | 94 |  |

## Newly installed plug-in

On 974c015, Wolf Shaper 1.0.2 (VST3), never seen by Copilot before: after a Cubase restart Copilot added it, listed its 10 settings, changed Wet from 1.0000 to 0.9370, bypassed it and removed it (pass). It was then deleted; after the next restart, asking for it added nothing and offered Chopper and Super VHS as matches for "shaper".

## Open

- Plug-ins with many parameters (e.g. Zebra2 778, Hybrid 688) read slowly: about half a second per 8 parameters.
- Unplugging, on 974c015: the V49 and the Focusrite were each unplugged and reconnected while Copilot ran, and each change was announced once (pass). Not run: asking Copilot about the card while it is unplugged, because Cubase shows a modal dialog.

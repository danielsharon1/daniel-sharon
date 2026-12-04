# M1 live run 50 (build 0aa4e1d = 6a53834; 7bb8eb5 adds only tests)

Date: 2026-12-04/05, 23:49–00:17 local time (the Cubase clock read 21:54–22:16). Daniel idle (2729 s), Codex idle.

## Setup
- Installed build: Copilot.vst3 6,096,896 bytes, 12/04 21:09:40, the CI build 0aa4e1d.
  - `git diff --stat 0aa4e1d 7bb8eb5` touches only `m1/test/*`, so this build has all of 7bb8eb5's code.
- Cubase restarted with Don't Save, Create Empty, Copilot on Stereo Out.
- Audio 01 and Retrologue 01 were made through Copilot.
- Nothing was saved.

## 1. The 0dfd254 items

| Request | Copilot | Check | Verdict |
|---|---|---|---|
| מה האטאק של הפילטר ברטרולוג | "DCFAtta ב-Retrologue 01: 0." (Mackie Quick Controls) | read only | **PASS** |
| תוריד את הקאטאוף ב-Audio 01 | "Audio 01 הוא לא ערוץ של סינת, אז אין לו Cutoff. פרמטרים של צליל אני משנה בערוץ של סינת (למשל: "תוריד את הקאטאוף ברטרולוג")." | the Retrologue window is pixel-identical to before; nothing touched | **PASS** |
| תשים קומפרסור בסטריפ ב-Audio 01 | "הוספתי Standard Compressor ל-Channel Strip של Audio 01." **No channel question.** | Channel Settings: Comp slot `Standard …or` | **PASS** |
| מה הקומפרסור בסטריפ של אודיו 1 | "ב-Channel Strip של Audio 01, קומפרסור: Standard Compressor." | — | **PASS** |

## 2. Strip type change and parameters (Audio 01)

| # | Request | Copilot | Check | Verdict |
|---|---|---|---|---|
| 2a | תשנה את הקומפרסור בסטריפ של אודיו 1 לווינטג' | "ב-Channel Strip של Audio 01: Standard Compressor → VintageCompressor." | Channel Settings: `VintageCo…or`. **MCU page 2: not offered** (below) | type **PASS**, page **FAIL** |
| 2b | תוריד את הת'רשהולד … ל--30 | "פתחתי את Channel Settings של Audio 01. Cubase לא מראה ב-Mackie את הפרמטרים של VintageCompressor (אין לו דף פרמטרים), אז לא שיניתי את Threshold. אפשר לשנות אותו ב-Channel Settings, באזור ה-Strip." | nothing changed | safe fallback works |
| 2c | תוריד את האטאק … ב-5 | the same fallback for Attack | nothing changed | safe fallback, but no change |
| — | (I made page 2 real, see below, then repeated 2c) | **"ATTACK של VintageCompressor ב-Audio 01: 1.0 → 0.2."** | MCU page 2 values `  0.0    0.0    0.2    500` (INPUT, OUTPUT, ATTACK, RELEASE) | **PASS** |
| — | (repeated 2b) | **"ב-קומפרסור של Audio 01 אין Threshold. יש: INPUT, OUTPUT, ATTACK, RELEASE."** | nothing changed | **PASS** (as you expected) |
| 2d | בטל | "הבקשה האחרונה ("תוריד את הת'רשהולד…") לא שינתה משהו ש-Copilot יכול לבטל, אז לא ביטלתי כלום. לבטל את הפעולה שלפניה: ATTACK ב-Audio 01?" → I clicked **לבטל אותה** → "ביטלתי: ATTACK ב-Audio 01." | MCU page 2 `  0.0    0.0    1.0    500`: attack back to **1.0** | **PASS** |

**Page 2 after Copilot's type change: what I saw.**
- Steps, after 2a: strip 1, 0x2D, V-Pot 1 → Comp, 0x31.

```
 2649 L off 45 |Page:01/01|
 5883 U off  2 |Comp|
 5883 U off 16 |VintageCompressor|
 (no "On" in the V-Pot 2 cell, no lower-row "2" at col 54; 0x31 writes nothing)
```

- The same happened with Channel Settings closed.
- V-Pot 2 +1 also wrote nothing: the Mackie side has the module name but no module state.
- Channel Settings showed the Comp slot collapsed as `VintageCo…or`, with an empty dark panel (t5).
- After a working load, the slot shows `Vintage` with Input/Output/Attack/Release knobs.

**What fixed it:** my own V-Pot 3 −1, a wait, then +1, each with 1.5 s waits:

```
 9059  U off 16 | Tube Compressor |
10675  L off 54 |2|                   <- 1.6 s after the turn
10715  U off 10 |On|
12246  U off 16 |VintageCompressor|
15421  L off  0 |VintageCompresso|   (page 2)
15421  U off  1 |INPUT  OUTPUT ATTACKRELEASE     |
```

- After that the state stays good: leaving the mode and re-entering, V-Pot 1 → Comp, writes `2` at col 54 at once, and page 2 shows `VintageCompresso`.

**So:**
- Cubase needs about **1.5 s after a V-Pot 3 load** before the module is really active on the Mackie side (`On` and the page count appear).
- Copilot's −1/+1 refresh in 6a53834 apparently turns too fast, or the change itself (Standard → Vintage, two steps) doesn't wait between steps. Cubase is left with a name-only module and no page 2.
- **Suggestion:** after every V-Pot 3 step, wait until the lower row writes `2` at col 54 and `On` appears in cell 2 (about 1.6 s here). Only then turn again or read. If it doesn't appear within about 3 s, turn −1, wait, then +1, and wait again.

The fallback text in 2b/2c is good. It just triggered because the refresh didn't take.

## 3. D8a: "בטל" after an "already" answer

| Request | Copilot | MixConsole Audio 01 | Verdict |
|---|---|---|---|
| תוסיף StereoDelay באודיו 1 | "פתחתי StereoDelay ב-Insert 1 של Audio 01." | StereoDelay | — |
| תדליק את הדיליי באודיו 1 | "StereoDelay ב-Audio 01 כבר דלוק." | unchanged | **PASS** |
| בטל | **""תדליק את הדיליי באודיו 1": זה כבר היה כך, אז לא שיניתי כלום ולא ביטלתי כלום. לבטל את הפעולה שלפניה: StereoDelay ב-Audio 01?"** with לבטל אותה / לא | unchanged | **PASS** |
| real click on **לא** | "לא ביטלתי כלום." Both buttons grey. | StereoDelay still in slot 1, active | **PASS** |

## Summary
- **Pass:**
  - QC attack read;
  - QC refused on Audio 01;
  - Strip load and read without a channel question, in both "ב-Audio 01" and "של אודיו 1";
  - Strip type change in Cubase;
  - the safe fallback when page 2 is missing;
  - the parameter change and the "אין Threshold" list once page 2 is real;
  - undo through the question;
  - D8a with "לא".
- **Still failing:**
  - after Copilot's own type change, Cubase's Mackie side has no page 2, so the first attack request couldn't be done over MCU;
  - the cause looks like timing: about 1.5 s per V-Pot 3 step.

## End state
- Cubase quit with Don't Save and restarted empty with Copilot on Stereo Out.

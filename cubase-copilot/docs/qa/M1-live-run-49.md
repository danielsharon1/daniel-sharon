# M1 live run 49 (build ee2f04d = 70ef949) + probe P50

Date: 2026-12-04, 22:31–22:58 local time. Daniel idle (316 s of no input before start), Codex idle.

## Setup
- Installed build: Copilot.vst3 6,093,824 bytes, 12/04 20:09:42, the CI build ee2f04d.
- It contains 0eada75 and 70ef949. It does **not** contain 0dfd254, which had no CI build yet, so the run-48 items are left for run 50.
- Cubase was restarted with Don't Save, Create Empty, Copilot on Stereo Out.
- Tracks, all made through Copilot: HALion Sonic SE 01, Retrologue 01, Audio 01.
- Nothing was saved.

## Run 47 repeats

| Run-47 item | Request | Copilot | Cubase | Verdict |
|---|---|---|---|---|
| A2/A5 | פריסט Tiger Blood (twice; HALion and Retrologue windows open) | 1st: "טענתי ב-Retrologue את הפריסט Tiger Blood." 2nd: **"Tiger Blood כבר טעון ב-Retrologue: הפריסט נמצא, והשם בחלון של Retrologue לא השתנה."** | Tiger Blood | **PASS** |
| A4 | תטען ברטרולוג את Init Retrologue 2 | "טענתי ב-Retrologue את הפריסט Init Retrologue 2." | `02 - Retrologue` shows **Init Retrologue 2**; still 2 tracks | **PASS** |
| D1 | תוסיף קומפרסור באודיו 1 | "פתחתי Compressor ב-Insert 1 של Audio 01." | slot 1 Compressor | **PASS** |
| D2 | תוסיף StereoDelay באודיו 1 | "פתחתי StereoDelay ב-Insert 2 של Audio 01." | slot 2 StereoDelay | **PASS** |
| D7 | תעקוף את כל האפקטים באודיו 1 | "כל האפקטים ב-Audio 01 כבויים: Compressor, StereoDelay." | both slots and the INSERTS circle grey (deactivated) | **PASS** |
| (D7 undo) | בטל | "ביטלתי: 2 אפקטים כבויים ב-Audio 01." | both active | **PASS** |
| D9 | תדליק את הדיליי באודיו 1 (already on) | "StereoDelay ב-Audio 01 כבר דלוק." | unchanged | **PASS** |
| **D8a** | בטל, right after D9's "כבר דלוק" | **"ביטלתי: StereoDelay ב-Audio 01."** | **StereoDelay removed, no question asked** | **FAIL?** See below |
| D8b | (StereoDelay re-added) תעקוף את כל האפקטים באודיו 7, then בטל | 1st: "באיזה ערוץ? למשל: "תכבה את כל האפקטים בבס"." 2nd: **"הבקשה האחרונה ("תעקוף את כל האפקטים באודיו 7") לא שינתה משהו ש-Copilot יכול לבטל, אז לא ביטלתי כלום. לבטל את הפעולה שלפניה: StereoDelay ב-Audio 01?"** with **לבטל אותה** / **לא** | — | **PASS** |
| D8b "לא" | real click on **לא** | "לא ביטלתי כלום." Both buttons grey. | Compressor and StereoDelay both still there and active | **PASS** |
| E3 | תדליק את הדיליי ב-Audio 01 | "StereoDelay ב-Audio 01 כבר דלוק." | unchanged | **PASS** |
| E6 | שכל הקלטה תחליף את הקודמת, then בטל | 1st: "בוצע: Transport ← Audio Record Mode ← Replace." 2nd: "Transport ← Audio Record Mode ← Replace הוא מצב בתפריט של Cubase. לאיזה מצב להחזיר?" with **Keep History / Cycle History + Replace / להשאיר** | — | **PASS** |
| E6 pick | real click on **Keep History** | "החזרתי: Transport ← Audio Record Mode ← Keep History." | Transport menu: `Audio Record Mode:<Keep History>` | **PASS** |

**D8a (please decide):**
- After an "already" answer ("כבר דלוק"), "בטל" silently undid the change before it: it removed the StereoDelay that had been added two requests earlier.
- 70ef949 says "an 'already' answer keeps 'בטל' on the change before it", so this may be on purpose.
- From the user's side, though, it is the same as run 47 bug 4: they asked "turn on the delay", got "it's already on", said "cancel", and lost the delay. I'd expect the same question as D8b here.

"באודיו 7" (no such channel) was answered with "באיזה ערוץ?" and was not treated as "אפקטים".

## P50: reaching the Strip parameter page of an already-loaded module (MCU only)

**Setup:**
- Standard Compressor was loaded into Audio 01's strip (strip 3) over MCU: Channel Strip 0x2D, V-Pot 1 +1 (Comp), V-Pot 3 +1.
- Right after loading, CHANNEL ▶ gave page 2:
  - lower row `Standard Compres` … `Page:01/02` → `2`;
  - upper row `THRES  RATIO  ATTACKRELEASEMAKE UP`.

**Variants:** each started from leaving the mode (PAN), then 0x1A (select Audio 01), 0x2D (always starts at Gate), V-Pot 1 +1 (Comp). Then the action, then 0x31 and 0x30.

| Variant | What happened after | Page 2 reached? |
|---|---|---|
| (h) baseline: V-Pot 1 → Comp, 0.5 s, 0x31 | choosing Comp itself writes lower row col 54 = `2` (`Page:01/02`); 0x31 shows `Standard Compres` / `THRES RATIO ATTACK RELEASE MAKE UP` | **yes** |
| (a) 0x2D again | back to `Gate … Not Loaded`, page `1` | no (resets to Gate) |
| (b) SHIFT+0x2D | same as (a) | no (resets to Gate) |
| (c) V-Pot 3 push 0x22 | no LCD change; then 0x31 → page 2 | yes (same as baseline) |
| (d) V-Pot 1 push 0x20 | no LCD change; then 0x31 → page 2 | yes |
| (e) BANK ▶ 0x2F then ◀ 0x2E | no LCD change; then page 2 | yes |
| (f) select HALion (0x18), back to Audio 01 (0x1A) | header follows (`HALion Sonic SE 01- Instr`, `Not Loaded`, page 1; then `Audio 01`, `On   Standard Compressor`, page `2`); then page 2 | yes |
| (g) FLIP 0x32 twice | no LCD change; then page 2 | yes |
| (i) V-Pot 2 −1 (`Off`) | page 2 still offered with the strip Off | yes |
| (j) with Channel Settings open | page 2 | yes |

**So in a normal state the baseline works.** Selecting Comp is enough; you only need to wait for the lower-row `2` at col 54.

**I could not reproduce run 48's "no page 2".** What I found instead: **after Copilot changes the module, page 2 is stale.**
1. Copilot (ee2f04d), "תשנה את הקומפרסור בסטריפ של אודיו 1 לווינטג'" + the Audio 01 button: "ב-Channel Strip של Audio 01: Standard Compressor → VintageCompressor."
   - (On this build "של אודיו 1" still asks for the channel in Strip requests; 0dfd254 fixes it.)
2. MCU page 1: ` Comp    On    VintageCompressor  `. The Channel Settings module menu also marks **VintageCompressor** as current (menu state 0x1100; Standard 0x100).
3. MCU page 2 still shows **`Standard Compres`** and **`THRES  RATIO  ATTACKRELEASEMAKE UP`**, Standard's parameters.
   - Selecting another track and coming back (f) didn't refresh it.
   - The expanded Channel Strip panel in Channel Settings also still drew Standard's controls (Threshold, Ratio, Attack, Release, Makeup, AM/AR/SC).
4. Only **V-Pot 3 −1 then +1** (Tube → Vintage, a reload) refreshed it: lower row `VintageCompresso`, upper row `INPUT  OUTPUT ATTACKRELEASE`.

My guess for run 48: the same staleness. There the module had also been changed by Copilot (Standard → Vintage), and page 2 wasn't offered at all.

**For Copilot:**
- Before reading parameters, compare the page-2 lower-row name (16 characters) with the page-1 module name. If they differ, page 2 is stale; say so, or open Channel Settings, as 0dfd254 now does.
- The only refresh I found is a reload (V-Pot 3 away and back), which resets the module's parameters. That's fine right after a Copilot type change, because the new module has default values anyway.

## End state
- The test project was closed with Don't Save, and Cubase restarted empty with Copilot on Stereo Out.
- The Audio Record Mode was already back to Keep History before that.

# M1 live run 51 (build 063efbe, contains ba4305b)

Date: 2026-12-05, local evening (the Cubase clock read 22:47–23:09). Daniel idle, Codex idle.

## Setup
- Installed build: Copilot.vst3 6,096,896 bytes, 12/04 22:27, the CI build 063efbe.
- Cubase restarted with Don't Save, Create Empty, Copilot on Stereo Out.
- Audio 01 was made through Copilot.
- Nothing was saved.

## Results

| # | Request | Copilot | Check (MCU LCD) | Verdict |
|---|---|---|---|---|
| 1 | תשים קומפרסור בסטריפ ב-Audio 01 | loaded Standard Compressor | page 1 `Comp On Standard Compressor` | **PASS** |
| 2 | תשנה את הקומפרסור בסטריפ של אודיו 1 לווינטג' | "Standard Compressor → VintageCompressor" | page 1 `Comp On VintageCompressor`, `2` at col 54. **Page 2 stale:** `Standard Compres` / `THRES  RATIO  ATTACKRELEASEMAKE UP`, values `-20.0  2.00:1 1.0 ms 500 ms 0.0 dB`. Channel Settings also still drew Standard's controls. | type **PASS**, page 2 **FAIL** |
| 3 | תוריד את האטאק … ב-5 | "פתחתי את Channel Settings של Audio 01. Cubase לא מראה ב-Mackie את הפרמטרים של VintageCompressor (הדף שלו עוד מציג את המודול הקודם), אז לא שיניתי את Attack…" | nothing changed | safe fallback, correct |
| 3' | (after my manual refresh, see below) same request | "ATTACK של VintageCompressor ב-Audio 01: 1.0 → 0.2." | page 2 `  0.0    0.0    0.2    500` | **PASS** |
| 4 | בטל | "ביטלתי: ATTACK ב-Audio 01." | page 2 `  0.0    0.0    1.0    500` | **PASS** |
| 5a | תשנה את הקומפרסור בסטריפ של אודיו 1 לטיוב | "VintageCompressor → Tube Compressor" | page 1 `Comp On Tube Compressor`. **Page 2 stale again:** `VintageCompresso` / `INPUT  OUTPUT ATTACKRELEASE` | type **PASS**, page 2 **FAIL** |
| 5b | תוריד את הת'רשהולד … ב-3 | the same fallback ("הדף שלו עוד מציג את המודול הקודם") for Threshold | nothing changed | safe fallback |
| 5b' | (after my manual refresh) same request | **"ב-קומפרסור של Audio 01 אין Threshold. יש: INPUT, OUTPUT, ATTACK, RELEASE, DRIVE, MIX."** | Tube page 2: `Tube Compressor` / `INPUT  OUTPUT ATTACKRELEASE DRIVE   MIX`, values `0.0 dB 0.0 dB 1.0 ms 500 ms 1.0 dB 50 %` | **PASS** |
| 6a | תוריד את הקומפרסור מהסטריפ של אודיו 1 | "הורדתי את Tube Compressor מה-Channel Strip של Audio 01." | page 1 `Comp On Not Loaded` (page 2 is still offered and shows Tube: stale, harmless) | **PASS** |
| 6b | בטל | "ביטלתי: Channel Strip של Audio 01." | page 1 `Comp On Tube Compressor`, page 2 Tube | **PASS** |

## The stale page 2 is still there after ba4305b

Copilot's diagnostics log for step 2/3:

```
22:50:05.174 mcu strip Comp Audi01: {"ok":true,"before":"Standard Compressor","after":"VintageCompressor"}
22:52:08.450 mcu strip page 2 shows "Standard CompresAudio 01   Page:02/02", not VintageCompressor
22:52:08.678 mcu strip Comp Attack Audi01: {"ok":false,"error":"NO_PAGE","module":"VintageCompressor","stale":true}
```

- So the stale check works, and the fallback text is right.
- But the refresh at type-change time doesn't take. My guess: the wait in ba4305b ends on `Page:0x/02` (or the `2` at col 54), which **is already there while page 2 is stale**. It isn't a readiness signal for the new module.

**What fixes it** (the same as run 50, done by me twice in this run, for Vintage and for Tube):
- Strip mode, V-Pot 1 → Comp, V-Pot 3 −1, wait 2 s, V-Pot 3 +1, wait 2 s.
- After that, page 2 shows the new module's name and parameters (saved as p52-a.txt and p56-tube.txt in the run folder).

**Suggestion:**
- After a type change, confirm the module by reading page 2. Its 16-character lower-row name must match the new module.
- If it doesn't, do the −1/+1 reload with about 2 s after each step, then check again.
- Do this as part of the change, so the first parameter request already works. Alternatively, do the same check-and-reload at the start of a parameter request when `stale` is true, before falling back. The reload resets parameters, which is fine right after a type change (the defaults are the same).

The stale-page detection could also go on the remove path: after removal, page 2 still offers the removed module. Nothing used it in this run.

## End state
- Cubase quit with Don't Save and restarted empty (Untitled1) with Copilot on Stereo Out at (1435,170).

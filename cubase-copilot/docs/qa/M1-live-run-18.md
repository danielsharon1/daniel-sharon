# M1 live run 18: build 9df9189 (fixes 61ae2f4), Stereo Out window, undo stack, focus

Date: 2026-11-30, about 18:05–18:25 local time (log and watcher clock 16:11–16:25 UTC). Codex processes are present but idle (running since 26/11, ≈0 CPU over 10 s), as in earlier runs. Quit with Don't Save (the leftover Limiter was discarded), installed 9df9189 (Copilot.vst3 16:04:48 UTC) plus Copilot.html, restarted (eLicenser OK, PACE popup closed), Create Empty, Copilot on Stereo Out. No PrintWindow on Copilot (CopyFromScreen), EDIT never with SHIFT, nothing saved, licensing prompts left alone.
**New harness (`ustep.ps1`): no forced foreground at all.** Each send is one real click into Copilot's input, and it types only if Copilot is foreground 1.5 s later. A 100 ms watcher (UTC) logs every Channel Settings / Add Track / selector window and foreground change until 14 s of quiet. MCU checks (V-Pot 1 only) ran after the answer, except possibly once (noted below).

## 1. Focus (user-like single click)

| When | Foreground before click | After click | Typed? |
|---|---|---|---|
| 1st send ("תפתח ערוץ אודיו"), after loading Copilot | MixConsole | Copilot at +1 ms | yes |
| (a) right after "תפתח ערוץ אודיו" → "אילו ערוצים יש?" | Copilot | no change | **yes**, answer "1. Audi01" |
| (b) after WM_CLOSE on the Compressor editor → "אילו ערוצים יש?" | MixConsole | Copilot at +1 ms | **yes** |
| after WM_CLOSE on the Limiter editor (4c) → "בטל" | MixConsole | Copilot at +1 ms | yes |
| after WM_CLOSE on the HALion editor → "אילו ערוצים יש?" | MixConsole | Copilot at +1 ms | yes, "1. Audi01, 2. HALi01" |
| every other step (12 sends, some with a plug-in editor in front) | Copilot or the editor | Copilot | yes, all on try 1 |

**Focus: all 16 sends typed on the first click; the focus theft from runs 15–17 did not occur.** No "focus Cubase took the focus…" lines appear in the log pages I read, which fits: the click never lost focus, so the new self-raise wasn't needed.

## 2. Results

| # | Request | Chat answer | Cubase (MCU) | EDIT that held (watcher + log) | Verdict |
|---|---|---|---|---|---|
| 1 | תפתח ערוץ אודיו | "נוצר ערוץ Audi01 (1 ערוצים)." | — | — | OK |
| 3 | **תשים קומפרסור על ערוץ 1** (first insert after start) | "פתחתי Compressor ב-Insert 1 של Audi01." | IFX 1 On Compressor | EDIT 1 **closed by itself** (open 16:13:10.902, gone 11.013); EDIT 2 held | **OK on the first request (fixed)** |
| 4a | תשים לימיטר על הסטריאו אאוט (1st) | guided card "את Brickwall Limiter על Stereo Out בוחרים ביד…" | MFX 2 No Effect | none: round 1 EDIT 1–3 all self-closed (≈0.1–0.2 s each), round 2 EDIT 1–3 too (*) | **FAIL** |
| 4a | (retry) | "פתחתי Brickwall Limiter ב-Insert 2 של Stereo Out." | MFX 2 On Brickwall Limiter, LCD back on "Audi01" | EDIT 1 self-closed, EDIT 2 held | OK |
| 4a | בטל | "ביטלתי: Brickwall Limiter ב-Stereo Out." | MFX 2 No Effect, MFX 1 Copilot, LCD "Audi01" | EDIT 1 self-closed, EDIT 2 held | OK |
| 4b | תשים לימיטר על הסטריאו אאוט (1st) | guided card (as above) | MFX 2 No Effect, LCD "Audi01" | none: 6 EDITs in 2 rounds, all self-closed | **FAIL** (clean: nothing else ran) |
| 4b | (retry) | "פתחתי Brickwall Limiter ב-Insert 2 של Stereo Out." | MFX 2 On Brickwall Limiter, LCD "Audi01" | EDIT 1 self-closed, EDIT 2 held | OK |
| 4b | בטל | "ביטלתי: Brickwall Limiter ב-Stereo Out." | MFX 2 No Effect, LCD "Audi01" | round 1: EDIT 1–3 self-closed ("trying again"), round 2: EDIT 1 self-closed, EDIT 2 held | OK (via the retry) |
| 4c | תשים לימיטר על הסטריאו אאוט | "פתחתי Brickwall Limiter ב-Insert 2 של Stereo Out." | MFX 2 On Brickwall Limiter, LCD "Audi01" | **EDIT 1 held** | OK |
| 4c | WM_CLOSE on its editor, then בטל | "ביטלתי: Brickwall Limiter ב-Stereo Out." | MFX 2 No Effect, LCD "Audi01" | EDIT 1 self-closed, EDIT 2 held | OK |
| 5 | תשים רוורב על ערוץ 1 / בטל | "פתחתי RoomWorks ב-Insert 2 של Audi01." / "ביטלתי: RoomWorks ב-Audi01." | IFX 2 RoomWorks → **No Effect, IFX 1 Compressor stays** | EDIT 1 held (both) | **OK (undo stack fixed)**: the two failed Limiter attempts were not put on the stack |
| 6 | תפתח סינת | "נוצר ערוץ HALi01 (2 ערוצים)." / "פתחתי HALion Sonic SE בערוץ HALi01." | HALion Sonic SE 01 | — | OK |

(*) Round 2 of the first 4a attempt (16:14:40–46) may have overlapped my MCU checker; round 1 (16:14:27–35) and the whole 4b failure did not.

**"mcu all channels: Audi01|-|…" is logged after every Stereo Out action, and the LCD was back on all channels every time (pass).** The new "closed again by itself (EDIT n)" / "did not open (EDIT n)" lines and the round retry ("…trying again") work as described.

## 3. The remaining problem: Channel Settings closes itself

Stereo Out, all EDITs seen by the watcher in this run: **23 opens, 17 closed by themselves within 0.1–0.23 s**, 6 held (one per successful action). Each self-close is the same pattern: foreground goes to "Uninitialized 11" just before, the window appears (hidden → visible), and it is gone 0.1–0.2 s later, before Copilot clicks anything. Copilot logs "closed again by itself" about 0.8 s later, or "did not open" when it misses the short window.
Example, 4b first attempt (failed):
```
watcher 16:17:50.671 fg 'Uninitialized 11'
        16:17:50.778 'Channel Settings : Stereo Out' open    → 50.994 gone
        16:17:51.779 open → 51.889 gone
        16:17:55.085 open → 55.309 gone
        16:18:01.808 open → 02.026 gone
        16:18:02.948 open → 03.180 gone
        16:18:04.074 open → 04.294 gone
log     16:17:50.591 mcu Stereo Out selected, EDIT sent · strips: Stereo|Stereo|… · 1: Stereo In · 2: Stereo Out
        16:17:51.593 … closed again by itself (EDIT 1)
        16:17:54.777 … did not open (EDIT 2)
        16:17:55.931 … closed again by itself (EDIT 3)
        16:17:56.340 mcu all channels: Audi01|-|…
        16:18:01.629 mcu Stereo Out selected, EDIT sent …
        16:18:02.660 / 03.783 / 04.896 … closed again by itself (EDIT 1/2/3)
        16:18:05.325 mcu all channels: Audi01|-|…
        16:18:05.325 native insert Brickwall Limiter on Stereo Out: {"ok":false,"error":"NO_WINDOW"}
```
It also happened once on Audio 01 (step 3, EDIT 1), but not in step 5 (Audio 01, EDIT 1 held twice). Now that the bank return comes after the window work, the bank return is no longer the cause: it closes even with the strips still on the busses. The "Uninitialized 11" foreground right before each Stereo Out open stands out (for Audio 01 the foreground before was the MixConsole). Ideas: try a longer pause between SELECT and EDIT; send EDIT only after the foreground settles; or, once the window has been seen, don't wait for it to be stable but click the slot at once. In the held cases Copilot's click came about 0.9 s after the window appeared, while the self-close comes after ≤ 0.23 s. A longer round (more EDIT tries, ≈1 s apart) would have rescued both failures here: in every success, a held EDIT came within 2 tries.

## End state
Plug-in editors closed. Cubase is on the unsaved Untitled1: Audio 01 (Compressor in slot 1), HALion Sonic SE 01, Stereo Out with Copilot only (MFX 2 No Effect). The Copilot window is open on the chat tab.

# M1 live run 19: build a11ded8 (940cfdd), Stereo Out reliability

Date: 2026-11-30, about 18:35–18:55 local time (log and watcher clock 16:41–16:53 UTC). Codex processes are present but idle (0.00 s CPU over 8 s, running since 26/11). Quit with Don't Save, installed a11ded8 (Copilot.vst3 16:35:20 UTC) plus Copilot.html, restarted (eLicenser OK, PACE popup closed), Create Empty, Copilot on Stereo Out, "תפתח ערוץ אודיו" → Audi01. Same rules: no PrintWindow on Copilot, EDIT never with SHIFT, nothing saved, licensing prompts left alone. The harness is user-like (one real click per send, no forced foreground) with a 100 ms window watcher (UTC). The MCU check (MASTER / PLUG-INS, V-Pot 1) ran only after each action had been quiet for 14 s.

## Result: 12/12 Stereo Out actions and 2/2 channel actions succeeded on the first request

| # | Request | Chat answer | MFX after (MCU) | EDITs (log + watcher) | Time: sent → windows gone |
|---|---|---|---|---|---|
| L1 | תשים לימיטר על הסטריאו אאוט | "פתחתי Brickwall Limiter ב-Insert 2 של Stereo Out." | 1 Copilot / **2 On Brickwall Limiter** / 3 No Effect | **2** (EDIT 1 self-closed 42.340 → 42.452; "held after EDIT 2") | 13.1 s |
| U1 | בטל | "ביטלתי: Brickwall Limiter ב-Stereo Out." | 1 Copilot / **2 No Effect** | 1 | 7.5 s |
| L2 | limiter | as L1 | 2 On Brickwall Limiter | 1 | 9.8 s |
| U2 | בטל | as U1 | 2 No Effect | 1 | 7.5 s |
| L3 | limiter | as L1 | 2 On Brickwall Limiter | 1 | 9.8 s |
| U3 | בטל | as U1 | 2 No Effect | **2** (EDIT 1 self-closed 36.074 → 36.294) | 10.8 s |
| L4 | limiter | as L1 | 2 On Brickwall Limiter | 1 | 9.7 s |
| U4 | בטל | as U1 | 2 No Effect | 1 | 7.5 s |
| L5 | limiter | as L1 | 2 On Brickwall Limiter | 1 | 9.7 s |
| U5 | בטל | as U1 | 2 No Effect | **2** (EDIT 1 self-closed 44.526 → 44.636) | 10.8 s |
| L6 | limiter | as L1 | 2 On Brickwall Limiter | **2** (EDIT 1 self-closed 35.258 → 35.368) | 13.1 s |
| U6 | בטל | as U1 | 2 No Effect | 1 | 7.5 s |
| C1 | תשים קומפרסור על ערוץ 1 | "פתחתי Compressor ב-Insert 1 של Audi01." | IFX 1 On Compressor | 1 | 4.7 s |
| C2 | בטל | "ביטלתי: Compressor ב-Audi01." | IFX 1 No Effect | 1 | 2.1 s |

MFX 1 stayed Copilot throughout. After every Stereo Out action the LCD names were back on all channels ("Audi01"), and the log shows "mcu all channels: Audi01|-|…". All 14 sends typed on the first click (no focus loss). The chat answers were also checked in the log (`{"ok":true,…}` / `remove slot 2 … "No Effect"`) for every action.

**Self-closes: 4 of 12 Stereo Out actions (33 %) had EDIT 1 close by itself; EDIT 2 held every time.** No action needed more than 2 EDITs. Time cost of a self-close is about 3.3 s (EDIT 1 → "did not open or closed unseen" ≈ 2.8 s, then the 0.6 s pause and EDIT 2).

## What was in front before each self-close
Watcher (all four identical):
```
L1  16:42:42.227 fg 'Uninitialized 11' → 42.340 Channel Settings open (fg) → 42.452 gone, fg 'Uninitialized 11' → 45.729 EDIT 2 opens and holds
U3  16:46:35.964 fg 'Uninitialized 11' → 36.074 open → 36.294 gone → 39.481 EDIT 2 holds
U5  16:49:44.400 fg 'Uninitialized 11' → 44.526 open → 44.636 gone → 47.828 EDIT 2 holds
L6  16:50:35.150 fg 'Uninitialized 11' → 35.258 open → 35.368 gone → 38.651 EDIT 2 holds
```
Copilot's new log line, e.g.:
```
16:42:42.156 mcu Stereo Out selected, EDIT sent · strips: Stereo|Stereo|-|-|-|-|-|- · 1: Stereo In · 2: Stereo Out
16:42:44.966 native Channel Settings for Stereo Out did not open or closed unseen (EDIT 1; in front before: "Channel Settings : Stereo Out [stereo]") · windows: ["Stereo Out: Ins. 1 - Copilot","Uninitialized 11","MixConsole - Untitled1","Cubase Pro Project - Untitled1"]
16:42:46.499 native Channel Settings : Stereo Out [stereo] held after EDIT 2
16:42:46.653 native Channel Settings : Stereo Out [stereo] click 1 (127,138) sent · selector open
16:42:48.169 mcu all channels: Audi01|-|-|-|-|-|-|-
16:42:50.274 native insert Brickwall Limiter on Stereo Out: {"ok":true,"slot":2,"name":"Brickwall Limiter"}
```
The same line appears at 16:46:38.717 (U3; windows also list the Limiter editor) and 16:49:47.070 (U5). Copilot's 100 ms poll sees the window itself as "in front before" (it was foreground for its ~0.1 s life). The watcher shows that **"Uninitialized 11" became foreground ~0.1 s before every self-closing window, and right after it.** In the held cases (EDIT 1 or 2) the foreground also passed through "Uninitialized 11" first, so that alone doesn't decide it. The window always lives 0.11–0.22 s when it self-closes. Copilot reports it as "did not open or closed unseen", not as "closed again by itself": the window is gone before the first 100 ms poll catches it.

## End state
Plug-in editors closed (windows: Copilot, MixConsole, Project). Cubase is on the unsaved Untitled1: Audio 01 (no inserts), Stereo Out with Copilot only. The Copilot window is open on the chat tab.

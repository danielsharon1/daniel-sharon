# M1 live run 17: plugin 0.6.0 (da7cd08), focus check and regression

Date: 2026-11-30, about 17:25–17:55 local time (log clock 15:28–15:52 UTC). No other agent active. Quit with Don't Save, installed da7cd08 (moduleinfo 0.6.0) plus Copilot.html, restarted (eLicenser OK, PACE popup closed), Create Empty, Copilot on Stereo Out. No PrintWindow on Copilot (CopyFromScreen captures), EDIT never sent with SHIFT, nothing saved, no licensing prompts touched. MCU checks (V-Pot 1 only) ran only after Copilot's answer had appeared.

## 1. Focus check (one user-style click, no programmatic focus first)

| When | Foreground before click | +0.2 s | +1.5 s | Typed? |
|---|---|---|---|---|
| (a) after "תפתח ערוץ אודיו" (Audi01 created) | Copilot | **MixConsole - Untitled1** | MixConsole | **NO** |
| after the failed first insert (guided card) | Copilot | **MixConsole** | MixConsole | **NO** |
| (b) after WM_CLOSE on the Compressor editor, 2 tries | MixConsole | MixConsole | MixConsole | **NO** ×2 |
| after r1 (RoomWorks loaded, editor open) | — | — | — | the harness (focus + click + verify, 18 tries × 10 s) got **"NOT ready" for 201 s** twice; nothing typed |
| after a forced raise (AttachThreadInput) + one click | Copilot | Copilot (traced at 5 ms for 2.5 s: never left) | Copilot | yes; from then on every step was "ready after 1–2 s" |
| end: after WM_CLOSE on the HALion and Limiter editors | MixConsole | **Copilot** | Copilot | **yes** ("אילו ערוצים יש?" → "1. Audi01, 2. HALi01") |

So the 0.6.0 focus fix **does not hold**: the first click after a command, or after an editor close, still often flips the foreground from Copilot to the MixConsole (with Copilot in front before the click, the click itself hands focus to the MixConsole). Once it starts it can persist over 3 minutes of retries. A forced foreground of the Copilot window cleared it. The last check (after closing two editors) worked, so it is intermittent.

## 2. Requests

| # | Request | Chat answer (verbatim) | Cubase (MCU) | Verdict |
|---|---|---|---|---|
| 1 | תפתח ערוץ אודיו | Audi01 created | — | OK |
| 2 | **תשים קומפרסור על ערוץ 1** (first insert after start) | guided card: "סימנתי את Audi01 וה-MixConsole פתוח… לחיצה על סלוט Insert ריק…" | nothing loaded | **FAIL** (log below) |
| 2b | (same, retry) | "פתחתי Compressor ב-Insert 1 של Audi01." | IFX 1 On Compressor | OK |
| r1 | תשים רוורב על ערוץ 1 | "פתחתי RoomWorks ב-Insert 2 של Audi01." | IFX 2 On RoomWorks | OK |
| r2 | בטל | "ביטלתי: RoomWorks ב-Audi01." | IFX 1 Compressor / IFX 2 No Effect | OK |
| r3 | **תשים לימיטר על הסטריאו אאוט** (2 tries) | guided card "את Brickwall Limiter על Stereo Out בוחרים ביד…" ×2 | MFX 2 No Effect | **FAIL ×2** (NO_WINDOW, both EDITs) |
| r3c | (third try, with a window watcher) | "פתחתי Brickwall Limiter ב-Insert 2 של Stereo Out." | MFX 1 Copilot / MFX 2 On Brickwall Limiter | OK on the 2nd EDIT |
| r4 | **בטל** | **"ניסיתי לבטל "Brickwall Limiter ב-Stereo Out" ולא הצלחתי לאמת. כדאי לבדוק ב-Cubase."** | MFX 2 still Brickwall Limiter | **FAIL** (NO_WINDOW ×2) |
| r4b | **בטל** (again) | **"ביטלתי: Compressor ב-Audi01."** | **IFX 1 No Effect** (the Compressor was removed), MFX 2 still Limiter | **FAIL: wrong item undone** |
| r5 | תפתח סינת | "נוצר ערוץ HALi01 (2 ערוצים)." / "פתחתי HALion Sonic SE בערוץ HALi01." | HALion Sonic SE 01 created | OK |

## 3. Log lines and findings

**First insert after start** (step 2), both rounds "notFound" on click 1, although my harness saw Channel Settings open:
```
15:30:21.192 native Channel Settings : Audio 01 [stereo] click 1 (127,105) notFound · selector not open
15:30:21.192 native insert Compressor: no selector in round 1
15:30:24.981 native Channel Settings : Audio 01 [stereo] click 1 (127,105) notFound · selector not open
15:30:24.981 native insert Compressor: no selector in round 2
15:30:25.785 native insert Compressor on Audi01: {"ok":false,"error":"NO_SELECTOR"}
15:31:29.711 native Channel Settings : Audio 01 [stereo] click 1 (127,105) sent · selector open   (retry, OK)
```
In run 16, round 2 rescued it; here both rounds got "notFound" already on click 1. This looks like the same short-lived Channel Settings window as below.

**Stereo Out: Channel Settings opens and closes again within ~0.3 s.** A 100 ms watcher (UTC, same clock as the log) during r3c:
```
watcher                                              Copilot log
15:47:55.286 request typed
15:48:01.764 'Channel Settings : Stereo Out' hidden
15:48:01.876                                 visible
15:48:01.983                                 hidden
15:48:02.088 gone
                                                     15:48:02.222 mcu Stereo Out selected, EDIT sent · strips: Stereo|Stereo|… · back: Audi01|…
                                                     15:48:08.311 native Channel Settings for Stereo Out did not open · windows: [Copilot, Uninitialized 11, MixConsole, Project]
15:48:13.575 'Channel Settings : Stereo Out' hidden
15:48:13.692                                 visible
                                                     15:48:14.005 mcu Stereo Out selected, EDIT sent · … · back: Audi01|…
                                                     15:48:14.363 native Channel Settings : Stereo Out [stereo] click 1 (127,138) sent · selector open
                                                     15:48:17.636 native insert Brickwall Limiter → slot 2: {"slot":"MFX 2",…}
15:48:15.560 gone (closed by Copilot after the load)
```
So EDIT **does** open Channel Settings, but in the failing case it closes itself within about 0.3 s, **before** Copilot logs "EDIT sent … back: …", i.e. during the EDIT → return-to-all-channels sequence. By the 6 s check it is gone and Copilot reports "did not open". Candidates: the bank-return step (SHIFT + 0x3E) or a second EDIT-like event closing it, or the selected bus changing under it. Suggest: check for the Channel Settings window right after EDIT (before the bank return), or do the return only after the insert/remove is finished; and if the window was seen then lost, send EDIT again rather than waiting 6 s.
Other failing attempts in this run: 15:45:07 / 15:45:19 (r3), 15:46:24 (back: **Stereo|Stereo**, the bus view didn't return) / 15:46:36 (r3b), 15:49:14 / 15:49:27 (r4 remove). In every one my harness saw "Channel Settings : Stereo Out" appear at some point.

**Undo stack bug.** After the failed Stereo Out undo (r4, "couldn't verify"), the Limiter entry was still removed from the undo stack, so the next "בטל" undid the previous item (the Compressor on Audi01) and the Limiter stayed. A failed undo should leave the entry on the stack (or say "לא הצלחתי, לנסות שוב?").

## End state
Plug-in editors closed. Cubase is on the unsaved Untitled1: Audio 01 (no inserts), HALion Sonic SE 01, **Stereo Out with Copilot in slot 1 and Brickwall Limiter left in slot 2** (the undo failed). The Copilot window is open on the chat tab.

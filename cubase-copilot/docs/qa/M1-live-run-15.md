# M1 live run 15: effects on existing channels (plugin a759049, from 7bf3378)

Date: 2026-11-30, about 15:55–16:35 local time (log clock 14:00–14:17 UTC). No other agent active (no `codex-computer-use`; the helper at 0 CPU). The previous project only had probe test tracks. Quit with Don't Save, installed a759049 (13:54 UTC) plus Copilot.html, restarted (eLicenser OK, PACE popup closed), Create Empty, Copilot on Stereo Out. No PrintWindow on the Copilot window (chat captured with CopyFromScreen), EDIT never sent with SHIFT, nothing saved.
Setup in the chat: "תפתח ערוץ אודיו" → Audi01, "תפתח סינת" → HALion Sonic SE 01, "תפתח ריוורב" → FX 1-RoomWorks. "אילו ערוצים יש?" → **1. Audi01, 2. HALi01, 3. FX1-Ro**.
Verification: Mackie PLUG-INS / MASTER with V-Pot 1 only (a separate MCU client, run after Copilot finished), and the window list.

| # | Request | Chat answer (verbatim) | Cubase (MCU) | Windows left / foreground | Verdict |
|---|---|---|---|---|---|
| a | תשים קומפרסור על ערוץ 1 (1st try) | guided card: "סימנתי את Audi01 וה-MixConsole פתוח… לחיצה על סלוט Insert ריק / להקליד Compressor…" | nothing loaded | — | **FAIL (first insert after start)**, see log |
| a | (retry, after d) | "פתחתי Compressor ב-Insert 1 של Audi01." | IFX 1 On Compressor / IFX 2 No Effect | editor "Audio 01: Ins. 1 - Compressor" open, Channel Settings closed; fg MixConsole | REAL-OK |
| b | תשים רוורב על ערוץ 1 | "פתחתי RoomWorks ב-Insert 2 של Audi01." | IFX 1 Compressor / IFX 2 On RoomWorks | RoomWorks editor open; the **Compressor editor stayed open (not toggled)**; fg MixConsole | REAL-OK |
| c | בטל | "ביטלתי: RoomWorks ב-Audi01." | IFX 1 Compressor / **IFX 2 No Effect** | the RoomWorks editor closed too; fg Copilot | REAL-OK |
| d | תשים קומפרסור על ערוץ 2 | "פתחתי Compressor ב-Insert 1 של HALi01." | strip 2: IFX 1 On Compressor | editor open; fg MixConsole | REAL-OK |
| e | תפתח דיליי על ערוץ 3 | "פתחתי StereoDelay ב-Insert 2 של FX1-Ro." | strip 3: IFX 1 RoomWorks / **IFX 2 On StereoDelay** | StereoDelay editor open; fg MixConsole | REAL-OK |
| f | תשים Qwxyz על ערוץ 1 | "לא מצאתי את Qwxyz ברשימת הפלאגינים של Cubase, אז לא שיניתי כלום. אפשר לכתוב את השם כמו שהוא מופיע ב-Cubase." | unchanged (Compressor / No Effect) | selector and Channel Settings closed; fg Copilot | REAL-OK |
| g | תשים Compresor על ערוץ 1 → "להסיר את האפקט" | "ביקשת Compresor, אבל ב-Cubase אין אפקט בשם הזה, והחיפוש שלו טען את הקרוב ביותר: Compressor. להשאיר אותו?" → "ביטלתי: Compressor ב-Audi01." | after the question: IFX 2 On Compressor; after the click: **IFX 2 No Effect**, IFX 1 still Compressor | slot-2 editor closed | REAL-OK |
| h | תשים לימיטר על הסטריאו אאוט (1st try) | guided card | nothing loaded | — | **INVALID**: my MCU checker ran in parallel and opened its Edge window during Copilot's flow, which stole focus from the selector. The read-back also ran while I was pressing MASTER/V-Pot. Not counted. |
| h | (retry, nothing else running) | "פתחתי Brickwall Limiter ב-Insert 2 של Stereo Out." | MASTER: MFX 1 On **Copilot** / **MFX 2 On Brickwall Limiter** / MFX 3 No Effect. LCD afterwards: "Audi01 HALi01 FX1-Ro" (back on all channels). | Limiter editor open; Copilot window alive | REAL-OK. Note: "לימיטר" gave **Brickwall Limiter** (first search hit), not Cubase's "Limiter". |
| i | בטל | **"ניסיתי לבטל "Brickwall Limiter ב-Stereo Out" ולא הצלחתי לאמת. כדאי לבדוק ב-Cubase."** | **MFX 2 still On Brickwall Limiter**; MFX 1 Copilot untouched | the Limiter editor still open; fg "Uninitialized 11" | **FAIL** |

Times: each insert took about 3–4 s from Enter until the selector and Channel Settings were gone (Stereo Out about 4 s).

## Log lines for the failures
a (first try):
```
14:05:45.989 native Channel Settings : Audio 01 [stereo] click 1 (127,105) sent · selector not open
14:05:47.203 native Channel Settings : Audio 01 [stereo] click 2 (127,105) notFound · selector not open
14:05:48.416 native Channel Settings : Audio 01 [stereo] click 3 (127,105) notFound · selector not open
14:05:48.419 native insert Compressor on Audi01: {"ok":false,…}
```
My harness did see an untitled 375-wide selector window during this attempt. So the selector probably opened but wasn't foreground when checked, and Channel Settings was already closed by click 2 ("notFound"). It was the **first insert operation after Cubase started**; the same command worked later (as with the first Add Track before the BM_CLICK retry fix). Suggest: when "selector not open", look for the untitled own window even if it isn't foreground, and don't let Channel Settings close between the retries.

h (successful retry) and i:
```
14:15:57.816 native Channel Settings : Stereo Out [stereo] click 1 (127,138) sent · selector open
14:16:01.122 native insert Limiter → slot 2: {"slot":"MFX 2","fx":"Brickwall Limiter","empty":false}
14:16:01.122 native insert Limiter on Stereo Out: {"ok":true,"slot":2,"name":"Brickwall Limiter"}
(no native line at all for the undo in step i)
```
So **the undo of a Stereo Out insert never opened Channel Settings or clicked anything**. It reported "couldn't verify" without acting. The channel undo (c, g) works; only the Stereo Out restore path is missing the bus-view → SELECT → EDIT steps.

## Other notes
- The plug-in editor of every loaded effect stays open, and the foreground often ends on the MixConsole rather than the editor or Copilot (a, b, d, e).
- After the harness closes a plug-in editor with WM_CLOSE (like a user's X), clicks into Copilot's input lose focus to the MixConsole for about 20–40 s. Seen after closing the HALion and RoomWorks editors during setup; typing worked after waiting about 20 s.
- "לימיטר" → Brickwall Limiter: Cubase lists "Brickwall Limiter" before "Limiter". Prefer an exact name match in the result list if possible.

End state: the test editors were closed. Cubase is on the unsaved Untitled1: Audio 01 (Compressor in slot 1), HALion Sonic SE 01 (Compressor in slot 1), FX 1-RoomWorks (RoomWorks, StereoDelay), and **Stereo Out with Copilot in slot 1 and Brickwall Limiter left in slot 2** (step i failed to remove it). The Copilot window is open on the chat tab.

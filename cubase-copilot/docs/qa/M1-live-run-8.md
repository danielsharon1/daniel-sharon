# M1 live run 8: plugin aa867e8 (automatic synth loading). Partial, stopped.

Date: 2026-11-30, morning to about 12:30 local time. Daniel approved in this chat ("כן") closing his open Cubase project without saving. Quit with Don't Save, installed Copilot.vst3 aa867e8 (05:28 UTC), restarted (eLicenser OK, PACE popup closed), Create Empty, Copilot on Stereo Out.

| # | Command | Plugin reply | Cubase | Verdict |
|---|---|---|---|---|
| A1 | תפתח סינת | after about 30 s: "לא ראיתי ערוץ חדש. אם הדיאלוג עדיין פתוח, צריך לאשר אותו…" | Add Track opened. The plugin clicked the Instrument field, the selector opened, it typed and pressed Enter, and the field showed **HALion Sonic SE**. But the dialog **stayed open**: no track. The real cursor didn't move. | **REAL-FAIL** |
| A2 | תפתח סינת רטרולוג | not run (same failure expected until fixed) | — | — |
| A3 | תפתח סינת Zebra2 | "נוצר ערוץ HALi01… האינסטרומנט בערוץ: HALion Sonic SE. ביקשת zebra2…" | **Zebra2 is installed** ("Zebra2(x64)" in the list), so the selector found it and the field showed Zebra2(x64). The plugin's click on Add Track/Cancel didn't land, and the dialog stayed open. The chat picked up the HALion track I created by hand (see below) as "new". I closed the dialog with Cancel; no Zebra track. | **REAL-FAIL** (and Zebra2 isn't a valid "not found" case on this PC) |
| A4 | תזיז את הפיידר של ערוץ 1 ל-6- | "HALi01: 0.0 → ≈-6.0 dB" | History "HALion Sonic SE 01 / Volume **-6.58**" | REAL-PARTIAL (0.58 dB off at -6; -3 gave -3.14 in run 6) |
| A5 | תכין לי קפה | "את זה עוד לא למדתי. שמרתי את הבקשה ברשימת 'ללמד'…" | `%APPDATA%\CubaseCopilot\requests-to-teach.jsonl`: `{"at":"2026-11-30T10:24:08.250Z","text":"תכין לי קפה","reason":"not-understood"}` | REAL-OK |

## Root cause of A1/A3 (verified)
The dialog's **"Add Track" and "Cancel" are real Win32 child windows: class `Button`**, children of the `SteinbergWindowClass` "Add Track" dialog (screen rects (1212,789)-(1312,818) and (1322,789)-(1422,818) at 120 DPI). A WM_LBUTTONDOWN/UP posted to the parent dialog at their position never reaches them, whether or not the dialog is foreground (both tested by hand).
**Fix, verified by hand:** EnumChildWindows → class "Button", text "Add Track" (or "Cancel") → PostMessage **BM_CLICK** (0x00F5). On the stuck A1 dialog this created the HALion Sonic SE 01 track at once, with no foreground and no coordinates. Cancel via BM_CLICK also closed the A3 dialog. The Instrument field itself is drawn by the parent, so the posted click there is correct.
(Correction to M1-probe-addtrack.md: it suggested a posted click on the Add Track button; that was never actually exercised there, because Enter had closed the dialog first.)

## Stopped: another agent is driving this PC
While starting the FX-dialog probe (B), the window list showed a **"Codex Computer Use" overlay ("ChatGPT is using your computer. Esc to cancel")**, with codex / codex-computer-use processes running. At the same time the Copilot plugin window disappeared from Cubase, and not because of anything this session did. Two agents sending input to the same Cubase would invalidate the tests and risk damage, so B (FX dialog) and C (rename) were not run.

# M1 live run 5: sends and Undo (build d53f988), then plugin e6156ec installed

Date: 2026-11-29, about 20:20–20:45 local time.

## Attempt 1: Edge app on the already-open project → FAIL (a new bug, not sends)
With the plugin window closed (plugin idle on the ports), live-cubase.js on the existing project (Audio 01 + FX 1, unchanged) reported **"מצאתי 0 ערוצים"**. Both sends answered "לא הבנתי מאיזה ערוץ לשלוח".
Copilot log: `lcd(pan) Pan  Left-Right  2 | <empty lower row>`, faders 0/0. Cubase only sends LCD changes, so a client that connects to an already-running, unchanged project never gets the track names (lower row) and gets only part of the header ("2" instead of "Page:01/02").
→ **Connecting to a running Cubase without a project change shows no channels.** The driver needs to force a full redraw on connect, e.g. bank/page moves that change the names, or the MCU online handshake.

## Attempt 2: fresh empty project (Ctrl+N → Create Empty), Edge app with repo HTML d53f988
Commands: תפתח ערוץ אודיו + !confirm, תפתח ערוץ אפקט + !confirm, then send / Undo / send / Undo. After each step the project window was captured with PrintWindow (Inspector of Audio 01, which Copilot selects).

| Step | App reply | Inspector: Audio 01 Sends | Verdict |
|---|---|---|---|
| Add audio + FX | "נוצר ערוץ Audi01" / "נוצר ערוץ FX1-Va… ValhallaVintageVerb" | — | REAL-OK |
| תשלח מערוץ 1 לרוורב | "Send 1 של Audi01 נשלח אל FX 1-1 ופועל (Level Level)" | slot 1 = **FX 1-Valhall…rb, 0.00**, active | **REAL-OK** |
| בטל | "ניסיתי לבטל "Send מ-Audi01" **ולא הצלחתי לאמת**" | slot 1 **empty** | REAL-OK, but the message is a false negative |
| תשלח מערוץ 1 לרוורב | same as the first | slot 1 = FX 1-Valhall…rb, 0.00 | **REAL-OK** (the run-2 failure case is fixed) |
| בטל | "…ולא הצלחתי לאמת" | empty | REAL-OK, false negative again |
| end | diagnostics PAN header "Pan Left-Right Page:01/02" | — | NAME/VALUE off: OK |

Small issues: the reply shows "(Level Level)", which is the page label instead of a level value. Send changes made over MCU don't appear in the MixConsole History, so the Inspector was used as evidence.

## Plugin update for Daniel
Quit with Don't Save on all 4 test projects. Installed Copilot.vst3 from e6156ec (moduleinfo 0.4.0; the Cubase cache shows the new executable 16:26:06Z). Restarted (eLicenser OK, PACE Little Radiator popup closed), Create Empty, MixConsole (F3), Copilot on Stereo Out.
Status: **"מחובר · Cubase 11.0.41 · Mackie Control"**, "מצאתי 0 ערוצים". The plugin window is left OPEN on the fresh unsaved Untitled1 for Daniel.

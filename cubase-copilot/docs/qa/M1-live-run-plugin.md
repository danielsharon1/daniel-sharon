# M1 live run: Copilot VST3 0.4.0 inside the real Cubase 11

Date: 2026-11-29, about 19:35–19:50 local time. Plugin from 843f937 (`m1/dist/Copilot-VST3.zip`, moduleinfo 0.4.0). App HTML copied from the repo to `%LOCALAPPDATA%\CubaseCopilot\Copilot.html`; config.js kept.

## Install and scan
- Cubase quit cleanly (Ctrl+Q, "Don't Save" for both Untitled1 and Untitled2). No Safe Mode afterwards.
- Old `Copilot.vst3` removed and the new folder copied without elevation. `moduleinfo.json` says "Version": "0.4.0".
- Startup: the eLicenser "Soft-eLicenser doesn't have enough permissions" box (OK) and PACE "Software Activation: Little Radiator V5" (licenses expired; closed). These are unrelated to Copilot and appear on every start.
- `vst3plugins.xml` (rewritten 19:35): Copilot, vendor "Cubase Copilot", classes version 0.4.0 (x3), Fx|Tools. `vst3blacklist.xml`: `<plugins />`.
- Hub > Create Empty → Untitled1.

## Loading
MixConsole → Stereo Out → Inserts → empty slot → search "Copilot" → Tools/Copilot. This was done by Claude with the mouse on Daniel's PC (Daniel gave blanket approval).
Window "Stereo Out: Ins. 1 - Copilot" opened. Status: **"מחובר · Cubase · Mackie Control"**. The version number is NOT shown (expected "Cubase 11 …").

## Commands (typed into the plugin's chat with Unicode key events; Ctrl+V does not reach the WebView, but typed keys do)

| # | Command | Plugin reply | Cubase state | Verdict |
|---|---|---|---|---|
| a | אילו ערוצים יש? | "0 ערוצים" | empty project | REAL-OK |
| b | תפתח ערוץ אודיו | "נוצר ערוץ Audi01 (1 ערוצים). אומת ברשימת הערוצים" | Audio 01 created; Add Track opened and closed by itself (I didn't touch it); no dialog left | REAL-OK |
| c | תשתיק את ערוץ 1 | "Audi01: mute = On · אומת מול Cubase" | M lit on Audio 01 (Project window) | REAL-OK |
| d | בטל | "ביטלתי: mute. Undo של Copilot" | M off on Audio 01 | REAL-OK |
| e | תפתח את המיקסר ×2 | "ה-MixConsole פתוח." twice | MixConsole - Untitled1 stays open both times | REAL-OK |

## Notes
- Status line without the Cubase version (both in the plugin and in the repo-HTML Edge run).
- Cubase is left open on Untitled1 (unsaved) with Audio 01 and Copilot on Stereo Out.

# M1 live run 6: Copilot VST3 017d8b2 inside Cubase 11

Date: 2026-11-29, about 21:00–21:35 local time. Copilot.vst3 from 017d8b2 (file dated 18:59 UTC+2). Typed in the plugin chat with Unicode SendInput, after a foreground check before every input. Cubase state was checked with PrintWindow captures of the Project window / Inspector and the MixConsole.

Setup notes:
- The first quit attempt sent Ctrl+Q but no prompt appeared; the second attempt quit normally with Don't Save.
- Tester error: my editor-closing step also sent WM_CLOSE to Cubase's "Uninitialized 11" menu window, and Cubase exited. Nothing was saved (no .cpr written in the last 3 h). The next start came up in Safe Mode (defaults kept). The helper now closes only SteinbergWindowClass plugin editors. The run was restarted from step a on a fresh project.
- On start: eLicenser OK; PACE Little Radiator V5 popup closed.

| # | Command | Plugin reply | Cubase state | Verdict |
|---|---|---|---|---|
| status | — | "מחובר · Cubase 11.0.41 · Mackie Control" | — | OK |
| a | אילו ערוצים יש? | "0 ערוצים" | empty | REAL-OK |
| b | תפתח ערוץ אודיו | "נוצר ערוץ Audi01 (1 ערוצים)" | Audio 01; dialog closed by itself | REAL-OK |
| c | תפתח סינת (+Enter as the user) | "נוצר ערוץ TB-301… האינסטרומנט בערוץ: TB-303. ביקשת HALion Sonic SE: אפשר להחליף…" | TB-303 01 instrument track | REAL-OK (default instrument correctly read back) |
| d | תפתח ערוץ אפקט עם רוורב (+Enter) | "נוצר ערוץ FX1-Va (3 ערוצים). אומת: ValhallaVintageVerb נמצא ב-Inserts של FX1-Va" | FX 1-ValhallaVintageVerb | REAL-OK |
| e | תשלח מהסינת לרוורב | "Send 1 של TB-301 נשלח אל FX 1-1 ופועל." (no "Level Level") | TB-303 Inspector Audio Sends slot 1 = "FX 1-Valhall…rb 0.00", active | **REAL-OK** ("הסינת" resolved) |
| f | בטל | **"ניסיתי לבטל "Send מ-TB-301" ולא הצלחתי לאמת. כדאי לבדוק ב-Cubase."** | Audio Sends slot 1 **empty** | REAL-OK in Cubase, **message still a false negative** |
| g1 | תשתיק את ערוץ 1 | "Audi01: mute = On · אומת מול Cubase" | M lit on Audio 01 | REAL-OK |
| g2 | תבטל מיוט לערוץ 1 | "mute = Off" | M off | REAL-OK |
| h | תזיז את ערוץ 1 שמאלה 20 | "Audi01: Pan 0 → -20" | MixConsole Audio 01 pan **L20** | REAL-OK |
| i | close the plugin window, wait 5 s, reopen (same instance) | — | — | — |
| i1 | אילו ערוצים יש? | "3 ערוצים: Audi01, TB-301, FX1-Va" | matches | **REAL-OK (the run-5 reconnect bug is fixed)** |
| i2 | תשתיק את ערוץ 1 | "mute = On" | M lit (not toggled off) | REAL-OK |
| i3 | תבטל מיוט לערוץ 1 | "mute = Off" | M off | REAL-OK |
| j | תשים לימיטר על הסטריאו אאוט → I loaded Limiter in Stereo Out slot 2 → סיימתי, תבדוק | "אומת: Limiter נמצא ב-Inserts של Stereo Out" | Stereo Out: Copilot, Limiter | REAL-OK |

## Open issue
- Undo of a send: Cubase removes the send correctly, but the reply still says "ולא הצלחתי לאמת" (3 of 3 times across runs 5–6).

Cubase is left open on the fresh unsaved Untitled1 (Audio 01, TB-303 01, FX 1, Stereo Out = Copilot + Limiter), with the Copilot window open for Daniel.

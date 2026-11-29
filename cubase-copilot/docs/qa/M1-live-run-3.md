# M1 live run 3: Copilot VST3 inside Cubase 11 (build 547be1f)

Date: 2026-11-29, about 20:00–20:05 local time. Plugin from `m1/dist/Copilot-VST3.zip` at 547be1f (Copilot.vst3 dated 17:49 UTC+2; Cubase cache lists Copilot 0.4.0 with the new executable timestamp). `Copilot.html` copied to `%LOCALAPPDATA%\CubaseCopilot`.
Setup: Cubase quit with "Don't Save" (no Safe Mode). eLicenser OK and PACE Little Radiator popup closed on start. Hub > Create Empty → Untitled1. Copilot loaded on Stereo Out insert 1 (MixConsole, search "Copilot").
Commands were typed into the plugin chat with Unicode SendInput. Cubase's real state was checked in the MixConsole (pan readouts, inserts), the MixConsole History, the Project window and the Inspector (Sends).

Status line: **"מחובר · Cubase · Mackie Control"**. The version is still NOT shown (expected "Cubase 11").

| # | Command | Plugin reply | Cubase state | Verdict |
|---|---|---|---|---|
| a | תפתח ערוץ אודיו | "נוצר ערוץ Audi01 (1 ערוצים)" | Audio 01; Add Track closed by itself | REAL-OK |
| b | תפתח ערוץ אודיו | "נוצר ערוץ Audi02 (2 ערוצים)" | Audio 02; closed by itself | REAL-OK |
| c | תפתח ערוץ אפקט (+ Enter by me as the user) | "Cubase פתח את Add Track… / נוצר ערוץ FX1-Va (3 ערוצים) / ב-Inserts של FX1-Va יש: ValhallaVintageVerb" | FX 1-ValhallaVintageVerb | REAL-OK |
| d | תזיז את ערוץ 2 ימינה 30 | "Audi02: Pan 0 → 30" | Audio 02 pan readout **R30**; History "Standard Panner / Pan R30" | REAL-OK (fixed) |
| e | תנמיך את ערוץ 1 ב-3 | "Audi01: 0.0 → ≈-3.0 dB" | History "Audio 01 / Volume **-3.14**" | REAL-OK (fixed; within 0.14 dB) |
| f | תשלח מערוץ 1 לרוורב | **"ה-Send לא הוגדר (NO_BUS_DISPLAY)"**, LCD "FX Send  Audio 01  Page:04/04" with a blank upper row | Audio 01 Sends empty; no send in History | **REAL-FAIL** |
| g | בטל | "ביטלתי: שינוי ווליום." | History "Audio 01 / Volume 0.00", so it undid step e (the send was never recorded) | consistent, but send-undo not tested |
| h | תשלח מערוץ 1 לרוורב | **NO_BUS_DISPLAY** again | Sends empty | **REAL-FAIL** |
| i | תפתח את המיקסר | "ה-MixConsole פתוח." | MixConsole stays open | REAL-OK |
| j | תשים לימיטר על הסטריאו אאוט → I loaded Cubase "Limiter" in Stereo Out slot 2 → "סיימתי, תבדוק" | "אומת: Limiter נמצא ב-Inserts של Stereo Out" | Stereo Out: Copilot, Limiter; History "Limiter inserted" | REAL-OK |
| k | אילו ערוצים יש? | "3 ערוצים: Audi01, Audi02, FX1-Va" | matches | REAL-OK |

NAME/VALUE at the end: not verified. A second MCU client that pressed PAN got no LCD refresh (Cubase only resends on change), so the header couldn't be read from outside.

## Open issues
1. **Sends: NO_BUS_DISPLAY.** On page 4 the bus row stays blank, so Copilot gives up. In the sends probe (d760cd7), the bus names appeared only with NAME/VALUE **off** ("No Bus"×8) or after turning V-Pot 1. With values ON, page 4 was blank. The driver probably has NAME/VALUE in the wrong state on page 4, or needs a V-Pot "reveal" turn (−1 at No Bus is safe: no wrap).
2. **Version label** still missing ("Cubase" without 11) inside the plugin.

Cubase is left open on Untitled1 (unsaved): Audio 01, Audio 02 (pan R30), FX 1-ValhallaVintageVerb, Stereo Out = Copilot + Limiter.

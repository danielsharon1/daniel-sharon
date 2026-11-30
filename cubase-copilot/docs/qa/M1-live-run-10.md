# M1 live run 10: plugin c7a22fd inside Cubase 11

Date: 2026-11-30, about 13:25–14:20 local time. Read-only check first: no `codex-computer-use` process, the overlay window hidden, and the remaining helper at 0 CPU. The open project only had test tracks from run 9 (unchanged). Quit with Don't Save, installed c7a22fd (11:22 UTC), restarted (eLicenser OK, PACE popup closed), Create Empty, Copilot on Stereo Out. Commands were typed into the Copilot chat only (Unicode SendInput). Cubase was checked with PrintWindow captures of the Project window and Inspector, the MixConsole and the window list. The cursor was never moved by the plugin (the "moved" readings in the raw log are the same point in logical vs physical units).

| # | Command | Time | Cubase | Chat | Verdict |
|---|---|---|---|---|---|
| 1 | תפתח סינת (FIRST Add Track after start) | 12 s | **HALion Sonic SE 01** created, editor opened | "נוצר ערוץ HALi01 · פתחתי HALion Sonic SE בערוץ HALi01" | **REAL-OK** (fixed) |
| 2 | תפתח סינת סרום | 13 s | **Serum_x64 01** created (Serum is installed) | "נוצר ערוץ Seru01 · פתחתי Serum_x64 בערוץ Seru01" | REAL-OK |
| 3 | תפתח סינת רטרולוג | 13 s | **Retrologue 01** | "נוצר ערוץ Retr01 · פתחתי Retrologue בערוץ Retr01" | REAL-OK (read-back names correct now) |
| 4 | תפתח סינת Zebra7 → "להסיר את הערוץ" | 13 s + click | Zebra2 01 created, then **removed** after the click | "ביקשת zebra7… Zebra2. להשאיר אותו?" [להשאיר את Zebra2] [להסיר את הערוץ] → "ביטלתי: הוספת ערוץ" | **REAL-OK** |
| 5 | תפתח ריוורב | — | Add Track (Effect) opened and **stayed open**; field showed the remembered "RoomWorks", Name empty | "Cubase פתח את Add Track. בשדה Effect לבחור RoomWorks וללחוץ Add Track…" (manual fallback) | **REAL-FAIL** |
| 5b | תפתח ריוורב (again) | — | same: stayed open | same | **REAL-FAIL** (consistent) |
| 6 | תפתח ערוץ אפקט עם ולהאלה וינטג בשם Big Verb | — | Add Track stayed open, **Name empty**, Effect untouched | "…בשדה Effect לבחור ValhallaVintageVerb וללחוץ Add Track…" | **REAL-FAIL** (dialog cancelled by me) |
| 7 | תשנה את השם של ערוץ 1 לסינת ראשי | 13 s | no Channel Settings window ever appeared; name unchanged | **"שינוי השם לא הצליח (NO_WINDOW)"** + manual guide | **REAL-FAIL** |
| 8 | תשתיק את ערוץ 1 / תבטל מיוט לערוץ 1 | ~5 s each | M lit, then off, on HALion Sonic SE 01 | "mute = On/Off" | REAL-OK (by number; the rename-based variant couldn't be tested) |
| 9 | תזיז את הפיידר של ערוץ 1 ל-6- | ~5 s | Inspector **−6.13 dB** | "HALi01: 0.0 → ≈-6.0 dB" | REAL-OK (was −6.58) |
| 10 | תשלח מערוץ 1 לרוורב | ~6 s | HALion Audio Sends slot 1 = **FX 1-RoomWorks 0.00**, on | "Send 1 של HALi01 נשלח אל FX 1-1 ופועל" | REAL-OK |
| 11 | אילו ערוצים יש? | ~5 s | — | HALi01, Seru01, Retr01, FX1-Ro, FX2-Ro, FX3-Ro | REAL-OK, but no "סינת ראשי" because 7 failed |

At the end, no Add Track or Channel Settings window was open. FX 2/3-RoomWorks come from my external tests below (Enter in the selector also confirmed the dialog), not from Copilot.

## Diagnostics log (plugin)
```
11:29:09.771 native Add Track 473x330 @120 · selector open
11:29:12.889 native fillAddTrack addInstrument HALion Sonic SE → {"ok":true,"named":false}
11:29:52.889 native Add Track 473x330 @120 · selector open
11:29:55.302 native fillAddTrack addInstrument Serum → {"ok":true,"named":false}
11:30:22.732 native Add Track 473x330 @120 · selector open
11:30:24.555 native fillAddTrack addInstrument Retrologue → {"ok":true,"named":false}
11:30:44.322 native Add Track 473x330 @120 · selector open
11:30:45.861 native fillAddTrack addInstrument zebra7 → {"ok":true,"named":false}
11:31:46.529 native Add Track 473x411 @120 · selector not open
11:31:46.529 native fillAddTrack addFx RoomWorks → {"ok":false,"error":"NO_SELECTOR","named":false}
```

## FX failure: what was ruled out (external tests on the same Cubase)
- The Effect field at (0.698, 0.316) = client (330,130) is correct. A posted click from another process opens the effects selector (375×736) in **100–200 ms**. That held with the dialog as it was, with the dialog opened by F5 and clicked **41 ms** after it appeared, with the Copilot window in front and the dialog focused first, and 300/500 ms later. It worked 7/7 times.
- There are no hidden or duplicate "Add Track" windows.
- So the plugin's own calls on the FX dialog fail. In run 10 step 6 even **WM_SETTEXT on the Name Edit didn't land** (the Name stayed empty), which points to the dialog's child controls not existing yet when the plugin acts. Suggest: wait until the dialog's `Button "Add Track"` child (and for FX the `Edit`) exists and is visible, plus about 300 ms, before setText/click. If the selector isn't open after about 1 s, click again (up to 3×); as a last resort use the real-mouse click (`real:true`, dialog foreground). Also log the native.click / setText results.

## Rename failure
"NO_WINDOW": no Channel Settings window appeared within the plugin's wait. In the run-9 probe, Channel Settings opened from the track's **"e" button in the Project window** (posted click). Whatever the plugin uses here (MCU EDIT?) didn't open it in Cubase 11. Suggest the Project-window double-click on the track name (inline Win32 Edit, verified in run 9), or the "e" button.

## Test-harness note
After every Add Track the plugin editor (HALion, Serum…) takes focus. Typing the next command needs the Copilot window brought back to the front (the harness retries). A user would see this too: after "תפתח סינת" the synth's window covers Copilot.

Cubase is left open on the unsaved Untitled1 with Copilot on Stereo Out and its window open.

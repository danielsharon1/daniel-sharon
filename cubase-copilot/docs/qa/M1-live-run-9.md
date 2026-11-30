# M1 live run 9: automatic synth loading (plugin ece30b3) and fader law

Date: 2026-11-30, about 12:50–13:40 local time. Before any input: the Codex/ChatGPT computer-use agent was confirmed stopped (overlay window hidden, `codex-computer-use` process gone, the remaining helper idle: 0.016 s CPU in 5 s). Daniel asked to continue via the project chat. The open project held only test tracks from run 8. Quit with Don't Save, installed Copilot.vst3 ece30b3 (10:28 UTC), restarted, Create Empty, Copilot on Stereo Out. No Cubase dialog was touched by hand during A, except where stated.

## A. Synth loading

| # | Command | Result in Cubase | Chat | Verdict |
|---|---|---|---|---|
| A1 | תפתח סינת (first Add Track after Cubase start) | Dialog **stayed open**, field "HALion Sonic SE"; no track | "לא ראיתי ערוץ חדש…" | **REAL-FAIL** |
| — | (diagnostics log) | `native Add Track 473x330 @120 · selector open` / `fillAddTrack HALion Sonic SE → {"ok":true}` | — | the plugin believes BM_CLICK was sent |
| — | the same open dialog, by me from outside: posted click on the field → "Retrologue" → Enter → BM_CLICK on "Add Track" | **Retrologue 01 created** | — | the BM_CLICK path itself works |
| T1 | תפתח סינת Padshop | **Padshop 01 created**, editor opened, no manual step | "נוצר ערוץ Retr01" (**wrong name**: it reported the previously created track) | REAL-OK (track); read-back wrong |
| T2 | תפתח סינת (HALion; dialog remembered Padshop) | **HALion Sonic SE 01 created** | "נוצר ערוץ Pads01" (wrong again, off by one) | REAL-OK (track); read-back wrong |
| T3 | תפתח סינת (HALion again; dialog remembered HALion) | **HALion Sonic SE 02 created** | "נוצר ערוץ HALi01 (4 ערוצים) · פתחתי HALion Sonic SE בערוץ HALi01" | REAL-OK |
| A3 | תפתח סינת Zebra7 | **Zebra2 01 created**: Cubase's selector search is fuzzy, so "Zebra7" matched "Zebra2(x64)". The selector closed on Enter; no NOT_FOUND. | "נוצר ערוץ Zebr01… האינסטרומנט בערוץ: Zebra2. ביקשת zebra7: אפשר להחליף…" | **REAL-FAIL** for the not-found case (honest message, but no cancel) |

Cursor: never moved by the plugin.

Findings:
1. **The first Add Track after a Cubase start fails** (2/2: run 8 A1 and run 9 A1); later ones work (3/3). The flow reports ok, but the dialog doesn't take the BM_CLICK. Likely the first dialog/selector is slower: the BM_CLICK arrives about 0.45 s after Enter, while Cubase is still processing the selection. Suggest: after BM_CLICK, check that the dialog is gone within about 1.5 s, and if not, BM_CLICK again (up to 3×). Only then report failure.
2. **New-track read-back is off by one** when tracks were added since Copilot's last channel refresh ("before" list stale): refresh the list right before pressing F2.
3. **"Not found" can't be detected from the selector closing**, because the search is fuzzy (also "RoomWorks" lists "RoomWorks SE"). Compare the instrument read-back with the request; on a mismatch, Undo the track (or ask), rather than only reporting it.

## F. Fader law

Cubase 11.0.41, MCU fader 1 on an instrument track: touch → pitch bend → release; dB read from the Inspector.

| Pitch bend sent | Cubase echo | dB shown |
|---|---|---|
| 16383 | 15281 (clamped) | +6.00 |
| 15500 | 15281 (clamped) | +6.00 |
| 14500 | 14499 | +4.25 |
| 13700 | 13699 | +2.43 |
| 12864 | 12864 | 0.00 |
| 12000 | 11999 | −1.81 |
| 11000 | 10999 | −4.51 |
| 10000 | 9999 | −7.08 |
| 9000 | 8999 | −9.59 |
| 8000 | 7999 | −13.5 |
| 7000 | 6999 | −18.8 |
| 6000 | 5999 | −23.4 |
| 5000 | 4999 | −28.7 |
| 4000 | 3999 | −33.3 |
| 3000 | 2998 | −38.7 |
| 2000 | 1999 | −47.1 |
| 1000 | 997 | −56.8 |
| 400 | 399 | −70.6 |
| 100 | 98 | −94.9 |

The top of the fader is **15281 = +6 dB**; values above it are clamped. The probe left fader 1 at 12864 (0.00 dB).

B (FX dialog) and C (rename) are in M1-probe-fx-rename.md.

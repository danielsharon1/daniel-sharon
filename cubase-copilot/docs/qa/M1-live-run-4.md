# M1 live run 4: sends and version label (plugin inside Cubase, build fe7d1c2)

Date: 2026-11-29, about 20:25 local time. Before closing Cubase I checked that the open project was still the unsaved test project with no changes since run 3 (MixConsole History unchanged). Daniel had given blanket approval. Quit with Don't Save, then installed Copilot.vst3 from fe7d1c2 (file dated 18:11 UTC+2) and copied Copilot.html. On start: eLicenser OK, PACE Little Radiator popup closed. Create Empty, then Copilot loaded on Stereo Out.

| Step | Plugin reply | Cubase state | Verdict |
|---|---|---|---|
| status | **"מחובר · Cubase 11.0.41 · Mackie Control"** | — | REAL-OK (fixed) |
| a. תפתח ערוץ אודיו | "נוצר ערוץ Audi01 (1 ערוצים)" | Audio 01; dialog closed by itself | REAL-OK |
| b. תפתח ערוץ אפקט + Enter (as the user) | "נוצר ערוץ FX1-Va (2 ערוצים)… ValhallaVintageVerb" | FX 1-ValhallaVintageVerb | REAL-OK |
| c. תשלח מערוץ 1 לרוורב | **"ה-Send לא הוגדר (NO_BUS_DISPLAY)"**; card: blank upper row / "FX Send  Audio 01  Page:04/04" | Inspector: Audio 01 Sends all empty | **REAL-FAIL** |
| d–f | skipped. With no send, "בטל" would undo the previous action (the FX track) | — | not run |

## Root-cause data (probe-bus, read-only apart from NAME/VALUE)
Audio 01 selected, LAST, page right ×3 → page 4:
```
p4                     U|                                                        |
p4 NAME/VALUE #1       U|No Bus No Bus No Bus No Bus No Bus No Bus No Bus No Bus |
p4 NAME/VALUE #2       U|                                                        |
p4 NAME/VALUE #3       U|No Bus No Bus No Bus No Bus No Bus No Bus No Bus No Bus |
p4 NAME/VALUE #4       U|                                                        |
p4 V-Pot1 -1 (blank)   U|                                                        |   (no redraw at No Bus)
PAN end                U|Pan             Left-Right                   Page:01/02 |  L|Audi01 FX1-Va
```
NAME/VALUE is a plain toggle between a blank bus row and the bus names. A press-press ("on then off") redraw always ends on the blank row. Read the row after EACH press and keep the non-blank one, or press once and re-check. Turning V-Pot 1 down at "No Bus" does not redraw, so it can't be used to reveal the bus there.

PAN header at the end: "Pan Left-Right Page:01/02" (NAME/VALUE back off).
Cubase is left open on Untitled1 (unsaved): Audio 01, FX 1-ValhallaVintageVerb, Copilot on Stereo Out.

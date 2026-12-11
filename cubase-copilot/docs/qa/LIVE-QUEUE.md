# Live queue: checks that need the real Cubase

Since 2026-12-11, Copilot is developed and tested against the simulated Cubase (m1/test/mock-mcu.js and the e2e shims). Only items that truly need the real Cubase on Daniel's PC go here. They run only when Daniel says go, and under LIVE-TEST-RULES.md.

## Before any live run

- Make sure no other session is using Cubase: ask the busy local sessions first. On 2026-12-11 a plug-in session quit Cubase in the middle of run 62.
- Fix the typing tool first. pstep checks the foreground window only before it types. A dialog that opens between its click and its Enter gets the keys, and a Save could fire. Re-check right before Enter, or paste and click Send.
- If a new empty project opens with the MixConsole Stereo Out INSERTS rack expanded, collapse it. Run 62 was quit from outside with it expanded.

## Batch AF, not yet run (build f7c8ffd or later)

Details are in the peer's batch AF text and in M1-live-run-62.md.

- AF01:
  - a: the variant with a second named marker ("ברייק" at 25). The first button should be "עד ברייק (תיבה 25)".
  - d: "תזיז את הלופ 2 תיבות אחורה" during playback must wait for the stop. Check with a cursor capture every 0.5 s that the playhead doesn't jump; the "מה אורך השיר?" capture was blocked in run 62.
  - e: "תנגן מהדרופ" with no such marker. It should say it doesn't know and play nothing.
  - f: "תקפוץ לפזמון ותנגן".
  - g: "תעשה לופ על 4 התיבות הבאות" from 17 should give 17–21; also "loop the next 2 bars".
  - h: "מה אורך השיר?" while stopped. Compare with Cubase's own Go to Project End, and check the cursor comes back.
  - i: "תדליק את הלופ" with L = R. Check its buttons, once each with "4 תיבות מהסמן" and "להדליק בכל זאת".
  - j: "תדליק את הלופ" with a real range (5–13).
- AF02: marker wrap wording, previous-marker-to-project-start wording, and the bidi of the markers list in a narrow window.
- AF03: tempo ×2 and ×½ with undo; read the tempo in Cubase each time.
- AF04: Hebrew undo labels (סולו/מיוט), the clip-move wording, and the Hebrew rename note.
- AF05: regression pass, plus first undo of the session (duplicate + undo, add track + undo) right after a fresh start.
- AF06 (mixing): the free requests were run on the simulated Cubase instead (e2e check "mixing words", build after f7c8ffd). What only the real Cubase can show:
  - "תוריד את הסנר ב-2 דציבל ביחס לקיק" with Kick and Snare at different faders: the Snare's fader in the MixConsole should read the Kick's value minus 2 dB (±0.5: Copilot computes dB from Cubase 11's fader curve).
  - "תאפס את המיקס" → "לאפס" on a copy of a real mix: every channel's fader at 0.00 and pan C, Stereo Out untouched; then "בטל" puts every fader and pan back (compare with a screenshot from before).

Mock candidates (no real Cubase needed): AF02's wording, AF03's reply text, and AF04's labels can be checked against the mock once it models the behaviour listed in M1-live-run-62.md, "Cubase behaviour seen, for the mock".

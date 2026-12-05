# M1 live run 53 (build c3c9533, contains c79a084)

Date: 2026-12-05, about 00:57–01:11 on the Cubase clock. Daniel idle (1250 s of no input before start), Codex idle.

## Setup
- Installed build: Copilot.vst3 6,098,432 bytes, 12/05 00:37:04, the CI build c3c9533.
- Cubase restarted with Don't Save, Create Empty, Copilot on Stereo Out.
- Audio 01 was made through Copilot. "תשים קומפרסור בסטריפ ב-Audio 01" loaded Standard Compressor.
- Nothing was saved.

## Type changes: Vintage → Tube → Vintage → Standard, 3 rounds (12 changes)

- Each request had the form "תשנה את הקומפרסור בסטריפ של אודיו 1 <לווינטג'|לטיוב|לסטנדרט>".
- After each one I read the MCU LCD: page 1, then page 2's lower-row name.

| Round | → Vintage | → Tube | → Vintage | → Standard |
|---|---|---|---|---|
| 1 | P1 VintageCompressor, P2 `VintageCompresso` | P1 Tube Compressor, P2 `Tube Compressor` | P1 VintageCompressor, P2 `VintageCompresso` | P1 Standard Compressor, P2 `Standard Compres` |
| 2 | same | same | same | same |
| 3 | same | same | same | same |

- **12 of 12 correct in Cubase, page 1 and page 2.**
- **12 of 12 correct answers:** "ב-Channel Strip של Audio 01: <old> → <new>." There was no "לא מצאתי" and no wrong answer.

**Log:**
- Every change looked the same:

  ```
  mcu strip page 2: "<old module>Audio 01 Page:02/02"
  mcu strip page 2 still on the old module after <old> → <new>: reloading
  mcu strip page 2: "<new module>Audio 01 Page:02/02"
  mcu strip Comp Audi01: {"ok":true,"before":"<old>","after":"<new>"}
  ```

- About 4.3–4.5 s from "reloading" to ok every time, e.g. 01:08:12.426 → 01:08:16.989.
- "strip read again" never appeared: no reload came back wrong, so the new path wasn't exercised.

## Port drop
- **It did not happen in run 53.** The only `# driver: mackie` lines are at Copilot startup, right after the "---- Copilot נפתח ----" header.
- From run 52, what came right before the drop (the log persists across sessions):

  ```
  00:05:24.798 mcu strip page 2 still on the old module after VintageCompressor → Tube Compressor: reloading
  00:05:37.832 mcu strip Comp Audi01: {"ok":false,"before":"VintageCompressor","after":"VintageCompressor"}
  00:07:15.748 # driver: mackie
  ```

  - There are no lines between those, and no "Copilot נפתח" header, so this was a reconnect inside the session, not a restart.
  - The only thing before it was the 13 s failed reload.
  - So the order was a long reload, then about 1.5 minutes of silence, then the drop. That fits "a long reload (or the stall that made it long) triggers it", but one case is not proof.

## End state
- Cubase quit with Don't Save and restarted empty with Copilot on Stereo Out.

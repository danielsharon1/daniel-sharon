# M1 live run 61 (2026-12-08)

Cubase 11.0.41, empty test projects, Copilot on Stereo Out Ins. 1. Nothing saved. Source: the 🟢 rows of CAPABILITIES.md never tried on the real Cubase.

| Batch | Build tested | Result | Retest |
|---|---|---|---|
| Tempo, clips, tracks, click | 857143c | 25 misread phrases, several changing the wrong thing (e.g. "מתיבה 33 טמפו 140" set the tempo to 33) | 32dc40b: no wrong change left; unsupported requests now say so |
| Windows, track types, tools | 857143c | most pass; 8 issues, mainly "בוצע" for something not finished | 32dc40b: fixed, except small wording items |
| Audio editing on a clip | 857143c | core edits pass; 7 issues | 2fe8f74: DC offset routing, audio editor, Detect Silence, fade and lock wording fixed |
| MIDI, metronome, project | 32dc40b | 13 issues; note/CC deletion asked which channel to remove | b840393: the deletion, cancel and wrong-command issues fixed |

MIDI functions ran with no MIDI part in the project, so only the command chosen was checked, not its effect.

## Open

- Clip edits do nothing when the MixConsole was the last active window, yet Copilot reports "בוצע" (2fe8f74). With the project window active they work.
- Normalize runs at once at Maximum Peak Level -50.00 dB and nearly silences the clip (b840393). "בטל" restores it.
- A duplicated track is listed as "Audio0" (32dc40b).
- Not retested after being inconclusive: split at cursor, bounce, region, Fill Loop.
- Microphone voice input: waiting for a test with Daniel at the PC.

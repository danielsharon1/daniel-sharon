# M1 live run 61 (2026-12-08)

Cubase 11.0.41, empty test projects, Copilot on Stereo Out Ins. 1. Nothing saved. Source: the 🟢 rows of CAPABILITIES.md never tried on the real Cubase.

| Batch | Build tested | Result | Retest |
|---|---|---|---|
| Tempo, clips, tracks, click | 857143c | 25 misread phrases, several changing the wrong thing (e.g. "מתיבה 33 טמפו 140" set the tempo to 33) | 32dc40b: no wrong change left; unsupported requests now say so |
| Windows, track types, tools | 857143c | most pass; 8 issues, mainly "בוצע" for something not finished | 32dc40b: fixed, except small wording items |
| Audio editing on a clip | 857143c | core edits pass; 7 issues | 2fe8f74: DC offset routing, audio editor, Detect Silence, fade and lock wording fixed |
| MIDI, metronome, project | 32dc40b | 13 issues; note/CC deletion asked which channel to remove | b840393: the deletion, cancel and wrong-command issues fixed |

MIDI functions ran with no MIDI part in the project, so only the command chosen was checked, not its effect.

## Fixed, retested on 4bb4e1f

- Clip edits did nothing when the MixConsole was the last active window (2fe8f74). Now select all, zoom, reverse, mute, duplicate, Sample Editor, Detect Silence and lock act on the clip with the MixConsole in front.
- Normalize ran at once at Maximum Peak Level -50.00 dB and nearly silenced the clip (b840393). Now it warns and asks, and cancel works; running it after the question was not tested.

## Open

- Normalize can't be given a level yet.
- A duplicated track is listed as "Audio0"; Cubase calls it "Audio 01 (D)".
- Inconclusive: bounce, split at cursor, region, Fill Loop.
- Microphone voice input: waiting for a test with Daniel at the PC.

## Several channels, English, עב/EN button (build 6147bca)

| Batch | Pass | Fail or not proven |
|---|---|---|
| A: several channels | Mute/unmute two; delete two, delete 2-4 and "all MIDI tracks" ask one question naming all (always cancelled); add 3 audio; audio + MIDI; RoomWorks on two. Volume -2 on two and its undo were reported done; levels after the undo not read back | Issues 1-3 |
| B: English | Rename track 1 and back; list tracks; go to start; loop on/off; add 2 audio + MIDI and undo; delete track 3 asks; open/close mixer; open Serum and its window; plug-in list | Issues 1, 4-6, 8. Not proven: "turn the bass down 3 db" (no Bass channel), "close the serum window" (test tool had closed it) |
| C: עב/EN button | Button and placeholder switch both ways | Issue 7 |
| D: voice | - | Not run: waits for Daniel at the PC |

1. "תשנה את השם של Audio 03 ל-Bass" / "rename Audio 03 to Bass" is read as a synth parameter. Renaming to Kick 2 works.
2. After "בטל" asks "לבטל את הפעולה שלפניה: הוספת 3 ערוצים?", the answer "כן" is not understood.
3. "בטל" after adding a reverb to two channels removes it from the second only.
4. "cancel" on a delete question answers "אין עכשיו שאלה פתוחה לבטל". Nothing is deleted; "ביטול" answers properly.
5. After undoing a 3-track add, some names show as short MCU names ("Audi01"), also in the delete question.
6. English requests get Hebrew answers and buttons.
7. The English placeholder is cut off at its start, and the suggestion chips stay Hebrew.
8. "what plugins do I have" prints a very long unformatted list.

No wrong change seen, apart from the partial undo in 3. New tracks go after the selected track, so channel numbers shift.

## Retest of those 8 issues (build a319314)

| Check | Result |
|---|---|
| 1. Rename Audio 03 to Bass, Hebrew and English, undo | PASS. With a synth window open: not tested |
| 2. Undo question answered by typing "כן" / "לא" | PASS |
| 3. One "בטל" after RoomWorks on two channels | PASS: undo names both; Kick read back empty (Snare not read back) |
| 4. "cancel" on a delete question | PASS, nothing deleted. "yes" not tested: test runs never confirm a delete |
| 5. Full names after undoing a 3-track add | PASS in the list and in the delete question |
| 6. English answers | Not done yet (intended) |
| 7. English placeholder and chips | PASS. The עב/EN button no longer exists in this build; both follow the last request |
| 8. "what plugins do I have" | PASS: card with 43 synths and 302 effects. The Groove Agent SE button created a channel with it, but no plug-in window appeared |
| Spoken style: "אפשר בבקשה להשתיק את הקיק", "אני רוצה לפתוח ערוץ אודיו", "הבס חזק מדי" (-3 dB), "I can't hear the bass" (+3 dB), "תשתיק את ערוץ 1 ו-2" | PASS |
| Music request to Vortex Forge | Not run: the Vortex Forge session was using the graphics card |

Small: the placeholder sometimes keeps the previous language's alignment after a short word (an English one right-aligned after "בטל", a Hebrew one left-aligned after "cancel").

## Vortex Forge and filler words (build 7dcecb8, 2026-12-09)

| Check | Result |
|---|---|
| "תעשה לי אינטרו של 20 שניות בפסיטראנס אפל" | PASS: ready in under a minute, new track "AI dark psytrance intro", clip seen at bar 1. WAV 44.1 kHz, same as the project, not silent |
| "make me a 20-second techno track with intro and drop" | PASS: new track "AI techno", clip seen at bar 1; markers.mid holds Intro and Drop. Importing the markers: not tested |
| Filler words: "טוב אז תפתח לי בבקשה ערוץ אודיו בשם Kick", "אממ אתה יכול בבקשה להנמיך קצת את הקיק", "הקיק לא נשמע לי טוב תשתיק אותו רגע", "בטל", "could you please mute the kick" | PASS |

Open:
1. The music's tempo differs from the project's (152 and 130 BPM in a 120 BPM project). The card shows the BPM, but nothing says it won't fit the grid.
2. The music ends before the length asked for: in the 20 s files it stops after about 18 s (psytrance) and 15 s (techno), then near silence.

Not retested on this build: the Groove Agent SE window. Nothing was played back.

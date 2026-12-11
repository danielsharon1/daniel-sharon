# M1 live run 62 (2026-12-11): batches AE and AF

Cubase 11.0.41, a fresh empty test project per batch, Copilot on Stereo Out Ins. 1. Nothing saved or recorded.

Setup, done through Copilot:
- 4 mono audio tracks renamed Kick/Bass/Snare/Hats.
- FX channel with RoomWorks.
- HALion Sonic SE instrument.
- A 2-bar test tone and a 4-note MIDI file imported.

| Batch | Build (CI zip) | Result |
|---|---|---|
| AE | 4cac101 (bc9c357) | AE01–AE08 pass. AE09 passes except "תכפיל את הטמפו". AE10: 3 of 11 free arrangement requests pass. |
| AF | f7c8ffd (f8946b2) | AF01a–c pass; AF01d half run. Stopped: Daniel needed the PC (see "Interruption"). The rest is in LIVE-QUEUE.md. |

## AE (build 4cac101)

- **AE01, first undo of a session: pass 4/4.**
  - Snare duplicate + "בטל" → "ביטלתי: Duplicate Tracks."
  - Add audio track + "בטל" → "ביטלתי: הוספת ערוץ."
  - Both pairs run twice, the first right after a fresh Cubase start.
- **AE02:** loop between bars 5 and 13 → 5.1.1.0–13.1.1.0 with Cycle on. Pass.
- **AE03:** locators L 5 / R 13; the cursor returned to where it was. Pass.
  - Reversed order is refused: "הלוקייטור השמאלי (תיבה 13) צריך להיות לפני הימני (תיבה 5), אז לא שיניתי כלום."
- **AE04:** cursor questions pass.
  - 7.1.1.0, and 6.3.1.0 after a ruler click.
  - Compound questions give both answers: position + tempo, and Snare volume + pan.
- **AE05:** relative cursor moves pass: 9 → 7 → 8 → 4. "בטל" → 8. 10 back → 1. At bar 1: "הסמן כבר בתיבה 1, ואין תיבות לפניה."
  - The clip-move request changed nothing.
- **AE06 markers:** pass. Two follow-ups:
  - "Next marker" from the last marker wraps to the first one (Cubase does this itself; see "Cubase behaviour").
  - The line wrap of "הרשימה המלאה ב-Cubase: Project ← Markers (Ctrl+M)" put the arrow next to "ב-".
- **AE07:** closing Channel Settings by name passes.
  - The two-window case can't be set up: Cubase keeps only one Channel Settings window.
- **AE08:** Hebrew rename note + undo pass. The MixConsole name row showed the Hebrew name in the right order.
- **AE09 regression:** mute/solo/volume/pan, reverb insert, send ("קצת" = -15 dB), and "למה אין סאונד?" all pass, with their undos.
  - "תכפיל את הטמפו" answered "הטמפו עכשיו 120 BPM." and didn't double it.

**AE10 free arrangement requests.** Cursor at 17 unless noted.

| # | Request | Reply | Cubase | Result |
|---|---|---|---|---|
| 1 | "תוסיף מרקר בשם פזמון בתיבה 17" | marker added; the name is only remembered | marker at 17 | pass |
| 2 | "תעשה לופ על הפזמון" | "ה-Cycle (לופ): דלוק." | L = R = 1.1.1.0, Cycle on around nothing | fail |
| 3 | "תנגן מהפזמון" | "לא בטוח שהבנתי…" | nothing | fail |
| 4 | "תקפוץ לפזמון ותנגן" | "לא יודע איפה פזמון ותנגן…" | nothing | fail |
| 5 | "תנגן מהדרופ" (no such marker) | "ניגון." | played from bar 1 | fail |
| 6 | "תעשה לופ על 4 התיבות הבאות" | sound-library search, 1434 loop samples | locators unchanged | fail |
| 7 | "תזיז את הלופ 4 תיבות קדימה" | "Hats: Pan מרכז → מרכז" | a pan command ran (no value changed) | fail |
| 8 | "תחזור לתחילת הלופ" | "ה-Cycle (לופ): דלוק." | Cycle on, cursor stayed | fail |
| 9 | "תעשה זום על כל הפרויקט" | "בוצע: Edit ← Zoom ← Zoom Full." | zoomed | pass |
| 10 | "תקפוץ לסוף השיר" | "בוצע: … Go to Project End." | cursor 3.1.1.0 (end of the last clip) | pass |
| 11 | "מה אורך השיר?" | not learned | – | missing |

The peer reports all of these were fixed in a51ba3c and f7c8ffd; AF re-tests them.

## AF (build f7c8ffd), what ran

The marker "פזמון" was added at 17 first. Reply: "הוספתי מרקר בתחילת תיבה 17. את השם פזמון אני עוד לא כותב ב-Cubase (ב-Project ← Markers, Ctrl+M, לחיצה כפולה בעמודה Description), אבל זכרתי אותו: "תקפוץ לפזמון" יעביר את הסמן לתיבה 17."

- **AF01a: pass.**
  - "תעשה לופ על הפזמון" → "פזמון מתחיל בתיבה 17. על כמה תיבות לעשות לופ?" with buttons [4 תיבות] [8 תיבות] [16 תיבות] [לא עכשיו].
  - "8 תיבות" → "הלופ עכשיו מתיבה 17 עד סוף תיבה 24 (לוקייטורים 17.1.1.0 – 25.1.1.0). ה-Cycle דלוק. הסמן חזר ל-17.1.1.0."
  - Transport: L 17.1.1.0, R 25.1.1.0, Cycle on, cursor 17.1.1.0. The ruler showed the cycle over 17–25.
  - The "ברייק at 25" button variant was not run.
- **AF01b: pass.**
  - "תזיז את הלופ 4 תיבות קדימה" → "הזזתי את הלופ 4 תיבות קדימה. הלוקייטורים: השמאלי בתחילת תיבה 21 (21.1.1.0) והימני בתחילת תיבה 29 (29.1.1.0). הסמן חזר ל-17.1.1.0."
  - Transport and ruler: 21–29, cursor 17. All pans C, no mute/solo.
- **AF01c: pass.**
  - "תחזור לתחילת הלופ" → "הסמן עבר לתחילת הלופ (הלוקייטור השמאלי): תחילת תיבה 21 (21.1.1.0)." Cursor 21.
  - "תקפוץ לסוף הלופ" → "הסמן עבר לסוף הלופ (הלוקייטור הימני): תחילת תיבה 29 (29.1.1.0)." Cursor 29.
- **AF01d: half run.**
  - "תנגן מהפזמון" → "הסמן בתחילת פזמון (תיבה 17)." then "ניגון.". Cubase played: about 30 s later the cursor was at 28 inside the 21–29 cycle.
  - "מה אורך השיר?" while playing → "את אורך השיר אני מודד כשהניגון עצור: המדידה מזיזה את הסמן לסוף הפרויקט ובחזרה. אפשר "תעצור" ולשאול שוב." Pass.
  - The cursor capture for that step is missing: another window covered the transport. So "no playhead jump" is shown only by the reply.
  - "תזיז את הלופ 2 תיבות אחורה" while playing: not run. Playback had already been stopped from outside (28.1.3.44), and Cubase was then quit.

Footer under the loop replies, for the wording review: "Mackie Control · SHIFT+LEFT/RIGHT · את הלוקייטורים הקודמים "בטל" לא מחזיר; להתחלה: "תחזיר את הלוקייטורים להתחלה"".

The locator read (LEFT/RIGHT locate, read the position field, put the cursor back) left the cursor where it was in every AF01a–c step.

## Interruption

At 22:47 another Claude session on the PC closed Cubase without saving and relaunched it, at Daniel's request; it was looking at Cubase's startup messages. It then needed Cubase closed for a UAC prompt.
- The AF01d3 send collided with that quit.
  - pstep saw the Copilot window in front, clicked its input, and typed the request plus Enter at 20:47:26.45 UTC.
  - A "Save As" window came up 0.3 s later, so the Enter most likely landed on Cubase's "save changes?" dialog, whose default button is Save.
  - The other session then closed it without saving. No .cpr or .bak was written anywhere.
- **Gap in the tool:** pstep checks the foreground window only before typing. A modal dialog that opens between the click and the Enter gets the keys. A typing step needs a re-check right before Enter, or it should paste into the input and click Send instead of pressing Enter.
- The next step (AF01d4) brought the Copilot window in front of the Claude app window that was in use. That breaks rule 4, "don't bring Cubase in front of a window someone else is using". The send was refused 6 times and nothing was typed.
- Daniel then decided (relayed by the planning session, 2026-12-11) that Copilot testing moves off his PC: the cloud session works against the simulated Cubase (m1/test/mock-mcu.js and the e2e shims). Live runs happen only when Daniel says go.

## Cubase behaviour seen, for the mock

1. **Markers.**
   - Locate Next Marker from the last marker wraps to the first marker.
   - Locate Previous Marker from the first marker goes to the project start (1.1.1.0) and stays there.
   - Markers added from Copilot show in the Markers window with Position only; Description is empty.
2. **Edit History.** Adding a marker is the entry "Insert Marker", Details "Track: Markers -". Undo removes it.
3. **Channel Settings.** Only one window at a time: "e" on another channel switches the open window to that channel. Its title is "Channel Settings : <name>".
4. **Hebrew names.** The Project window track list and the Inspector draw Hebrew names reversed (גיטרה shows as הרטיג). The MixConsole name row and Edit History show them correctly.
5. **Cycle.** With Cycle on and playback started before L (from 17, cycle 21–29), Cubase plays on to R and then loops L–R.
6. **Go to Project End** goes to the end of the last event (3.1.1.0 in this project). **Zoom Full** fits the whole project.
7. **Quitting.** Every quit rewrites the whole preferences set (UserPreferences.xml, Defaults.xml, Key Commands.xml and more). AddTrackDialogData.xml keeps the last Add Track choices, so it must be copied back after test setups.

## Restore checklist

- AE: everything restored and checked before quitting.
  - Faders, pans, M/S, sends and inserts at baseline. Markers empty.
  - L/R/cursor 1.1.1.0, Cycle off, 120 BPM, 4/4, metronome off. Racks collapsed.
  - Quit with Don't Save.
- AF: the project was thrown away unsaved by the other session's quit. It held the marker at 17, Cycle on 21–29, and the zoom.
  - Nothing Cubase-wide was changed by the AF steps themselves.
- AddTrackDialogData.xml was copied back from Daniel's backup after the quit; its hash matches.
- Hub test folder "בדיקה של AI-01" recycled. AI-02, AI-03 and AI-98 kept: they hold other files.

## Cubase-wide items

- **Stereo Out INSERTS rack in the MixConsole:** expanded when Cubase was quit from outside; not collapsed by me. The baseline is collapsed. One click on the INSERTS header collapses it if a new project opens with it expanded.
- Enlarge Selected Track, Preferences, Key Commands, metronome: not touched.
- Copilot f7c8ffd (zip f8946b2) is installed in Common Files\VST3.

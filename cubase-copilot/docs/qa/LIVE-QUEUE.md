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

## Batch AG, not yet run (build after 0e2c7f2)

Built and checked on the simulated Cubase (e2e checks "play the loop", "play only one channel", "a clip's Edit and Audio commands"). Only what the mock can't show is here. Use a copy of a project with audio events on at least two tracks.

- AG01, play the loop:
  - Set "תפעיל לופ מתיבה 5 עד תיבה 9", then "תכבה את הלופ", and put the cursor at bar 1.
  - "תנגן את הלופ". Expect: the Cycle LED on, playback starts at 5.1.1.0 (not at bar 1), and it loops 5–10 without playing bars 1–4. Reply: "מנגן את הלופ מתיבה 5 עד סוף תיבה 9. הדלקתי את ה-Cycle."
  - While it plays, put the cursor in bar 7 by clicking the ruler, then "תנגן מתחילת הלופ". Expect: playback jumps to 5.1.1.0 and keeps playing.
  - "עצור", then "בטל". Expect: "ביטלתי: הדלקת ה-Cycle" and the Cycle LED off.
- AG02, play only one channel:
  - Solo the Bass by hand. Then "תנגן רק את הקיק". Expect: the Bass solo goes off (Solo Defeat), only the Kick is soloed, playback starts.
  - "עצור", then "בטל" and pick "לבטל אותה". Expect: no solo left.
- AG03, a clip's commands:
  - Select one audio event, put the cursor inside it. "תחתוך את הקליפ בסמן". Expect: that event is split at the cursor, Edit History "Split".
  - With nothing selected and the cursor over events on two tracks, run it again. Copilot now says, from the Cubase manual, that every event under the cursor is split on all tracks. Record what Cubase really does, then Ctrl+Z.
  - "תשכפל את הקליפ 4 פעמים". Expect: the Repeat Events window opens; close it with Cancel.
- AG04, reverb on a send (e2e check "effect words"):
  - The Vocal sends to the RoomWorks FX channel at -6 dB (set by hand in the MixConsole), with no reverb in its inserts.
  - "כמה רוורב יש על הווקאל?". Expect: "… שולח ל-FX1-Ro ב-Send 1: Level -6.00 dB" (the value as the MixConsole send shows it), and nothing changed.
  - "תוריד את הרוורב מהווקאל" → "לכבות את ה-Send". Expect: the send's power button off in the MixConsole; then "בטל" turns it on again.

## Batch AH, not yet run (build after 5f22df9)

Built and checked on the simulated Cubase (e2e checks "notes, markers and the project", "closing all plug-in windows", "bypass spelt 'בייפס'"). Only what the mock can't show is here. Do not run "תשמור" in any form: testers never save.

- AH01, the project's name: open a saved copy of a project. "מה השם של הפרויקט?". Expect: "הפרויקט הפתוח: <name>", the name exactly as the project window's title bar shows it. Change a fader by hand (the project is now modified) and ask again: write down whether the title gains a mark (such as "*") and whether the reply still shows the bare name.
- AH02, closing plug-in windows: open the windows of two inserts on two channels (for example a Compressor and a delay), with Copilot's window open as usual. "תסגור את כל החלונות של הפלאגינים". Expect: both plug-in windows close, Copilot's window stays open, reply "סגרתי 2 חלונות פלאגינים: …". If an instrument's window (a VST Instrument's own window) is open too, write down its window title and whether it closed.
- AH03, velocity: select one MIDI part with notes of different velocities. "תעשה Fixed Velocity לתווים". Expect: every note gets the Insert Velocity value (Key Editor's velocity lane), Edit History "Fixed Velocity"; then Ctrl+Z. "תעלה את הווליסיטי של התווים" should open the MIDI > Functions > Velocity window; close it with Cancel.
- AH04, a group named in Hebrew: create a Group channel named "Drums" by hand. "תעביר את הקלאפ לגרופ של התופים" (any audio channel instead of the Clap). Expect: the channel's Output Routing in the MixConsole shows Drums; reply "Output של …: Stereo → Drums". Then "תחזיר את הקלאפ ל-Stereo Out" puts it back.
- AH05, a channel's sends (e2e check "a channel's sends read"): give the Vocal two sends by hand in the MixConsole (one to an FX channel at -6 dB, one to a Group, switched off). "כמה סנדים יש לווקאל?". Expect both, each with its bus name, its level as the MixConsole shows it, and "(כבוי)" on the second; nothing changed (compare the MixConsole before and after).
- AH06, the master's summary: "מה יש על המאסטר?" with a limiter on Stereo Out besides Copilot. Expect the fader's value and the limiter in the effects line, without Copilot itself.
- AH07, the channel EQ: "תכבה את האקולייזר בקיק", then "תדליק את האקולייזר בקיק". Expect every band's power button of the Kick's channel EQ (Channel Settings) off, then on; "בטל" twice brings back what was there.
- AH08, "the last channel": "תשתיק את הערוץ האחרון". Expect the bottom track of the project window muted (write down which one, and whether Mackie's last strip is the same track when the list has hidden or folded tracks), then "תבטל מיוט לערוץ האחרון".
- AH09, editing words (e2e check "editing words"): with events on several tracks, "תבחר את כל האירועים בבס". Expect only the Bass's events selected (the other tracks' events not). Then "תנגן מתיבה 9": the cursor jumps to 9.1.1.0 and playback starts there; "עצור".
- AH10, the view: "תגדיל את הערוצים" and "תקטין את הערוצים" change the tracks' height in the project window; "תשים את הסמן בסוף השיר" puts the cursor at the end of the last event.
- AH11, sound words (e2e check "sound words"): "תוריד את הבאסים מהפד". Expect the Pad's channel EQ (Channel Settings) band 1 on, near 100 Hz, about -3 dB; the Pad's fader unchanged. "בטל" puts band 1 back.
- AH12, tuning (e2e check "tuning a vocal"): "תשים אוטוטיון על הווקאל". On Daniel's list Auto-Tune Pro is installed, so expect it loaded into the Vocal's first free insert, read back. "בטל". Then "תכוון את הווקאל": expect up to three installed pitch plug-ins offered (Auto-Tune Pro, Graillon 2, MAutoPitch or Pitch Correct) and VariAudio mentioned; pick "לא עכשיו", nothing changes.
- AH13, setup words: "יש לי לייטנסי" → "לפתוח את Studio Setup" opens it (close with Cancel). "תכבה את ה-ASIO Guard" opens Studio Setup too; check that the reply's path (Audio System ← Activate ASIO-Guard) is where the option really is in Cubase 11.
- AH14, automation off (e2e check "automation switched off or removed"): "תפעיל כתיבת אוטומציה לבס" and "תפעיל קריאת אוטומציה לבס" (the Bass's R and W light). "תכבה את האוטומציה של הבס". Expect both R and W off on the Bass only, nothing written. Then "תמחק את האוטומציה של הבס": a guide only; check that Project ← Automation Panel (F6) has a Functions menu with "Delete Automation of Selected Tracks" in Cubase 11, and write down its exact place.
- AH15, a split at a bar (e2e check "a split at a bar"): a Bass event that spans bar 5. "תחתוך את הבס בתיבה 5". Expect the cursor at 5.1.1.0 and the Bass's event split there, no other track's events split. "בטל" (Cubase's Undo) joins it back.
- AH16, Render in Place (e2e check "a menu command on 'the synth'"): with two synth tracks, "תמיר את הסינת לאודיו". Expect a question which one; pick one. Expect a new audio track with that synth rendered (Render in Place, current settings). "בטל" removes it. Do not save.
- AH17, resetting pans: pan two channels off centre by hand. "תאפס את הפאנים" (runs at once, as "תאפס את כל הפיידרים" does). Expect every channel's pan at centre, read back; "בטל" puts the last change back (write down whether one "בטל" restores all channels or only one).
- AH18, an input's name on Mackie: with a mono audio track whose input is "Mono In 2" (or any input whose name is longer than 6 letters), "מאיפה הווקאל מקבל סאונד?". Write down the reply's exact text: it shows how Mackie cuts input names, which decides whether Copilot can ever pick an input by number.
- AH19, copying a channel to a bar (e2e check "editing words 2"): a Kick track with one 1-bar event at bar 1 and nothing at bar 17. "תעתיק את הקיק לתיבה 17" → "להעתיק". Expect the copy on the Kick track starting at 17.1.1.0 (Cubase's Paste: at the cursor, on the selected track), nothing on other tracks; "בטל" removes the copy. Write down if Cubase pasted somewhere else.
- AH20, zoom and the selection: "תעשה זום על הסנר" → the Snare's events fill the project window (Zoom to Selection); "תבטל את הבחירה" → nothing selected. Then select one event by hand and "תעשה מיוט לקליפ": that event greys out (Edit ← Mute); "בטל" brings it back. "תוסיף 4 תיבות שקט בתחילת השיר" must only guide (check Edit ← Range ← Insert Silence is where the reply says).
- AH21, mixing words 3 (e2e check "mixing words 3"): "תעשה פאן אוטומטי לקלאפ" → AutoPan (Steinberg) in the Clap's first free insert, the Clap's pan unchanged; "בטל" removes it. "תגדיר את הבאפר ל-256" opens Studio Setup: check that the buffer is really under Audio System ← the ASIO driver ← Control Panel for Daniel's interface, then Cancel. "תעשה מונו למאסטר" → "לא עכשיו": nothing changes.
- AH22, special tracks (e2e check "special tracks and MIDI words"): "תוסיף קורד טרק" → a Chord Track appears (no audio track); "בטל" removes it. Same for "תוסיף arranger track". Check that Cubase 11's Key Editor really has a "Scale Assistant" section with "Quantize Pitches" (the reply to "תעביר את התווים לסולם מינור" names it), and that the arpeggiators are listed in the Inspector's MIDI Inserts as "Arpache 5" and "Arpache SX". "תשנה את השפה של קיוביס" opens Preferences: check General ← Language is there, then Cancel.
- AH23, sends and effects (e2e check "sends and effects"): one reverb FX channel (FX 1, RoomWorks) and no other FX channels. "תעשה ריטרן חדש עם דיליי" → a new FX channel with StereoDelay. "תשלח את הקלאפ לרוורב" → the Clap's Send 1 goes to FX 1 (not to the new delay channel); "תשלח את הקלאפ לדיליי" → Send 2 to the delay channel. "תשים את הסנד של הקלאפ לרוורב פרה פיידר" → Send 1 shows Pre in the MixConsole. "תכבה את כל הסנדים של הקלאפ" → both sends off; "בטל" → both on again. Write down what Mackie's send bus cell shows for each (the mock shows "FX 1-1"; Copilot matches it by the FX number). Then: "תוסיף קומפרסור לקלאפ", "תחליף את הקומפרסור בקלאפ לפרו סי" → "להחליף": Compressor gone, FabFilter Pro-C 2 in the first free slot; "בטל" twice brings the Compressor back. "תעביר את הקומפרסור מהקלאפ לסנר" → "להעביר": on the Snare, gone from the Clap. "תעתיק את האפקטים של הקלאפ לסנר" → "להוסיף": each of the Clap's effects added to the Snare in order, the Clap unchanged, no Edit ← Copy run. "בטל" for each. Never save the project.
- AH24, words that must never delete (e2e checks "take-out words", "channel words", "cursor words 2", "verb sweep"): with the Clap soloed, muted and record-armed by hand in turn, "תוציא סולו מהקלאפ", "תסיר את המיוט מהקלאפ", "תסיר את החימוש מהקלאפ" each switch that one off and never ask to delete the Clap; "תסיר את הפאן מהקלאפ" centres its pan; "תוציא את הקלאפ" asks mute or delete (answer "לא עכשיו"); "תוציא לי את השיר" opens Export Audio Mixdown (Cancel). "תוציא את הסנר לאאוט 3-4": write down the output names Mackie shows (the mock shows Stereo, Left-S, Group1), so Hebrew "אאוט N-M" can be matched to Daniel's real outputs. "תנעל את הקלאפ" locks only the Clap's events (Edit ← Lock), "בטל" unlocks; check whether Cubase 11's Edit menu has an Unlock item and where a track's lock button is (the reply to "תסיר את הנעילה מהקלאפ" says Edit menu and the track header). "תוריד את הסנר חצי טון" selects only the Snare's events before MIDI ← Transpose Setup (Cancel the window). "תחליף את הליד לסרום": check that Cubase 11's Inspector really lets the instrument be picked there, as the reply says. "תיישר את הקלאפ" runs Edit ← Quantize on the Clap only; "בטל". Never save the project.
- AH25, Precount, zoom words and the Key Editor (e2e check "transport and view words"): with Precount OFF in the Transport Bar, "תעשה ספירה לפני הקלטה" → Copilot clicks the Precount button (right of Click; the mock places it at W − 215, measured once in probe P32 at 3440 px) and reads it back "דלוקה"; write down what the button's background reads ON in Copilot's log ("Precount button at …: brightness N", the line used is 104) and confirm Click (the metronome) did not change. "יש ספירה?" reads it; "תכבה את הספירה" → OFF; "בטל" → ON again; set it back to how Daniel had it. Recording must never start. If the reply says the click hit the metronome, write down the log lines (the Precount x offset is wrong). Also try it with the project window not maximized. "תגדיל את הזום" / "תקטין את הזום" → Edit ← Zoom ← Zoom In / Out. "תגדיל את הקלאפ" raises the Clap's fader (not lowers), "בטל". On a MIDI track with a part, "תפתח קי אדיטור ל<track>" → write down whether the Key Editor opens as its own window or in the project window's Lower Zone (Copilot looks for a new window; if it opens in the Lower Zone, Copilot says "לא נפתח חלון" and names the Lower Zone). Never save the project.
- AH26, copies, bounce and folder words (e2e check "producer words"): "תשכפל את הקלאפ 3 פעמים" → three copies right below the Clap (Copilot selects the Clap again before each copy); write down what Cubase names the second and third copy (the mock and Copilot call each "Clap (D)"). One "בטל" → "לבטל ב-Cubase" runs Edit ← Undo three times and all three copies go; check nothing else was undone. "תשכפל את הקלאפ פעמיים" → two, "בטל". "תעשה באונס לקלאפ" → Edit ← Render in Place ← Render (with Current Settings) on the Clap's events: write down what Cubase does with the source (Render Settings: kept, muted or disabled) and that a new audio track appears; "בטל" (Cubase Undo) takes it back. "תעשה באונס לשיר" opens Export Audio Mixdown (Cancel). "תסדר את הקלאפ והסנר בתיקייה": write down whether both end up selected (Mackie selects one channel at a time in the mock, so Copilot stops and explains); if a folder is made, "בטל". Never save the project.

Mock candidates (no real Cubase needed): AF02's wording, AF03's reply text, and AF04's labels can be checked against the mock once it models the behaviour listed in M1-live-run-62.md, "Cubase behaviour seen, for the mock".

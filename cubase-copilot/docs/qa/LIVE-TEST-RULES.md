# Rules for live tests on Daniel's PC

Daniel keeps using Cubase by hand. A live test must leave Cubase exactly as it found it.

1. Never save the project.
2. **Cubase-wide modes and preferences** (they stay on in every project and after a restart): don't run them in a sweep.
   If one must be tested, read its state first and switch it back in the same run, then confirm it's back.
   - Known items: Edit > Enlarge Selected Track, Edit > Auto Select Events under Cursor, anything in Edit > Preferences,
     Studio Setup, Key Commands.
   - Incident, 2026-12-09: a capability sweep on 2026-12-08 07:06 ran Edit > Enlarge Selected Track and never switched it back.
     A day later every track Daniel clicked grew to about 580 px and covered the track above. Daniel switched it off
     himself from the Edit menu.
3. Project-level toggles (snap, cycle, metronome, track mute/solo) are switched back at the end of the run.
4. Never send MCU EDIT with SHIFT. Never PrintWindow the Copilot window. Don't bring Cubase in front of a window
   someone else is using.
5. A Key Commands preset is changed only with Daniel's approval.
6. End each run with a list of every Cubase-wide item it touched and the state each was left in.

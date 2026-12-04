# M1 live run 46: build 8bf14cc (after 9fc2c19): presets, routing, quick ones

Date: 2026-12-04, 18:30–19:45 local time.

**Waiting:** Daniel was active until about 18:25; the run started after 5 minutes of idle. Codex was idle.

**Setup:**
- Quit with Don't Save, installed (Copilot.vst3 6,036,992 bytes), restarted, Create Empty, Copilot on Stereo Out. Nothing saved.
- Part A: one project. Parts B and C: a fresh empty project with Audio 01, Audio 02 and MIDI 01, all created through Copilot.

**How results were checked:**
- Presets: the synth's own window, by PrintWindow.
- Monitor and solo: the project track list.
- MIDI input: the Inspector.
- Input, output and gain: my own MCU sniffer (Routing pages with NAME/VALUE on).
- The Copilot log lines below are copied from the diagnostics tab.

## A. Presets

| # | Request | Answer (verbatim) | Cubase | Log | Verdict |
|---|---|---|---|---|---|
| 1 | תפתח סינת הליון (then its window closed by hand) | "נוצר ערוץ HALion Sonic SE 01" / "פתחתי HALion Sonic SE בערוץ HALion Sonic SE 01." | `01 - HALion Sonic SE` opened | `native Add Track 473x330 @120 · click 1 sent · selector open`, `native fillAddTrack addInstrument HALion Sonic SE → {"ok":true,"named":false}` | OK |
| 1 | **תטען בלהיון גיטרה חשמלית** | **"טענתי ב-HALion Sonic SE את הפריסט הראשון שמתאים ל-Guitar."** (מתוך הפריסטים של Cubase, לפי סדר האלף-בית · אפשר לבקש שם מדויק) | Channel Settings opened and closed by itself (16:35:38.8 → 39.8); `01 - HALion Sonic SE` open with **"1965 Combo"** loaded (Guitar/Plucked). The "Results" window flashed (16:35:39.9). | `native instrument for the preset: HALion Sonic SE (להיון) → HALi01`, `native preset field of "01 - HALion Sonic SE": {"ok":true,"left":201,"right":321,"top":6,"bottom":28}`, `native preset loaded (the field shows another name)`, `native preset "Guitar" → 01 - HALion Sonic SE: {"ok":true}` | **OK**. Daniel's misspelling "בלהיון" is understood. Note: it is "Guitar", not "electric guitar"; 1965 Combo happens to be an electric. |
| 2 | (Retrologue added and its window `02 - Retrologue` left open; HALion window also open) תטען בהליון פד | "טענתי ב-HALion Sonic SE את הפריסט הראשון שמתאים ל-Pad." | HALion: **"[GM 055] Synth Voice"**; Retrologue unchanged ("Init Retrologue 2") | `native preset "Pad" → 01 - HALion Sonic SE: {"ok":true}` | **OK**: HALion, not Retrologue. Minor: alphabetical order puts the `[GM …]` presets first, so "pad" gives a GM preset (a voice, not really a pad). |
| 3 | (both windows open) פריסט Tiger Blood | **"לא מצאתי ב-HALion Sonic SE פריסט שמתאים ל-Tiger Blood. ייתכן שהפריסטים שלו נמצאים רק בתוך החלון שלו (כמו ב-Serum)."** | nothing loaded | `native preset field of "01 - HALion Sonic SE"…`, `native preset "Tiger Blood" → 01 - HALion Sonic SE: {"ok":false,"error":"NOT_LOADED"}` | **FAIL**: with no synth named, it used HALion (opened first), not Retrologue |
| 3b | (HALion window closed; only `02 - Retrologue` open) פריסט Tiger Blood | **"לא מצאתי חלון פתוח של הסינת או האפקט. אפשר לפתוח אותו (או לבקש "תפתח סינת …") ולבקש שוב."** | Channel Settings : Retrologue 01 opened, then **the open `02 - Retrologue` window was CLOSED**; nothing loaded | `native instrument for the preset: Retrologue (last opened) → Retr01` | **FAIL**: see below |
| 3c | (`02 - Retrologue` reopened by hand) תטען ברטרולוג את Tiger Blood | "נוצר ערוץ Retrologue 02 (3 ערוצים)." / "פתחתי Retrologue בערוץ Retrologue 02." | a **new** Retrologue track (`03 - Retrologue`) was added; no preset loaded | `native Add Track …`, `native fillAddTrack addInstrument Retrologue → {"ok":true,"named":false}`, `native editor "03 - Retrologue": clear` | **FAIL**: "תטען ב<synth> את <preset>" is read as "open a synth" |
| 4 | תטען את הפריסט טייגר בלאד | "את שם הפריסט צריך לכתוב באותיות לועזיות, כמו שהוא מופיע ב-Cubase (למשל: תטען את הפריסט Tiger Blood). "טייגר בלאד" כתוב בעברית, ואין לי דרך לדעת איך הוא נכתב באנגלית. אפשר גם לבקש סוג צליל: בס, פד, ליד, תופים…" | nothing changed | — | **OK** |

**Why 3b failed (my reading of the log and windows):**
- The Retrologue track is "Retrologue 01", but its editor window is **`02 - Retrologue`**. The NN prefix is the rack slot, and HALion took slot 01 (see P46).
- Copilot didn't take `02 - Retrologue` as that track's open window. It went the Channel Settings route, and its click on the piano icon **toggled the open editor closed**. That button is a toggle, as measured in P46.
- Fix ideas:
  - Match the editor to the track by rack slot. For example, the rack row order, or the Channel Settings title plus the piano-button state.
  - Or, before clicking the piano icon, check whether any `NN - <same plug-in>` window is already open. If it is, use it.

## B. Routing (P47)

| # | Request | Answer (verbatim) | Cubase (checked) | Log | Verdict |
|---|---|---|---|---|---|
| 5 | תדליק מוניטור בערוץ 1 | "Monitor של Audio 01: Off → On." (נקרא בחזרה מ-Mackie (Routing)) | Audio 01's monitor button lit (track list) | `mcu routing Monitor …` | **OK** |
| 5 | בטל | "ביטלתי: Monitor של Audio 01." (Undo של Copilot) | button off | — | **OK** |
| 6 | תשנה את הכניסה של ערוץ 1 ל-No Bus | "Input של Audio 01: Stereo → No Bus." | — | `mcu routing Input Audi01 …` | OK |
| 6 | … ל-Stereo | "Input של Audio 01: No Bus → Stereo." | MCU read: `Stereo` | — | **OK** |
| 7 | תשנה את הכניסה של ערוץ 1 ל-Mic 7 | "Input של Audio 01: לא מצאתי Mic 7. האפשרויות שראיתי: Stereo, **Routing**, No Bus." | unchanged, `Stereo` | `mcu routing Input Audi01: {"ok":false,"before":"Stereo","after":"Stereo","values":["Stereo","Routing","No Bus"]}` | **OK, minor bug**: "Routing" (the header text that comes back after 1.2 s) is collected as an option. Ignore cells that come from the header write (offset 0 `Routing         Input Bus`). |
| 8 | מה הכניסה של ערוץ 3 | "Input של MIDI 01: AllMID." (נקרא מ-Mackie (Routing)) | — | `mcu routing Input MIDI01: {"ok":true,"before":"AllMID","after":"AllMID","values":["AllMID"]}` | **OK** |
| 8 | תשנה את הכניסה של ערוץ 3 ל-V49 | **"Input של MIDI 01: AllMID → V49."** (נקרא בחזרה) | **Inspector: still "All MIDI Inputs"**; my MCU read: `AllMID` | `17:25:26.735 mcu routing Input MIDI01: {"ok":true,"before":"AllMID","after":"V49","values":["AllMID","ChordP","V49"]}` | **FAIL**: reported as done and verified, but Cubase isn't changed. Same result when repeated (17:28:13). |
| 8 | … ל-All MIDI | "Input של MIDI 01: AllMID → AllMID." | AllMID | `17:26:01.583 … "before":"AllMID","after":"AllMID"` | (consistent with V49 not applied) |

**Control check for 8:**
- I turned strip 3 by hand with my sniffer, +1 then +1 with 600 ms between turns, in Routing page 3.
- The LCD showed `ChordP` → `   V49`, and the **Inspector changed to "V49"**.
- Turning −1 −1 restored "All MIDI Inputs" (checked).
- So the route works; something in Copilot's sequence after the turns reverts it or never commits it. Possible causes:
  - turns sent too fast;
  - a later −1 turn;
  - pressing something that cancels.

Worth logging the exact MIDI sent.

| # | Request | Answer (verbatim) | Cubase (checked) | Log | Verdict |
|---|---|---|---|---|---|
| 9 | תוריד את הגיין של הכניסה בערוץ 1 ב-4 | "Input Gain של Audio 01: 0.0dB → -3.8dB." | MCU read: `-3.8dB` | `17:26:37.185 mcu routing Input Gain Audi01: {"ok":true,"before":"0.0dB","after":"-3.8dB"}` | **OK** (steps are about 0.75 dB, so −3.8 is the nearest) |
| 9 | בטל | "ביטלתי: Input של MIDI 01." | — | `17:30:04.432 mcu routing undo Input MIDI01 …` | correct: it undid my *later* repeat of the V49 request, which was the last action |
| 9b | תשנה את הגיין של הכניסה בערוץ 1 ל-0 | **"Input Gain של Audio 01: -3.8dB → -4.5dB."** | MCU read: `-4.5dB` | `17:32:36.082 mcu routing Input Gain Audi01: {"ok":true,"before":"-3.8dB","after":"-4.5dB"}` | **FAIL**: "**to** 0" moved it **down** one step instead of to 0.0 dB. Restored by hand: 6 turns up gave `0.0dB`. |
| 10 | תנתב את ערוץ 1 ל-Left | "Output של Audio 01: Stereo → Left-S." | — | `17:30:39.236 mcu routing Output Audi01: {"ok":true,"before":"Stereo","after":"Left-S","values":["Stereo","Left-S"]}` | **OK** |
| 10 | תנתב את ערוץ 1 ל-Stereo Out | "Output של Audio 01: Left-S → Stereo." | MCU read: `Stereo` | `17:31:14.747 … "before":"Left-S","after":"Stereo","values":["Left-S","Right-","Stereo"]` | **OK** |

**Side effect:** Copilot leaves the MCU Routing mode on the page it used last (e.g. page 4). The next time someone presses ROUTING it opens there. Harmless, but worth resetting to page 1 or leaving the mode.

## C. Quick ones

| Request | Answer | Cubase | Log | Verdict |
|---|---|---|---|---|
| תוסיף VCA | "הוספתי: Project ← Add Track ← VCA." | a "VCA Track" row appeared below MIDI 01 | — | **OK** |
| תעשה סולו לערוץ 1 / 2, then תבטל את כל הסולואים | "Audio 01: solo = On", "Audio 02: solo = On", then "ביטלתי את כל הסולואים." (Mackie Control) | S lit on both (MIDI 01 shown as implied solo), then **all solo off** | `17:36:22.369 mcu soloDefeat {"ok":true,"led":true}` | **OK** |
| תמחק טרקים ריקים | "להריץ ב-Cubase את Project ← Remove Empty Tracks? זו פעולה שמוחקת, סוגרת או מחליפה משהו." [להריץ][ביטול] | — | — | **OK**: it asks |
| (click on the "ביטול" button ×3) | no reaction; the card stayed active | — | — | **Possible issue**: three real clicks at the button (screen 1850,998, also through a fresh non-DPI-aware process) changed nothing. Earlier runs' buttons did work with the same helper. |
| (typed) ביטול | "לא הרצתי כלום." (the card's buttons turned grey) | all tracks still there | — | **OK** |

## Summary
- **OK:**
  - The HALion guitar preset in Daniel's own wording, through Channel Settings, which then closes.
  - A HALion pad while Retrologue is open.
  - The Latin-letters answer.
  - Monitor on and undo.
  - Input No Bus / Stereo.
  - "Mic 7" refused, with the value kept.
  - MIDI input read.
  - Gain −4.
  - Output Left-S and back.
  - VCA; cancel all solos; Remove Empty Tracks asks first.
- **FAIL:**
  1. A preset with no synth named goes to the first-opened synth (HALion) even though Retrologue's window is open too.
  2. With only `02 - Retrologue` open, Copilot doesn't recognise it (the slot number differs from the track number). Its Channel Settings piano click **closes** the open editor, and it then says there's no window.
  3. "תטען ברטרולוג את Tiger Blood" adds a new Retrologue track instead of loading the preset.
  4. MIDI input "→ V49" is reported as done and verified, but Cubase stays on All MIDI Inputs. The same V-Pot turns by hand do work.
  5. Input gain "ל-0" moves one step down instead of setting 0.0 dB.
- **Minor:**
  - "Routing" appears in the input options list.
  - "Pad" picks a `[GM]` preset first.
  - The routing page is left at 4.
  - The "ביטול" button on the confirmation card didn't react to my clicks (typing worked).

## End state
- Quit with Don't Save, restarted on an empty unsaved project, Copilot on Stereo Out on the chat and connected.
- Click ON, tempo 120, Tempo Track ON.
- Every routing value I changed was put back before the restart (checked by MCU and Inspector).
- loopMIDI running.

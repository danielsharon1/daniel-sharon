# M1 live run 47 (build b15fef9)

Date: 2026-12-04, 18:47–19:27 local time. Daniel idle (5+ minutes), Codex idle.

## Setup
- Installed build: Copilot.vst3 6,057,984 bytes, dated 12/04 18:22:48 (CI build of b15fef9).
- Cubase 11.0.41: quit with Don't Save, Create Empty, Copilot on Stereo Out.
- Part A ran in one project. Parts B–F ran in a fresh empty project (Audio 01, Audio 02, MIDI 01, all made through Copilot).
- Checks were made in Cubase itself:
  - the synth window (PrintWindow of its preset field);
  - the Inspector;
  - MCU Routing page 4 with NAME/VALUE (Input Gain);
  - the MixConsole insert slots;
  - the Transport menu labels.
- Nothing was saved.

Note on the harness: after the restart Copilot's window opened at a different screen position (2051,307 physical), so my first sends missed the input box. I moved it back to (1435,170). That isn't a Copilot bug.

## A. Presets

| # | State | Request | Copilot answer | Result in Cubase | Log | Verdict |
|---|---|---|---|---|---|---|
| A1 | HALion Sonic SE 01 + Retrologue 01; both windows open (`01 - HALion Sonic SE`, `02 - Retrologue`) | פריסט Tiger Blood | "טענתי ב-Retrologue את הפריסט Tiger Blood." | Retrologue shows **Tiger Blood**; HALion unchanged | `native preset field of "02 - Retrologue"`, `native preset loaded (the field shows another name)`, `native preset "Tiger Blood" → 02 - Retrologue: {"ok":true}` | **PASS** (picked Retrologue, the last opened) |
| A2 | HALion window closed; only `02 - Retrologue` open | פריסט Tiger Blood | "לא מצאתי ב-Retrologue פריסט שמתאים ל-Tiger Blood. ייתכן שהפריסטים שלו נמצאים רק בתוך החלון שלו (כמו ב-Serum)." | The window **stayed open** (fixed). The preset was already Tiger Blood. | `native preset "Tiger Blood" → 02 - Retrologue: {"ok":false,"error":"NOT_LOADED"}` | Window: **PASS**. Answer: **FAIL**, see bug 1 |
| A3 | same | תטען ברטרולוג את Tiger Blood | the same "לא מצאתי…" | **No new track** (fixed); preset already Tiger Blood | `… → 02 - Retrologue: {"ok":false,"error":"NOT_LOADED"}` | No track: **PASS**. Answer: bug 1 |
| A4 | same | תטען ברטרולוג את Init Retrologue 2 | "נוצר ערוץ Retrologue 02 (3 ערוצים)." / "פתחתי Retrologue בערוץ Retrologue 02." | a **new** Retrologue track (`03 - Retrologue`); no preset loaded | `native Add Track …` | **FAIL**, bug 2 |
| A5 | `02 - Retrologue` (Tiger Blood) and `03 - Retrologue` (Init) both open | תטען ברטרולוג את Tiger Blood | "לא מצאתי…" | went to `02 - Retrologue`, which already had Tiger Blood | `NOT_LOADED` | bug 1 (it chose the window that already had the preset) |
| A6 | only `03 - Retrologue` open (Init) | תטען ברטרולוג את Tiger Blood | "טענתי ב-Retrologue את הפריסט Tiger Blood." | `03 - Retrologue` shows **Tiger Blood**; no new track (still 3 tracks) | `{"ok":true}` | **PASS** |

**Bug 1: loading the preset that is already loaded reports a failure.**
- The success check is "the field shows another name". When the field already reads "Tiger Blood", the name doesn't change, so it returns `NOT_LOADED`.
- The user is then told the preset doesn't exist, although it is loaded.
- Suggested fix:
  - If the field already equals the requested name before typing, answer "Tiger Blood כבר טעון ב-Retrologue".
  - Or treat "the field equals the requested name after Enter" as success.

**Bug 2: a preset name containing a synth name is read as "open a synth".**
- "תטען ברטרולוג את Init Retrologue 2" added a Retrologue track.
- The "Retrologue" inside the preset name seems to win over the "תטען ב<synth> את <preset>" form.
- Suggested fix: when the sentence has the form `תטען ב<synth> את <X>`, take X as the preset whatever it contains.

Harness note: the Retrologue preset arrows and Cubase's preset ▲▼ in the plug-in window header didn't react to PostMessage clicks.
- One real click (wrong DPI scale) opened Retrologue's own "Save Retrologue Multi Program" dialog. I closed it (WM_CLOSE) without saving.

## B. MIDI input

| # | Request | Copilot answer | Inspector of MIDI 01 | Verdict |
|---|---|---|---|---|
| B1 | תשנה את הכניסה של ערוץ 3 ל-V49 | "Input של MIDI 01: AllMID → V49." (Mackie Routing) | input **V49** | **PASS** (fixed) |
| B2 | בטל | "ביטלתי: Input של MIDI 01." (Undo של Copilot) | input **All MIDI Inputs** | **PASS** |

The input stuck the first time, so no sniffer trace was needed.

## C. Input gain (Audio 01)
Read back each time on MCU Routing page 4 with NAME/VALUE. The upper row, cell 1 = Audio 01, cell 2 = Audio 02.

| # | Request | Copilot answer | LCD after | Verdict |
|---|---|---|---|---|
| start | | | ` 0.0dB  0.0dB` | |
| C1 | תוריד את הגיין של הכניסה בערוץ 1 ב-4 | "Input Gain של Audio 01: 0.0dB → -3.8dB." | `-3.8dB  0.0dB` | **PASS** (5 steps of 0.75 dB; −3.75 is the nearest step to −4) |
| C2 | … ל-0 | "… -3.8dB → 0.0dB." | ` 0.0dB  0.0dB` | **PASS** (fixed) |
| C3 | … ל--6 | "… 0.0dB → -6.0dB." | `-6.0dB  0.0dB` | **PASS** |
| C4 (restore) | תחזיר את הגיין של הכניסה בערוץ 1 ל-0 | "… -6.0dB → 0.0dB." | ` 0.0dB  0.0dB` | **PASS** |

The MCU was put back on Routing page 1 and PAN mode after each read.

## D. Inserts (Audio 01)

| # | Request | Copilot answer | MixConsole, Audio 01 | Verdict |
|---|---|---|---|---|
| D1 | תוסיף קומפרסור באודיו 1 | "על איזה ערוץ לשים? …" + buttons Audio 01 / Audio 02 / MIDI 01 | nothing | **FAIL**, bug 3 |
| D2 | תוסיף StereoDelay באודיו 1 | the same question | nothing | **FAIL**, bug 3 |
| D3 | תוסיף קומפרסור על Audio 01 | "פתחתי Compressor ב-Insert 1 של Audio 01." | slot 1 **Compressor** | **PASS** |
| D4 | תוסיף StereoDelay על Audio 01 | "פתחתי StereoDelay ב-Insert 2 של Audio 01." | slot 2 **StereoDelay** | **PASS** |
| D5 | תכבה את הקומפרסור באודיו 1 | "Compressor ב-Audio 01: כבוי (Insert 1)." | slot 1: blue fill gone, grey text = **deactivated** (not bypass; a bypassed slot is yellow/orange) | **PASS** (it is deactivate) |
| D6 | בטל | "ביטלתי: Compressor כבוי." | Compressor active again | **PASS** |
| D7 | תעקוף את כל האפקטים באודיו 1 | "באיזה ערוץ? למשל: "תכבה את כל האפקטים בבס"." | unchanged | **FAIL**, bug 3 |
| D8 | בטל | "ביטלתי: StereoDelay ב-Audio 01." | **StereoDelay removed** | see bug 4 |
| D9 | תדליק את הדיליי באודיו 1 | "על איזה ערוץ להדליק? …" + buttons | (no delay any more) | **FAIL**, bug 3 |
| E0 | (StereoDelay re-added with "על Audio 01") | | Compressor + StereoDelay active | |
| E1 | תעקוף את כל האפקטים ב-Audio 01 | "כל האפקטים ב-Audio 01 כבויים: Compressor, StereoDelay." | both slots grey **and** the INSERTS section power circle grey: **deactivated**, not bypassed | works, but "תעקוף" (bypass) does deactivate |
| E2 | בטל | "ביטלתי: 2 אפקטים כבויים ב-Audio 01." | both active again, section circle blue | **PASS** |
| E3 | תדליק את הדיליי ב-Audio 01 (already on) | "על איזה ערוץ להדליק? …" + buttons | unchanged | **FAIL**, bug 5 |

- **Bug 3: "באודיו 1" isn't resolved to Audio 01** in add-insert, bypass-all and switch-on requests. It does work in "תכבה את הקומפרסור באודיו 1" (D5). "על Audio 01" and "ב-Audio 01" work for add and bypass-all.
- **Bug 4: "בטל" after a request that did nothing undoes an older action.** D7 changed nothing, so D8 "בטל" removed the StereoDelay added earlier. The user meant to undo the bypass.
- **Bug 5: "תדליק את הדיליי ב-<channel>" always asks for the channel**, even with "ב-Audio 01". The log has no entry for it (it never reached MCU).
- **Bypass vs deactivate:** both "תכבה את X" and "תעקוף את כל האפקטים" deactivate the slots. Bypassed slots look different (yellow) in Cubase. If "תעקוף" should mean bypass, it isn't doing that.

Log (bypass-all):
```
19:20:21.485 mcu insert Compressor slot 1 on Audio 01 → false: {"ok":true,"before":true,"after":false,"fx":"Compressor"}
19:20:22.189 mcu insert StereoDelay slot 2 on Audio 01 → false: {"ok":true,"before":true,"after":false,"fx":"StereoDelay"}
```

## E. Record modes (Transport menu labels)

| # | Request | Copilot answer | Transport menu | Verdict |
|---|---|---|---|---|
| start | | | `Audio Record Mode:<Keep History>`, `MIDI Record Mode:<New Parts>` | |
| E4 | שכל הקלטה תחליף את הקודמת | "בוצע: Transport ← Audio Record Mode ← Replace." | `Audio Record Mode:<Replace>` | **PASS** |
| E5 | תקליט מידי במצב מרג' | "בוצע: Transport ← MIDI Record Mode ← Merge." | `MIDI Record Mode:<Merge>` | **PASS** |
| E6 | בטל | "ביטלתי: StereoDelay ב-Audio 01." | menus unchanged; **StereoDelay removed** | **FAIL**, bug 6 |
| E7 | בטל | "ביטלתי: Compressor ב-Audio 01." | menus unchanged; **Compressor removed** | **FAIL**, bug 6 |

- **Bug 6: menu commands don't go on Copilot's undo stack.** "בטל" after a menu command silently undoes older actions; here it removed both inserts.
  - Suggested fix: either push menu radio items with their previous value, or answer "אי אפשר לבטל פקודת תפריט" and not pop anything.
- I restored the modes myself: WM_COMMAND 1148 (Keep History) and 1152 (New Parts). Checked in the menu.

## F. Confirm card

- "תמחק טרקים ריקים" → "להריץ ב-Cubase את Project ← Remove Empty Tracks? …" with **להריץ** / **ביטול**.
- One real mouse click on **ביטול**:
  - Button rect, from a screen capture: x 1817–1885, y 980–1018 physical; centre (1850, 999).
  - Copilot's window is at physical (1435,170); DPI 120 (125 %).
  - The click came from a DPI-unaware process at (1480, 799), and GetCursorPos (DPI-aware) then read **(1850, 999)**, so it landed on the button centre.
- Result: both buttons greyed out, and Copilot answered **"לא הרצתי כלום."** All three tracks remain. **PASS.**
- In run 46 the click came from a DPI-aware process and missed by the 1.25 scale. That was a harness error, not a Copilot bug.

## Summary
- **Fixed and confirmed:**
  - preset target with several windows (A1);
  - the window stays open (A2);
  - "תטען ב<synth> את <preset>" adds no track (A3, A6);
  - MIDI input V49 (B1) and its undo;
  - input gain "ל-0" / "ל--6";
  - the confirm card's ביטול.
- **New bugs:**
  1. loading the already-loaded preset says "לא מצאתי";
  2. a preset name containing the synth name adds a track;
  3. "באודיו 1" isn't resolved in add/bypass/switch-on insert requests;
  4. and 6. "בטל" pops older actions when the last request did nothing or was a menu command;
  5. "תדליק את הדיליי ב-…" always asks for the channel.
- **Question:** "תעקוף" deactivates instead of bypassing.

## End state
- Inserts removed, record modes back to Keep History / New Parts, input gain 0.0 dB on both, MIDI 01 input All MIDI Inputs.
- The MCU is in PAN mode, Routing page 1. Nothing was saved.
- Cubase is restarted for run 48.

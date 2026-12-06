# M1 live run 59 (build 468dc49 = ac4d453 + b786627 fixes)

Date: 2026-12-06, about 10:31–11:19 on the Cubase clock. Daniel idle for over an hour; Codex idle.

## Setup
- **Installed:** Copilot.vst3 7,328,768 bytes (CI build of 12/06 10:07). `Copilot.html` is the same as the repo's (same SHA-256).
- **Startup:** cycle.ps1 quit with Don't Save, restarted Cubase, ran Create Empty and loaded Copilot on Stereo Out.
- **Project folders:** the previous empty test folder (בדיקה של AI-01) was recycled automatically, by cleanproj.ps1.
- **Tracks created by Copilot during the run:** Audio 01, Serum_x64 01, FabFilter Twin 3 01 and miniKORG 01.
- **End state:** quit with Don't Save and restarted clean, with Untitled1 and Copilot on Stereo Out. Nothing was saved.
- **Global settings:** not touched, so not re-checked.
- **Dialogs I answered:** three "Discard all changes to …?" questions from Cubase, with Discard (the default). See C, "new bug".

## A. Re-test of the run-58 FAILs

| # | Step | Copilot / log | Cubase | Verdict |
|---|---|---|---|---|
| A1 | "תביא לי קיק" (list left on screen), then "תשים ולהאלה רום על ערוץ 1" | "פתחתי ValhallaRoom ב-Insert 1 של Audio 01." Log: `native insert ValhallaRoom → slot 1`. | ValhallaRoom in Insert 1. No sample imported. | **REAL-OK** |
| A2a | "תעלה את ה-Decay בוולהאלה ל-3" | **"לא מצאתי DC1A3 ב-Audio 01."** No parameter read in the log. | Unchanged. | **FAIL**. Cause: **DC1A3 is an installed plug-in** (`DC1A3.vst3`), and "ה-Decay" fuzzy-matches its name. The plug-in-name match should not win over a parameter of the plug-in named next ("בוולהאלה"). |
| A2b | "תעלה את Decay בוולהאלה ל-3" (no article) | "decay 2.00 s → 2.79 s" | Editor DECAY **2.79 s** | **FAIL**: same as run 58. "Approach the goal tick by tick" did not get closer than 2.79. |
| A2c | "תוריד את הדיקיי בוולהאלה" | "decay 2.79 s → 2.00 s" | Editor 2.00 s | **REAL-OK** (Hebrew name, one step) |
| A2u | "בטל" ×2 | "ביטלתי: decay ב-ValhallaRoom." ×2 | Editor 2.00 s, 10.0 ms | **REAL-OK** |
| A3 | "תעלה את ה-lateMod בוולהאלה" | "ב-ValhallaRoom יש 2 הגדרות בשם lateMod. איזו?" with chips lateMod 1 (0.50 H), lateMod 2 (0.50) and ביטול. | — | **REAL-OK** |
| A3b | Picked lateMod 2 | Red: "lateMod 0.50 → 1.00", then "לא הגיע בדיוק לערך שביקשת". | Editor **Mod Depth 0.50 → 1.00** (the maximum) | **PARTIAL**: the right parameter (#2 = Mod Depth). But a plain "raise" jumped to the maximum, and the "didn't reach the value you asked" note is wrong, because no value was asked. |
| A3u | "בטל" | "ביטלתי: lateMod ב-ValhallaRoom." | Mod Depth 0.50 | **REAL-OK** |
| A4 | "תסגור את החלון של הוולהאלה" | "סגרתי את החלון של ValhallaRoom ב-Audio 01." (אומת) | Editor closed. No Cloner mentioned. | **REAL-OK** |
| A5a | "תפתח את ההגדרות של ערוץ 1" | "פתחתי את Channel Settings של Audio 01." | Watcher: only "Channel Settings : Audio 01 [stereo]". **No Add Track.** | **REAL-OK** |
| A5b | "תפתח את ה-Channel Settings של Audio 01" | same | same, no new track | **REAL-OK** |
| A6a | Serum track ("תוסיף טרק סינת' עם סרום"), then "מה אפשר לשנות בסרום?" | "קורא את ההגדרות של Serum_x64 01…" (with the note that the first time takes about half a second per 8 parameters), then **"ב-Serum_x64 01 אפשר לשנות 317 הגדרות (הנה 60 הראשונות)"**. Log: `params instrument Serum_x64 01: 317 parameters` at 10:41:27.920, sent at 10:41:11.689, so **16.2 s**. | The list starts with the 8 QCs (MasterV, A Vol, A Pan, AOctave, A Semi, A Fine, AUnison, AUniDet), then Serum's own parameters (AUniBle, A Warp, … Env3Sus). | **REAL-OK**. Small: "MasterV · 70%(-9" and "B Vol · 75%(-5": the value text is cut. |
| A6b | "תעלה את הפורטמנטו בסרום" | "PortTim ב-Serum_x64 01: 0 → 2." Instrument page via Mackie. | The PORTA knob moved (55 px changed in the knob area). | **REAL-OK** |
| A6bu | "בטל" | "ביטלתי: PortTim ב-Serum_x64 01." | Knob back | **REAL-OK** |
| A6c | "תעלה את היוניסון ב-Serum_x64 01" | "AUnison: 1 → 2." | Serum OSC A UNISON **2** | **REAL-OK** |
| A6cu | "בטל" | "ביטלתי: AUnison…" | UNISON 1 | **REAL-OK** |
| A6d | "תעלה את הדיטיון ב-Serum_x64 01" | "AUniDet: 0.25 → 0.32." Log: `mcu quick control דיטיון Seru01 … knob 8`. | Detune knob one step up. **Not 1.00.** | **REAL-OK** |
| A6du | "בטל" | "ביטלתי: AUniDet…", 0.32 → 0.25 | back | **REAL-OK** |
| A6e | Second parameter: "תעלה את FilReso בסרום" | "FilReso: 10 → 16." Log: the QC try failed with NO_PARAM at 10:45:14.696, then `params … FilReso (page 7, 7)` → ok at 10:45:17.075, so **3.1 s** after the request (13.97). | Serum RES knob moved. | **REAL-OK**, fast (cached position) |
| A6eu | "בטל" | "ביטלתי: FilReso…" | back | OK |
| A7 | "תוריד את ערוץ 1 ל-500" | "500 לא נראה כמו ווליום (הפיידר זז בין −∞ ל-+6 dB), אז לא שיניתי כלום…" | No change. | **REAL-OK** |

## B. Small items

| Item | Result | Verdict |
|---|---|---|
| "לערוץ המסומן" | The search reply now reads "ייבוא מכניס לערוץ המסומן". An actual import reply was not exercised this run. | OK (wording) |
| Ranking | "תביא לי קיק": 1,237 matches. The top 8 are all one-shots with sizes shown (KIK.wav 2.2 MB, kick.wav 120 KB, …). No 90 MB stems. | **REAL-OK** |
| Forget a folder | "תשכח את התיקייה C:\Users\…\Desktop\kick\kick" → "הסרתי מהחיפוש את … הקבצים עצמם לא נגעו." Then "תביא לי סאמפל apexpsy" → "לא מצאתי סאונד שמתאים ל-apexpsy (חיפשתי ב-3819 קבצים)", in the 2 default roots only. | **REAL-OK** (the folder Daniel's test added is gone) |
| Hint under ValhallaRoom | "(למשל "תעלה את ה-mix ב-ValhallaRoom")": a real parameter. | **REAL-OK** |

## C. Coverage: plug-ins Copilot had not seen

Insert effects went on Audio 01, and instruments on new instrument tracks.

| Plug-in | Add | English name | Hebrew-sound name | Remove |
|---|---|---|---|---|
| FabFilter Pro-Q 3 | "תוסיף FabFilter Pro-Q 3 לערוץ 1" → Insert 2 ✔ | "Output Gain בפרו-קיו" → OutputL 0.00 → +2.83 dB ✔ (undone) | "הגיין בפרו-קיו" → OutputL +2.83 ✔ (undone) | **"תוריד את הפרו-קיו מערוץ 1" → asked which parameter (Band1En/Band1Us) ✘. "תוריד את Pro-Q 3 מערוץ 1" → lowered OutputL by 2.84 dB instead of removing ✘** (undone). "תסיר את Pro-Q 3 מערוץ 1" removed it ✔, plus the Discard dialog. |
| FabFilter Pro-C 2 | Insert 3 ✔ | **"Threshold בפרו-סי" → "על איזה ערוץ להגביר?" ✘.** "Threshold ב-Pro-C 2" → −18.00 → −16.11 ✔ | **"הרטיו בפרו-סי" → asks for a channel ✘.** "הרטיו ב-Pro-C 2" → Ratio 4.00:1 → 6.05:1 ✔ | **"תוריד את הפרו-סי מערוץ 1" → "לא מצאתי Fresh Air ב-Audio 01" ✘**. It was removed by undoing its insert, plus the Discard dialog. |
| FabFilter Saturn 2 | Insert 2 ✔ | **"Drive ב-Saturn 2" → asks for a channel ✘** | **"המיקס בסאטורן" → asks for a channel ✘** | (it went away when an undo of mine took back its insert) |
| FabFilter Timeless 3 | Insert 2 ✔ | **"Feedback ב-Timeless 3" → "לא הצלחתי לקרוא את ההגדרות של Timeless 3 (אין פרמטרים בתצוגה)" ✘** | "הפידבק בטיימלס" → same message (the plug-in was recognised, but no parameters) | "תסיר את Timeless 3 מערוץ 1" ✔ |
| Fresh Air | Insert 2 ✔ | "High Air ב-Fresh Air" → "איזו הגדרה של Fresh Air לשנות?" with Mid Air / HighAir / Trim: **partial** ("High Air" with a space ≠ "HighAir") | **"הטרים בפרש אייר" → "לא מצאתי Tremolo ב-Audio 01" ✘** | "תסיר את Fresh Air מערוץ 1" ✔ |
| bx_opto | Insert 2 ✔ | "Gain ב-bx_opto" → "Out 0 → 1": **questionable** (it moved Out, not a gain) (undone) | **"הקומפרשן באופטו" → asks for a channel ✘** | "תסיר את bx_opto מערוץ 1" ✔, plus the Discard dialog |
| FabFilter Twin 3 (instrument) | **"תוסיף טרק סינת' עם FabFilter Twin 3" → "לא מצאתי אינסטרומנט בשם "טרק fabfilter twin 3""** with chips. Choosing FabFilter Twin 3 created "FabFilter Twin 3 01" ✔ | **"Cutoff ב-Twin 3" → "אין פרמטרים בתצוגה" ✘** | "הרזוננס בטווין" → same (plug-in recognised) | went with the cycle |
| miniKORG (instrument) | **Same "טרק minikorg" problem**; the chip worked ✔ | **"Cutoff ב-miniKORG" → "לא מצאתי הגדרה כזו ב-miniKORG 01 (יש בו 148)" ✘** (no such Mackie name in the list). "Detune ב-miniKORG 01" → 0 → 8 ✔ | **"הרזוננס במיני קורג" → asks for a channel ✘.** "הספרד ב-miniKORG 01" → Spread 0 → 8 ✔ | went with the cycle |

### What C shows
1. **New bug: removing some plug-ins raises a Cubase modal that Copilot doesn't handle.**
   - The modal reads "Discard all changes to "Audio 01 - <plug-in>"?" with Discard / Keep and "Please, don't ask again".
   - It came up for **Pro-C 2** (undo of its insert), **Pro-Q 3** (remove) and **bx_opto** (remove), after the plug-in's parameters had been changed through Copilot.
   - Copilot still replies "הסרתי…" / "ביטלתי…", but the plug-in stays until the dialog is answered. Every later request is blocked, because Copilot can't get the focus back.
   - I answered Discard each time.
2. **"תוריד את <plug-in> מערוץ N" is read as "lower a parameter of the plug-in"**, not "remove". Pro-Q 3 lost 2.84 dB of output; "תסיר" works. In run 58, "תוריד את הקומפרסור מערוץ 1" removed the plug-in.
3. **Hebrew-letter plug-in nicknames:**
   - These work: "פרו-קיו", "טיימלס", "טווין", "וולהאלה".
   - These fail: "פרו-סי" (it matched Fresh Air), "סאטורן", "אופטו", "מיני קורג" and "פרש אייר" (it matched Tremolo from "הטרים").
   - When the nickname fails, a parameter request falls back to "which channel?".
4. **Exact Latin plug-in names with "ב-" work** for the parameters (Pro-C 2, miniKORG 01).
   - Exception: "ב-Saturn 2" still asked for a channel.
   - Exception: Timeless 3 and Twin 3 show **no parameters over Mackie** ("אין פרמטרים בתצוגה"). It may be how these plug-ins expose parameters to Cubase's remote. Not investigated.
5. **"תוסיף טרק סינת' עם <Latin name>" keeps the word "טרק"** in the instrument search, so Copilot asks which synth. The same sentence with "סרום" works.
6. **"בטל" after a request that changed nothing undoes the previous real action.** That is how undo works, but it bit me twice: it took back Saturn 2's insert, and it took back Pro-Q 3's removal (re-inserting it). Saying "nothing to undo for the last request" would be safer.

## FAIL list for the fixer
1. A2a: "ה-Decay" → the DC1A3 plug-in. A plug-in name inside the parameter slot should not win over the plug-in named after "ב".
2. A2b: Decay to 3 still lands at 2.79.
3. A3b: a plain "raise" of lateMod 2 jumped 0.50 → 1.00, with a wrong "didn't reach the value you asked" note.
4. C, new: the "Discard all changes to …?" modal on remove/undo of a plug-in whose parameters Copilot changed. Copilot should answer it (Discard) or wait for it, and should not report done while it is open.
5. C: "תוריד את X מערוץ N" lowers a parameter instead of removing.
6. C: the Hebrew nicknames פרו-סי, סאטורן, אופטו, מיני קורג and פרש אייר, and "Saturn 2", are not resolved, and "הטרים" → Tremolo.
7. C: "High Air" vs "HighAir": ignore spaces when matching parameter names.
8. C: "טרק סינת' עם <Latin name>" searches for "טרק <name>".
9. C: miniKORG has no "Cutoff" name (cutoff exists only as an Ext.Mod target), so a synonym map from cutoff/resonance to the plug-in's own names would help. Timeless 3 and Twin 3 expose no parameters.
10. Small: value text cut in the parameter chips ("70%(-9").

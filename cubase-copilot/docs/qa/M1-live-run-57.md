# M1 live run 57 (build a19eac7, contains 104e6fd)

Date: 2026-12-05, about 05:53–06:01 on the Cubase clock. Daniel idle (3813 s of no input before start), Codex idle.

## Setup
- Installed build: Copilot.vst3 6,128,128 bytes, 12/05 05:32:10, the CI build a19eac7.
- Cubase restarted with Don't Save, Create Empty, Copilot on Stereo Out. Project window maximized (client 3440×1389, s = 1.0).
- Nothing was saved.
- At startup Cubase showed an info box: "The following plug-ins have been added to the Blocklist". It listed DLLs from `C:\Program Files (x86)\Microsoft\Copilot\Application\…`, i.e. **Microsoft's** Copilot app, not ours. I closed it with Escape. Unrelated to our plugin.

## 1. Cycle Follows Range Selection (B3 again)
- Preferences opens at **890×979** physical, the same size that run 56 refused.

| Step | Copilot | Preferences ▸ Editing, checked by me (opened with Edit ▸ Preferences, then Cancel) | Verdict |
|---|---|---|---|
| start | — | Cycle Follows Range Selection **off** | — |
| תעשה שהלופ יעקוב אחרי בחירת הטווח | "Cycle Follows Range Selection: מסומן." (Editing ← Preferences · אומת בתיבת הסימון). Preferences was closed afterwards. | **ticked** | **PASS** |
| בטל | "Cycle Follows Range Selection: לא מסומן." + "ביטלתי: Cycle Follows Range Selection." | **unticked** | **PASS** |

## 2. Automation Follows Events
- **Before:** ticked (on) on Daniel's Preferences.

| Step | Copilot | Preferences | Verdict |
|---|---|---|---|
| שהאוטומציה תזוז עם הקליפים | "Automation Follows Events כבר מסומן." (נקרא מתיבת הסימון ב-Preferences) | still ticked | **PASS** |
| שהאוטומציה **לא** תזוז עם הקליפים | "Automation Follows Events כבר מסומן." | still ticked, unchanged | **FAIL**: the negation "לא" is ignored; it should untick |
| תכבה את Automation Follows Events | "Automation Follows Events: לא מסומן." (אומת בתיבת הסימון) | **unticked** | **PASS** |
| בטל | "Automation Follows Events: מסומן." + "ביטלתי: Automation Follows Events." | **ticked** again | **PASS** |

- **After:** ticked, as before.
- The fix: a "לא" before the verb ("שהאוטומציה לא תזוז", "שהלופ לא יעקוב") should mean want = off. The same probably applies to Cycle Follows.

## 3. Signature with the cursor at bar 5
- I moved the cursor by double-clicking the transport cursor-position field, typing `5.1.1.0` and pressing Enter.
- Request: "תשנה את המשקל ל-3/4 מתיבה 5".
- Copilot: "המשקל: 4/4 → 3/4. את המשקל מתיבה מסוימת שמים בטרק משקל (Project ← Add Track ← Signature); השדה בסרגל משנה את המשקל שלפני הסמן." The subtitle: "אומת בשדה המשקל של Cubase · השדה משנה את המשקל האחרון שלפני הסמן; בלי טרק משקל, זה המשקל של כל הפרויקט".
- Cubase: field 3/4, cursor now reads 6.2.1.0, so the whole project is in 3/4 from bar 1, as the answer now says.
- **PASS:** the wording is accurate and points to the Signature track.
- בטל → "ביטלתי: משקל 3/4.", field 4/4, cursor 5.1.1.0. **PASS**

## 4. Narrow window (client 1840)
- I un-maximized the project window and dragged its left edge. Window 1858×949, **client 1840×940**. The signature was visible in the bar (PrintWindow of the project window).
- "תשנה את המשקל ל-7/8" → "המשקל: 4/4 → 7/8." The field shows **7/8** (cursor now 5.5.1.0). **PASS**
- בטל → field 4/4. **PASS**
- Then I maximized the window again.

## End state
- Preferences: Cycle Follows Range Selection off and Automation Follows Events on, both as at the start and both checked in Preferences.
- Signature 4/4.
- Pre/post-roll weren't touched in this run.
- The final restart: Daniel started using the PC while Cubase was restarting. I paused until he had been idle for 5 minutes. Then I opened File ▸ New Project, chose Create Empty in the Hub, and loaded Copilot on Stereo Out again.
- Checked after the restart: **Use Pre-roll off, Use Post-roll off** (real Transport menu), **metronome on**, Cycle Follows off, Automation Follows Events on. Project window maximized.
- My tooling: during the paused restart, my Transport-menu check clicked at the top of the screen while the Claude desktop app was in front. That click only reached that app; nothing in Cubase was touched. Next time the helper should check that Cubase is in front before it clicks.

## Summary
- **Pass:**
  - Cycle Follows ticked and unticked, verified in Preferences, at the remembered 890×979 size;
  - Automation Follows Events "כבר מסומן", explicit "תכבה" and בטל;
  - the new signature wording with the cursor at bar 5;
  - 7/8 at client width 1840.
- **Fail:**
  - "שהאוטומציה לא תזוז עם הקליפים" ignores "לא" and answers "כבר מסומן".


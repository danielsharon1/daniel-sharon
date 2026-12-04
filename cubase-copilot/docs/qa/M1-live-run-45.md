# M1 live run 45: build 71d0b06 (Preferences ▸ Editing checkboxes, link ping)

Date: 2026-12-04, about 13:00–13:20 local time. Daniel idle (about 32 minutes); Codex idle. Quit with Don't Save, installed 71d0b06 (Copilot.vst3 6,022,144 bytes), restarted, Create Empty, Copilot on Stereo Out. Nothing saved. The Preferences checkboxes were checked by hand after every step: PrintWindow, 10×10 average at client (350,143) for "Display Warning before Deleting Non-Empty Tracks" and (350,468) for "Automation Follows Events". Checked = 97,104,108; unchecked = 0,0,0.

## 1. Lost link

| Step | Answer | Log | Verdict |
|---|---|---|---|
| (Audio 01 created, then 12 s of silence, then loopMIDI killed) תשתיק את הקיק | **"אין חיבור ל-Cubase דרך Mackie Control. אם loopMIDI פועל בלי פורטים (קורה אחרי הפעלה מחדש של המחשב), צריך לסגור ולפתוח אותו, ואז להפעיל מחדש את Cubase."** | sent 13:05:06.367 → `13:05:06.498 # no answer from Cubase before a command: link lost` (**0.13 s**) | **OK (fixed)** |
| (restore) | loopMIDI restarted, Cubase restarted (Don't Save) → "אין עדיין ערוצים בפרויקט…", connected | — | OK |

## 2. Preferences ▸ Editing checkboxes

| # | Step | Answer (verbatim) | Hand check | Log | Verdict |
|---|---|---|---|---|---|
| a | (Preferences left on the **Transport** page and cancelled) שלא ישאל אותי כשמוחקים טרק | **"Display Warning before Deleting Non-Empty Tracks: לא מסומן."** (Preferences ← Editing · אומת בתיבת הסימון) | Preferences open → Editing; box **unchecked** (0,0,0), saved with OK. Automation Follows Events still checked | `menu Edit > Preferences... (id 297)`, `settings Preferences Editing boxes: [true,true,false,false,false,false,false,false,false,true]` | **OK**, about 1 s (the window was in front 13:11:46.5 → 13:11:47.5) |
| b | (same again) | **"Display Warning before Deleting Non-Empty Tracks כבר לא מסומן."** (נקרא מתיבת הסימון ב-Preferences) | still unchecked; the window opened briefly only to read, nothing clicked | `boxes: [true,false,false,…,true]` | **OK** |
| c | בטל | "Display Warning before Deleting Non-Empty Tracks: מסומן." / "ביטלתי: Display Warning before Deleting Non-Empty Tracks." | box **checked** again (97,104,108) | `boxes: [true,false,…]` before the click | **OK** |
| d | שהאוטומציה תזוז עם הקליפים | **"אוטומציה עוד לא נתמך. שמרתי את הבקשה, ונלמד אותה בהמשך."** | Preferences not opened; Automation Follows Events still checked | — | **FAIL (routing)**: the word "אוטומציה" goes to the automation intent. Same with "תסמן Automation Follows Events". Nothing changed. |
| e | (tree made to open scrolled: selected "Video" at the bottom, Cancel; Preferences then reopens on Video with "Folders/MIDI" at the top of the tree) שלא ישאל אותי כשמוחקים טרק | **"פתחתי את Preferences, אבל לא הצלחתי לוודא שהדף Editing מוצג (ייתכן שרשימת הדפים גלולה). אפשר ללחוץ על Editing ולסמן בעצמך: Display Warning before Deleting Non-Empty Tracks."** | Copilot's click at (80,36) landed on **Event Display ▸ MIDI** (a page switch only); **no checkbox clicked**; the Display Warning box was still checked. **Preferences was left open**, and I closed it with Cancel. | `boxes: [true,true,true,null,…]` (read on the wrong page, then refused) | **OK**: it stopped safely. Minor: it leaves the dialog open on another page instead of pressing Cancel. Fine if that's meant as a hand-off to the user, but then the page should be Editing, or the dialog should be closed. |

Notes:
- Scrolling the tree by hand does **not** persist: after Cancel, Preferences reopens scrolled to show the selected page. So the "scrolled tree" case comes from the last selected page being low in the list, as with Video above.
- A click right after the dialog opens can be lost. My first hand click on "Transport" right after opening didn't switch the page; the second one, after 1 s, did. Copilot's 2a click worked, so its delay seems to be enough.
- **Restored:** opened Preferences, scrolled the tree to the top, clicked Editing, Cancel. It now opens on Editing with the tree at the top. Display Warning ✓ and Automation Follows Events ✓, both as before.

## Summary
- **Fixed / OK:**
  - The lost link is detected within 0.13 s and the message is clear.
  - The Editing checkbox is set, read, "already", and undone, all verified by hand.
  - It refuses safely when the page can't be confirmed.
- **Open:**
  1. "שהאוטומציה תזוז עם הקליפים" / "Automation Follows Events" goes to the automation intent instead of the Editing checkbox.
  2. On a page-verify failure, Preferences is left open on a different page; better to Cancel, or to leave it on Editing for the user.

## End state
Quit with Don't Save, restarted on an empty unsaved project, Copilot connected on Stereo Out on the chat. Click ON, tempo 120, Tempo Track ON. Preferences as before (opens on Editing at the top; both boxes checked). loopMIDI running.

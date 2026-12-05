# M1 live run 54 (build 61e5bb5 = 57988f9)

Date: 2026-12-05, about 02:00–02:25 on the Cubase clock. Daniel idle (2368 s of no input before start), Codex idle.

## Setup
- Installed build: Copilot.vst3 6,115,840 bytes, 12/05 01:42:02, the CI build 61e5bb5.
- Cubase restarted with Don't Save, Create Empty, Copilot on Stereo Out.
- Nothing was saved.
- At the end, Cubase was restarted with Don't Save again, and the Transport Panel that P51 had opened was closed.

## A. New menu routes

| # | Request | Copilot | Cubase | Verdict |
|---|---|---|---|---|
| A1 | תוסיף טרק מפריסט | "פתחתי את Project ← Add Track ← Using Track Preset. ההגדרות בחלון הזה נבחרות בו." | window **Choose Track Preset** opened; closed with Escape, nothing added | **PASS** |
| A2 | תפתח קולות הרמוניה | "שלחתי ל-Cubase: Audio ← Generate Harmony Voices. לא ראיתי חלון חדש נפתח; ייתכן שהוא כבר פתוח או שהפקודה לא זמינה עכשיו." | no window. Audio menu: **Generate Harmony Voices... greyed** (no audio event in the project) | route right, answer vague (see notes) |
| A3 | תפעיל פרי רול ×2, then בטל | 1st and 2nd: "החלפתי מצב: Transport ← Pre-roll & Post-roll ← Use Pre-roll." בטל: "ביטלתי: Use Pre-roll." | Use Pre-roll: off (start) → **on** → **off** → **on** | menu route works; **"תפעיל" toggles blindly** (the 2nd one turned it off) |
| A4 | תפעיל פוסט רול ×2, then בטל | the same wording with Use Post-roll | Use Post-roll: on → (off) → **on** after בטל. The middle state capture missed (my menu click opened Scores; only greyed items were hovered) | same as A3 |
| A5 | תציג את כל האוטומציות, then תסתיר אוטומציה | "בוצע: Project ← Track Folding ← Show All Used Automation." / "…← Hide All Automation." | no lanes appeared or disappeared: Audio 01 had no used automation | route **PASS**; visible effect not testable without automation data |
| A6 | **תחפש לופים** | **"ה-Cycle (לופ): דלוק."** | **Cycle turned ON**, no MediaBay. "בטל" turned it off. | **FAIL** |
| A6b | תפתח את המדיה ביי | "בוצע: Media ← MediaBay." | **MediaBay** opened; closed | **PASS** |
| A6c | **תחפש לופ של תופים** | **"ה-Cycle (לופ): דלוק."** | **Cycle ON** again; "בטל" off | **FAIL** |
| A7 | תחשב היטפוינטים | — | **skipped**: no audio event (an empty project, nothing to import safely) | — |

**Notes:**
- **"תחפש לופים" (A6):** "לופ" is caught by the Cycle intent before the MediaBay route. Any "תחפש/תמצא … לופ…" should go to MediaBay. The Cycle intent should need a verb like תדליק/תכבה/תפעיל with "לופ" and no "תחפש".
- **Blind toggles (A3, A4):**
  - "תפעיל" (turn on) flips the state. On an already-on item it turns it off, and the answer "החלפתי מצב" doesn't say which way.
  - The checkmark can be read: the hidden menu window's HMENU (`SmtgMain MenuWindowClass`) carries MF_CHECKED for Use Pre-roll/Post-roll (I saw it in the Transport menu).
  - Suggestion: read it before acting. Do nothing when it already matches ("כבר דלוק"), and report the new state after.
- **A2:** when the item is greyed, the answer could say why: "צריך לבחור אירוע אודיו קודם". The enabled state is readable from the same HMENU (MF_GRAYED).

## B. Guided answers (📖)

| # | Request | Copilot | Accurate in 11.0.41? |
|---|---|---|---|
| B1 | תסתיר את שורת המידע | "את זה Copilot עוד לא עושה לבד. ב-Cubase זה כאן: Project window toolbar ← Set up Window Layout." (from "מפת היכולות של Cubase 11") | **Yes.** I opened the Set up Window Layout button (project toolbar, top right). It has an **Info Line** checkbox, next to Status Line, Overview, Lower Zone and Transport Bar. |
| B2 | תציג טאבים לגיטרה | "שלחתי ל-Cubase: Scores ← Settings. לא ראיתי חלון חדש נפתח; … ההגדרה נמצאת ב: Score Settings ← Staff ← Tablature. את הערך בוחרים שם (את החלונות האלה Copilot עוד לא יודע למלא לבד)." | The route (Score Settings ▸ Staff ▸ Tablature) is right. But it **sent a menu command** rather than a pure 📖 answer. Scores ▸ Settings needs an open Score Editor, so nothing opened. |
| B3a | תשנה את השמירה האוטומטית לכל 5 דקות | "את זה עוד לא למדתי. שמרתי את הבקשה…" + suggestions | **no guided answer.** Real route: Edit ▸ Preferences ▸ General ▸ Auto Save / Auto Save Interval |
| B3b | תעשה שהלופ יעקוב אחרי בחירת הטווח | **"ה-Cycle (לופ): דלוק."** (Cycle turned ON; undone) | **wrong action.** Real route: Preferences ▸ Editing ▸ Cycle Follows Range Selection |
| B3c | תפעיל בהעדפות את Cycle Follows Range Selection | **"ה-Cycle (לופ): דלוק."** (Cycle ON again; turned off with "תכבה את הלופ") | **wrong action**, even with "בהעדפות" and the exact English name |
| B3d | תכבה בהעדפות את השמירה האוטומטית | "את זה עוד לא למדתי…" | no guided answer |
| B3e | תפעיל בהעדפות את Solo Defeat | "על איזה ערוץ לעשות סולו?" with an Audio 01 button (not clicked) | **wrong intent** (solo). Solo Defeat is a per-channel button, not a preference, so this one was my bad pick. Still, "בהעדפות" should steer away from mixer actions. |
| B3f | איפה בהעדפות מגדירים את מספר צעדי הביטול? | "את זה עוד לא למדתי…" | no guided answer. Real route: Preferences ▸ General ▸ Maximum Undo Steps (I didn't open Preferences to check the exact label) |
| B3g | תשנה את צבע הרקע של חלון הפרויקט | **"בוצע: Project ← Colorize."** The Colorize dialog opened; closed without applying | **wrong route.** Track colors aren't the background; the route is Preferences ▸ User Interface ▸ Custom Colors / Work Area |

**Also noticed:**
- After B3d ("לא למדתי"), "בטל" asked: "הבקשה האחרונה ("תכבה בהעדפות את השמירה האוטומטית") לא שינתה משהו… לבטל את הפעולה שלפניה: ה-Cycle (לופ)?" with לבטל אותה / לא. That's correct behavior. I left it unanswered.

**So:**
- The 📖 map works where it has an entry (B1).
- Preferences requests either fall to "לא למדתי" or are grabbed by a wrong intent: "לופ" → Cycle, "סולו" → Solo, "צבע" → Colorize.
- "בהעדפות" / "Preferences" in the text should route to the guided answer, or at least block the mixer and transport intents.

## C. P51: time signature through a key command

1. **Binding:** the hidden menu has **Transport ▸ Transport Commands ▸ "Enter Time Signature" [Shift+C]** (id 1081), so Shift+C is bound to it. Related bindings: Enter Tempo [Shift+T], Enter Project Cursor Position [Shift+P].
2. **The key press:** Project window focused (foreground confirmed: `Cubase Pro Project - Untitled1`). I pressed Shift+C as real keystrokes.
   - **Nothing visible happened.** The transport-bar signature field `4/4` didn't enter edit mode, no popup appeared, and focus stayed on the project window.
3. **Typing "7/8" and Enter:** the keys went to key commands.
   - `8` selected the **Draw tool**.
   - `7` (the Mute tool) was overwritten by `8`.
   - One of the keys (probably `/`) switched the transport time displays from seconds (`0:00:00.000`) to bars (`1. 1. 1. 0`).
   - **Enter is bound to Start** (playback). The transport didn't actually run, as the position stayed 1.1.1.0.
   - **The signature stayed 4/4.**
4. **Clean-up:** I pressed `1` to get the Object Selection tool back. There was no signature change, so no Ctrl+Z was needed.
5. **With the Transport Panel open (F2), Shift+C again:** still no visible edit field in either the panel or the bar. I didn't type again.

**Conclusion:**
- In 11.0.41, with this setup, "Enter Time Signature" via Shift+C gives no input field that keyboard text reaches.
- Typed text goes to key commands, and Enter is Start, so a "Shift+C, type, Enter" approach is risky.
- Not tried: double-clicking the transport-bar signature field, the Signature Track, Project ▸ Project Setup. Those are the next probes if you want a route.

## Summary
- **Pass:**
  - Track Preset dialog;
  - MediaBay by name;
  - Show All Used / Hide All Automation routes;
  - pre/post-roll menu commands;
  - 📖 Info Line route (verified in Cubase);
  - the undo question after a "לא למדתי".
- **Fail or needs work:**
  - "תחפש לופים" / "תחפש לופ של תופים" turn **Cycle on** instead of opening MediaBay;
  - "תפעיל" pre/post-roll toggles blindly (the checkmark is readable);
  - Preferences requests have no 📖 entries and are often grabbed by wrong intents (Cycle, Solo, Colorize);
  - "תציג טאבים לגיטרה" sends a menu command that can't work without a Score Editor;
  - the Harmony Voices answer doesn't say the item is greyed.
- **P51:** Shift+C = Enter Time Signature, but no input field takes typed text. Typing triggers tool and transport key commands, and Enter = Start.

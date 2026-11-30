# M1 live run 28: smoke check of 0.7.0 (build 836800c, release dd00223)

Date: 2026-12-01, about 01:15–01:30 local time (log clock 23:17–23:27 UTC). Codex processes are present but idle. Quit with Don't Save, installed 836800c (moduleinfo **0.7.0**, Copilot.vst3 5,814,272 bytes) plus Copilot.html, restarted (eLicenser OK, PACE popup closed), Create Empty, Copilot on Stereo Out (1435,170 – 2003,1207). Rules as before.

| Request | Answer (verbatim) | Verdict |
|---|---|---|
| תפתח ריוורב | "נוצר ערוץ FX 1-RoomWorks (1 ערוצים)." / "פתחתי RoomWorks בערוץ האפקט FX 1-RoomWorks." | OK |
| אילו ערוצים יש? | "1 ערוצים: 1. FX 1-RoomWorks" | OK |
| תמחק את ערוץ 1 | "**למחוק את FX 1-RoomWorks?** אפשר לבטל עם "בטל"." [מחיקה] [ביטול] → ביטול → "לא מחקתי כלום." | **OK (full name now)** |
| בטל | "ביטלתי: הוספת ערוץ." | OK; the FX channel was removed |

End state: Cubase on an empty, unsaved Untitled1 (Stereo Out has Copilot only), no plug-in editors open, the Copilot window open on the chat tab. Nothing further was sent to Cubase.

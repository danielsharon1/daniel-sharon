# M1 teach list (2026-12-05): Daniel's failed requests

Source: `%APPDATA%\CubaseCopilot\requests-to-teach.jsonl` on Daniel's PC, read on 2026-12-04 at 16:44 local time.
- The file has **33 lines** in all, so this is the whole file, not the last 60.
- No line contains a file path or personal info, so nothing was skipped.
- Times are UTC (local time = UTC+2).

**Origin column:**
- "QA (mine)" marks lines I sent myself during live runs. They aren't Daniel's phrasings:
  - "1" and "פ" came from my helper bug in run 42.
  - The two automation lines came from run 45.
- "?" means a test-style phrase whose sender I can't confirm (e.g. "בלבלבל"). It may be a QA run or Daniel testing.
- Every other line is Daniel's.

| # | at (UTC) | text (verbatim) | reason | origin |
|---|---|---|---|---|
| 1 | 2026-11-30 10:24 | תכין לי קפה | not-understood | ? (joke/test) |
| 2 | 2026-11-30 19:07 | תפתח סינת ויטל | unknown-instrument | Daniel (Vital synth) |
| 3 | 2026-11-30 19:07 | תפתח סינת בלבלבל | unknown-instrument | ? |
| 4 | 2026-11-30 19:38 | תפתח גרופ | not-understood | Daniel ("group" channel) |
| 5 | 2026-11-30 19:54 | תשים קוואדרפאז על ערוץ 1 | not-understood | Daniel (Quadrafuzz) |
| 6 | 2026-11-30 19:55 | תשים בלבלבל על ערוץ 1 | not-understood | ? |
| 7 | 2026-11-30 20:38 | תשים קוואדרפאז על ערוץ 3 | unknown-effect | Daniel |
| 8 | 2026-11-30 20:40 | תשים בלבלבל על ערוץ 3 | unknown-effect | ? |
| 9 | 2026-11-30 21:23 | תשים קוואדרפאז על ערוץ 1 | unknown-effect | Daniel |
| 10 | 2026-11-30 23:00 | תוריד את הקומפרסור מערוץ 1 | remove-effect | Daniel |
| 11 | 2026-12-01 06:12 | FabFilter Twin 3 01 | not-understood | Daniel (answer to a question?) |
| 12 | 2026-12-01 06:13 | **תטען בו תופים** | not-understood | **Daniel: preset request** ("load drums in it", right after Twin 3) |
| 13 | 2026-12-01 06:14 | תמחק את הלימיטר | not-understood | Daniel |
| 14 | 2026-12-01 06:15 | רשמתי להוריד/למחוק לא לשים חדש | not-understood | Daniel (complaint: he asked to remove, not add) |
| 15 | 2026-12-01 06:16 | זה לא מה שביקשתי | not-understood | Daniel (complaint) |
| 16 | 2026-12-01 08:18 | Audio 01 | not-understood | Daniel (answer to a question?) |
| 17 | 2026-12-01 09:09 | הוא נפתח על אינפוט 2 ? | not-understood | Daniel (follow-up question) |
| 18 | 2026-12-01 09:09 | תכבה את המטרונום | not-understood | Daniel |
| 19 | 2026-12-01 09:09 | התכוונתי להגביר את הbpm לא ערוץ ספציפי | not-understood | Daniel (correction) |
| 20 | 2026-12-01 09:09 | תצודד את המאסטר 30 ימינה | not-understood | Daniel (pan master 30 right) |
| 21 | 2026-12-01 09:10 | תוסיך אפקט דילאי לערוץ הנבחר | not-understood | Daniel (typo for תוסיף) |
| 22 | 2026-12-01 09:10 | תכנס לספלייס | not-understood | Daniel (Splice) |
| 23 | 2026-12-01 09:57 | תפתח ערוץ ווקאל חדש על אינפוט 2 | feature:input | Daniel |
| 24 | 2026-12-01 09:57 | תכבה את המטרונום | feature:metronome | Daniel |
| 25 | 2026-12-01 09:58 | תגביר את ה-bpm של הטראק ל123 | feature:tempo | Daniel |
| 26 | 2026-12-01 09:58 | תפתח אוטמציה לווליום של האפקט ווקאל | feature:automation | Daniel |
| 27 | 2026-12-01 11:20 | FX 1-RoomWorks | not-understood | Daniel (answer to a question?) |
| 28 | 2026-12-01 11:23 | ערוץ 5 | not-understood | Daniel (answer to a question?) |
| 29 | 2026-12-04 09:48 | 1 | not-understood | QA (mine), helper bug |
| 30 | 2026-12-04 09:48 | פ | not-understood | QA (mine), helper bug |
| 31 | 2026-12-04 13:13 | שהאוטומציה תזוז עם הקליפים | feature:automation | QA (mine), run 45 |
| 32 | 2026-12-04 13:13 | תסמן Automation Follows Events | feature:automation | QA (mine), run 45 |
| 33 | 2026-12-04 14:37 | **תטען בלהיון גיטרה חשמלית** | not-understood | **Daniel: preset request** ("load an electric guitar in HALion", today 16:37 local) |

## How Daniel asks for presets
Only two lines are preset requests, and both are short:
- **"תטען בו תופים"**: "load drums in it". The target is implicit ("בו" = the instrument just loaded or just mentioned, FabFilter Twin 3 here), and the preset is a **category**, not a preset name.
- **"תטען בלהיון גיטרה חשמלית"**: "load in HALion an electric guitar". This is "בלהיון" = ב + להיון, a misspelling of הליון/HALion, written as one word with the preposition. Again a category ("electric guitar"), not a preset name.

What this implies:
1. The verb is **"תטען"** (load), with the instrument given as **"ב<instrument>"** or **"בו"** (the last one). Typos in the plug-in name are expected.
2. He names **sound categories** (drums, electric guitar), not presets. This fits MediaBay attributes (Category/Sub Category: "Drum&Perc", "Guitar/Plucked ▸ E. Guitar") better than exact preset names.

Other patterns worth teaching:
- Bare answers ("Audio 01", "FX 1-RoomWorks", "ערוץ 5", "FabFilter Twin 3 01") arrive as new requests. They look like answers to Copilot's earlier question (or a pick from the channel list) that weren't taken as answers.
- Several corrections and complaints (14, 15, 19) follow a wrong action.

# M1 live run 22: build 0f50ee1 (a26a1e9), effects and channel types by name

Date: 2026-11-30, about 21:30–22:00 local time (log and watcher clock 19:29–19:58 UTC). Codex processes are present but idle. Quit with Don't Save, installed 0f50ee1 (Copilot.vst3 5,800,960 bytes, 19:29:24 UTC) plus Copilot.html, restarted (eLicenser OK, PACE popup closed), Create Empty, Copilot on Stereo Out. Rules as before: no PrintWindow on Copilot, EDIT never with SHIFT, nothing saved, licensing prompts left alone (none appeared from the tested plug-ins), MCU checks only after answers, PACE/iLok/IK vendors avoided. The harness is user-like (one real click per send) with a 100 ms window watcher (UTC).
Setup notes:
- Cubase had kept the MixConsole rack layout from my run-21 incident (ROUTING and EQ racks open, INSERTS closed). I restored it with three rack-header clicks before loading Copilot. Nothing in the project was touched.
- The first double-click on "Copilot" in the selector didn't load it; it worked once I waited longer after typing. My load script now waits 5 s.
- Startup log: `plugins 54 instruments, 387 effects` (19:36:52.858).

## 1. Channel types

| Request | Chat answer | MCU track name | Dialog → closed |
|---|---|---|---|
| תפתח ערוץ אודיו | "נוצר ערוץ Audi01 (1 ערוצים)." | Audio 01 / Audi01 | 0.9 s |
| תפתח ערוץ מידי | "נוצר ערוץ MIDI01 (2 ערוצים)." | MIDI 01 / MIDI01 | 0.9 s |
| **תפתח גרופ** | **"את זה עוד לא למדתי. שמרתי את הבקשה ברשימת "ללמד"…"** (generic suggestions) | — | **not understood**, logged "not-understood" |
| תפתח ערוץ גרופ (my retry) | "נוצר ערוץ Group1 (3 ערוצים)." | Group 1 / Group1 | 0.9 s |
| תפתח ערוץ אפקט (no effect named) | "נוצר ערוץ FX1-Ro (4 ערוצים)." / "ב-Inserts של FX1-Ro יש: RoomWorks." | FX 1-RoomWorks / FX1-Ro | 0.9 s. The FX dialog kept its default, **RoomWorks**, so the channel got RoomWorks with its editor open. |
| תפתח ערוץ אינסטרומנט | "נוצר ערוץ HALi01 (5 ערוצים)." / "פתחתי HALion Sonic SE בערוץ HALi01." | HALion Sonic SE 01 / HALi01 | 1.8 s; editor in front at 3.9 s |

Log: `fillAddTrack addAudio`, `addMidi`, `addGroup`, `addFx` (all `{"ok":true,"named":false}`), then `lcd(plugins) IFX 1 On RoomWorks | Inserts FX 1-RoomWorks`.

## 2. FX channels with named effects

| Request | Chat answer | FX channel IFX 1 (MCU) | Editor in front | Sent → dialog closed |
|---|---|---|---|---|
| a. תפתח ריוורב | "נוצר ערוץ FX2-Ro (6 ערוצים)." / "פתחתי RoomWorks בערוץ האפקט FX2-Ro." | On RoomWorks | "FX 2-RoomWorks: Ins. 1 - RoomWorks" | 2.0 s |
| b. תפתח דיליי | "נוצר ערוץ FX3-St (7 ערוצים)." / "פתחתי StereoDelay בערוץ האפקט FX3-St." | On StereoDelay | "FX 3-StereoDelay: Ins. 1 - StereoDelay" | 1.9 s |
| c. תפתח ערוץ אפקט עם ולהאלה וינטג בשם Big Verb | "נוצר ערוץ Big Verb (8 ערוצים)." / "פתחתי ValhallaVintageVerb בערוץ האפקט Big Verb." | On ValhallaVintageVerb; track "Big Verb" | "Big Verb: Ins. 1 - ValhallaVintageVerb" | 2.0 s (log: `Add Track name "Big Verb": set`, `addFx ValhallaVintageVerb → {"ok":true,"named":true}`) |
| d. תפתח ערוץ אפקט עם טיימלס | "נוצר ערוץ FX 5-3 (9 ערוצים)." / "פתחתי Timeless 3 בערוץ האפקט FX 5-3." | On Timeless 3 | "FX 5-Timeless 3: Ins. 1 - Timeless 3" | 2.1 s |

Note (d): Copilot calls the channel **"FX 5-3"**, which is Cubase's 6-character MCU abbreviation of "FX 5-Timeless 3". The full name would read better. The channel list also shows "8. FX 5-3".

## 3. Inserts by Hebrew name on Audi01 (channel 1)

| Request | Chat answer | Slots after (MCU, IFX 1–5) | Sent → done |
|---|---|---|---|
| a. תשים סאטורן על ערוץ 1 | "פתחתי Saturn 2 ב-Insert 1 של Audi01." | **Saturn 2** / – / – / – / – | 6.1 s (EDIT 1 closed by itself, EDIT 2 held) |
| b. תשים רפליקה על ערוץ 1 | **guided card** "סימנתי את Audi01 וה-MixConsole פתוח… להקליד Replika בחיפוש ולבחור…" | Saturn 2 / **Replika** / – / – / – | 7.3 s; **loaded, but Copilot reported failure** |
| c. תשים וורטקס טריפ על ערוץ 1 | "פתחתי VORTEX Trip ב-Insert 3 של Audi01." | Saturn 2 / Replika / **VORTEX Trip** / – / – | 4.6 s |
| d. תשים פרו קיו על ערוץ 1 | "פתחתי Pro-Q 3 ב-Insert 4 של Audi01." | … / **Pro-Q 3** / – | 4.6 s |
| e. תשים כורוס על ערוץ 1 | "פתחתי StudioChorus ב-Insert 5 של Audi01." | … / Pro-Q 3 / **StudioChorus** | 4.6 s |
| בטל | "ביטלתי: StudioChorus ב-Audi01." | … / Pro-Q 3 / No Effect | 2.1 s |
| בטל | "ביטלתי: Pro-Q 3 ב-Audi01." | Saturn 2 / Replika / VORTEX Trip / No Effect / No Effect | 2.1 s |

The undos were correct and in order, and each removed plug-in's editor closed too.
**Replika (b) log:**
```
19:47:09.653 native Channel Settings : Audio 01 [stereo] click 1 (127,138) sent · selector open
19:47:13.763 native insert Replika → slot 2: null
19:47:13.763 native insert Replika on Audi01: {"ok":false,"error":"NOT_CONFIRMED","slot":2}
```
The slot read-back returned null. Most likely Replika (Native Instruments) was still initialising when Copilot read slot 2. MCU shows "IFX 2 On Replika" afterwards, and its editor "Audio 01: Ins. 2 - Replika" opened (behind Copilot). Since it counted as failed, Replika isn't on the undo stack. Suggest retrying the read-back for a few seconds before reporting NOT_CONFIRMED.
Saturn (a): `Channel Settings : Audio 01 closed again by itself (EDIT 1; in front before: "Stereo Out: Ins. 1 - Copilot", now: "MixConsole - Untitled1")`, then `held after EDIT 2`, then OK.
Harness note: the Timeless 3 and Pro-Q 3 editors are so large they cover Copilot's input box. A user would have to move or close them before typing the next request. My first try of (e) wasn't sent for that reason, and it worked after I moved the editor off-screen.

## 4. Unknown effects (not as designed)

| Request | Expected | Got |
|---|---|---|
| תשים קוואדרפאז על ערוץ 1 | a question listing Quadrafuzz v2 | **"את זה עוד לא למדתי. שמרתי את הבקשה ברשימת "ללמד"…"** with the generic suggestions (אילו ערוצים יש? / תנמיך את הבס ב-3 / תשתיק את הקיק / תבטל מיוט לקיק / סולו לווקאל). There is no effect question, so I couldn't click Quadrafuzz v2. Nothing loaded. |
| תשים בלבלבל על ערוץ 1 | a question with ביטול | the same generic "not learned" answer; no ביטול button. Nothing loaded. |

`requests-to-teach.jsonl`, new lines in this run (all reason **"not-understood"**, none "unknown-effect"):
```
{"at":"2026-11-30T19:38:17.905Z","text":"תפתח גרופ","reason":"not-understood"}
{"at":"2026-11-30T19:54:54.215Z","text":"תשים קוואדרפאז על ערוץ 1","reason":"not-understood"}
{"at":"2026-11-30T19:55:18.078Z","text":"תשים בלבלבל על ערוץ 1","reason":"not-understood"}
```
So "תשים <unknown> על ערוץ N" isn't routed to the effect path when the name doesn't match an installed effect. Known names in the same pattern (סאטורן, רפליקה, …) worked.

## 5. Mute must not be taken as an effect

| Request | Chat answer | MCU |
|---|---|---|
| תשים מיוט על ערוץ 1 | "Audi01: mute = On" (mute · אומת מול Cubase) | strip 1 MUTE LED **ON**; slots unchanged |
| תבטל מיוט לערוץ 1 | "Audi01: mute = Off" | MUTE LED **off**; slots unchanged |

## End state
Plug-in editors closed (windows: Copilot, MixConsole, Project). Cubase is on the unsaved Untitled1: Audio 01 (Saturn 2, Replika, VORTEX Trip in slots 1–3), MIDI 01, Group 1, FX 1-RoomWorks, FX 2-RoomWorks, FX 3-StereoDelay, Big Verb (ValhallaVintageVerb), FX 5-Timeless 3 and HALion Sonic SE 01. Stereo Out has Copilot only. The Copilot window is open on the chat tab.

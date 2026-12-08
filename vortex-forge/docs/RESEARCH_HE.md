# מחקר: Suno, בניית פלאגין ל-Cubase, וחיבור ל-Copilot

תאריך: 2026-12-08

## 1. Suno – מה בדקתי בפועל (חשבון חינמי)

עבדתי מול החשבון שלך דרך ה-MCP הרשמי של Suno. נוצלו **40 מתוך 100 קרדיטים חודשיים** (10 קרדיטים ליצירה, כל יצירה = 2 גרסאות). נשארו 60.
המודל היחיד שזמין בחינמי: `v6-mini`.

| בדיקה | מה שלחתי | תוצאה |
|---|---|---|
| Simple | "Uplifting full-on psytrance, 142 BPM..." + אורך 90 שנ' | 2 גרסאות של 89.7 שנ'. Suno **הרחיב לבד** את התיאור לפרומפט סגנון של ~90 מילים (בס, תופים, עיבוד, מיקס). |
| Advanced (מילים + מבנה) | `[Intro] [Verse 1] [Pre-Chorus] [Chorus] [Instrumental Break] [Verse 2] [Chorus] [Outro]`, melodic techno 124, 120 שנ' | **שמר על המבנה במדויק.** אינטרו וברייק בלי שירה. זמני כניסה שנמדדו: Verse 0:15, Chorus 0:44, Break 0:59, Outro 1:53. |
| ניתוח אודיו (חינם) | על השיר הנ"ל | BPM 125.6 (ביקשתי 124), D minor, רשת ביטים מלאה, חלוקה לסקשנים, תגיות ז'אנר. |
| Remix / Cover | הפסיטראנס → "deep progressive house 122" | עובד יפה, אבל **בלי אורך מוגדר הוא ניפח 90 שנ' ל-248 שנ'**. לקח: תמיד לשלוח אורך. |
| זמזום → חצוצרה | העליתי מנגינת "זמזום" ועשיתי Cover בסגנון "solo trumpet" | **התווים נשמרו במדויק** (העברתי את התוצאה דרך מזהה התווים שלנו – אותה מנגינה, תו בתו), אבל **הכלי יצא גיטרה/מנדולינה ולא חצוצרה**, ואחרי המנגינה הוא המשיך לאלתר. לא אמין לבחירת כלי. |
| MIDI מהאודיו | `audio-midi` | חסום – דורש Premier. |
| סליידרים (audio influence) | ב-Cover | חסום בחינמי. |

### כל הפיצ'רים של Suno (ממה שה-API חושף)
יצירה Simple/Custom, אינסטרומנטלי, אורך 15–360 שנ', סגנון + "סגנון שלילי", סליידרים (Weirdness, Style influence, Variety, Audio influence), Voices/Personas (קול שלך), Custom Models (אימון על השירים שלך), Extend + חיבור לשיר מלא, Cover, Mashup של 2 שירים, Replace Section (שכתוב קטע בתוך שיר), Stems (2 או 12 ערוצים), MIDI, יישור מילים לזמן (קריוקי), ניתוח BPM/סולם/מבנה, Sounds (לופים ו-one-shots), דיבור, וידאו.

### מסקנה חשובה: אי אפשר "לבנות את Suno" על גבי Suno
- **אין ל-Suno API ציבורי למפתחים.** כל "Suno API" ברשת הם צד שלישי לא רשמי שמפר את התנאים ועלול להיחסם. ה-MCP הרשמי עובד רק עם התחברות של משתמש לתוך עוזר AI – לא מתוך פלאגין.
- בתוכנית החינמית, למיטב ידיעתי, אין זכויות מסחריות על השירים (לבדוק בתנאי Suno לפני שחרור תחת VORTEX).

## 2. ההחלטה: מנוע פתוח שרץ אצלך – ACE-Step 1.5

| אפשרות | יתרון | חסרון |
|---|---|---|
| **ACE-Step 1.5** (נבחר) | קוד ומשקולות המודל תחת MIT (אומת בכרטיס המודל ב-Hugging Face – מותר שימוש מסחרי), רץ מקומית, חינם בלי הגבלה, תומך בדיוק בפיצ'רים שביקשת: text2music, מילים עם תגיות מבנה, cover (רמיקס), repaint (החלפת קטע), stems, lego (הוספת כלי). API מקומי מובנה. שיר מלא ב-<10 שנ' על RTX 3090. | איכות מעט פחות מ-Suno. צריך כרטיס מסך NVIDIA (רץ גם על 4–6GB במצב חסכוני). |
| Suno דרך ה-Copilot | האיכות הכי טובה | רק דרך עוזר ה-AI, לא מתוך הפלאגין; קרדיטים; זכויות |
| MusicGen / Stable Audio Open | פתוחים | בלי שירה/מילים – לא מתאים |
| YuE / DiffRhythm | פתוחים, עם שירה | איטיים וכבדים משמעותית |

### זמזום → כלי: MIDI ולא AI
הבדיקה ב-Suno הראתה שהפיכת זמזום לכלי דרך מודל מוזיקה לא אמינה. לכן: **הקלטה → זיהוי תווים → MIDI עם הכלי שבחרת → ערוץ אינסטרומנט ב-Cubase** (HALion Sonic או כל VSTi). התוצאה מדויקת, ניתנת לעריכה, ובאיכות של הסאונד שאתה בוחר. אופציה נוספת: גם רינדור אודיו AI דרך ACE-Step.

## 3. Cubase – איך מתממשקים

**לא הצלחתי לבדוק איזו גרסה מותקנת אצלך** – המחשב (DESKTOP-T81SBQJ) מופיע ב-Remote Control, אבל לא מאפשר גישה מסשן בענן (כנראה צריך לעדכן את אפליקציית Claude במחשב). לבדיקה ידנית: ב-Cubase → Help → About Cubase. הפלאגין עובד על כל Cubase שתומך ב-VST3 (גרסה 5 ומעלה).

דרכי ממשק:
1. **VST3** – הפורמט של Steinberg, ה-SDK תחת רישיון MIT מאז גרסה 3.8 (אוקטובר 2025). בניתי עם JUCE 8, שמייצר VST3 ל-Windows.
2. **גרירה החוצה** – הפלאגין גורר קבצי WAV/MIDI ישר לטיימליין של Cubase (כמו Splice).
3. **טמפו מהפרויקט** – הפלאגין קורא את ה-BPM מ-Cubase ומייצר בהתאם.
4. **ARA2** (לשלב הבא) – גישה ישירה לאודיו של קליפים בטיימליין (כמו Melodyne), לרמיקס של קליפ נבחר בלי לייצא.
5. **MIDI Remote API** (JavaScript של Cubase) – שליטה בתפריטים/פעולות של Cubase; רלוונטי ל-Copilot.

## 4. חיבור ל-Copilot

**לא ראיתי את הקוד של ה-Copilot** – התיקייה `CubaseCopilot` נמצאת רק במחשב שלך ולא זמינה לסשן, והיא לא ב-GitHub. לכן בניתי חיבור שעובד בלי לשנות אותו לעומק:

- המנוע חושף **REST API מקומי** (`127.0.0.1:7865`) וגם **שרת MCP** (`copilot-bridge/forge_mcp.py`) עם 7 כלים: `forge_generate_simple`, `forge_generate_advanced`, `forge_remix`, `forge_replace_section`, `forge_hum_to_instrument`, `forge_job_status`, `forge_status`.
- אם ה-Copilot מבוסס Claude עם MCP – מוסיפים את השרת לקונפיגורציה וזהו: "תעשה לי אינטרו של 30 שניות בפסיטראנס" → ה-Copilot קורא לכלי → מקבל נתיב לקובץ → מייבא ל-Cubase.
- אם הוא משתמש ב-API אחר – קוראים ל-REST ישירות (ראה README).
- הפלאגין וה-Copilot חולקים אותו תור עבודות ואותה תיקיית פלט.

## מקורות
- [ACE-Step 1.5 – GitHub](https://github.com/ace-step/ACE-Step-1.5) · [מאמר](https://arxiv.org/abs/2602.00744)
- [VST3 SDK – רישיון MIT](https://steinbergmedia.github.io/vst3_dev_portal/pages/VST+3+Licensing/VST3+License) · [heise](https://heise.de/-10963451)
- [Cubase 15](https://cdm.link/cubase-15/)
- [Suno release notes](https://suno.com/release-notes) · [Suno API pricing (אין API רשמי)](https://evolink.ai/blog/suno-api-pricing) · [apiframe](https://apiframe.ai/blog/ai-music-api-pricing-2026)
- [Basic Pitch (Spotify)](https://github.com/spotify/basic-pitch)

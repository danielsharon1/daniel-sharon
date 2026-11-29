# ⚙️ claude-setup: ברירות מחדל לפרויקטים חדשים ב-Claude Code

התקנה חד-פעמית על המחשב (Windows). מרגע ההתקנה, בכל שיחה חדשה עם Claude Code (מהמחשב או מהטלפון):

1. **זיהוי פרויקט חדש**: Claude מזהה לבד אם אתה מתחיל פרויקט חדש. אם הוא לא בטוח, הוא שואל. אחרי שזה מאושר, הוא מודיע שהוא פותח לפרויקט תיקייה ומדליק Remote Control.
2. **Intake מראש**: כל השאלות בסבב אחד, ולכל שאלה יש ברירת מחדל מומלצת.
3. **כלים**: Claude מזכיר אילו Skills שכבר יש לך מתאימים לפרויקט. הוא ממליץ אילו קונקטורים ופלאגינים לחבר, ועל עד 3 הורדות חדשות שטובות בתחום או חוסכות ב-usage, ושואל מה לחבר.
4. **אישור אוטומטי**: Claude שואל אם לאשר הכל אוטומטית בפרויקט. ההמלצה היא `auto`, ואז Claude עובד ברצף בלי לחכות לך.
5. **תיקייה מסודרת**: נוצרת התיקייה `%USERPROFILE%\Projects\<project-name>` עם `CLAUDE.md`, ‏`docs/BRIEF.md`, ‏git, והפרויקט נרשם ב-`PROJECTS.md`.
6. **Remote Control**: Claude מדליק Remote Control לפרויקט, והפרויקט מופיע באפליקציית Claude בטלפון (Code) במצב האישורים שבחרת.
7. **מעבר ל-Chrome**: אם Claude נתקע בהתחברות לאתר, הוא עובר ל-Chrome החיצוני, שכבר מחובר לכל החשבונות.

**Projects HQ** עולה אוטומטית עם ההתחברות ל-Windows, כך שאפשר לפתוח פרויקט חדש ישירות מהטלפון.

## מבנה

```
%USERPROFILE%\Projects\
  PROJECTS.md                    אינדקס כל הפרויקטים
  _archive\                      פרויקטים שהסתיימו
  .claude\remote-control.json    מצב האישורים של Projects HQ
  vortex-sample-pack\            דוגמה לפרויקט
    CLAUDE.md                    מטרה, MVP, סטאק, כלים וכללי עבודה
    README.md
    .gitignore
    .claude\remote-control.json  מצב האישורים של הפרויקט (auto / acceptEdits / default / bypassPermissions)
    docs\BRIEF.md                כל תשובות ה-intake, סיכונים ושאלות פתוחות
    docs\DECISIONS.md            יומן החלטות
```

## התקנה (פעם אחת, על המחשב)

ב-PowerShell:

```powershell
git clone -b claude/exciting-darwin-6m2ay9 https://github.com/danielsharon1/daniel-sharon.git "$env:USERPROFILE\Projects\daniel-sharon"
powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Projects\daniel-sharon\claude-setup\install.ps1"
```

צעדים ידניים בסיום:
1. בחלון **Projects HQ** שנפתח: אם מופיעה השאלה `Enable Remote Control? (y/n)`, עונים `y`. זה קורה פעם אחת בלבד.
2. ב-Claude Desktop: ‏**Settings > Claude Code** ומפעילים את **Connect new sessions to Remote Control**.
3. Chrome: מוודאים שהתוסף **Claude in Chrome** מותקן ומחובר. ב-Claude Code מריצים `/chrome` ובוחרים **Enabled by default**.

אפשרויות:

| פרמטר | מה עושה |
|---|---|
| `-ProjectsRoot "D:\Projects"` | תיקיית שורש אחרת |
| `-HQPermissionMode auto` | מצב האישורים של Projects HQ (ברירת מחדל: `auto`) |
| `-NoStartup` | בלי קיצור דרך שמפעיל את Projects HQ עם ההתחברות ל-Windows |
| `-NoAutoRemoteControl` | בלי `remoteControlAtStartup` ב-settings.json |
| `-NoLaunch` | לא להפעיל את Projects HQ עכשיו |

## מצבי אישור

| מצב | משמעות |
|---|---|
| `auto` (מומלץ) | עבודה רציפה בלי אישורים. בדיקת בטיחות עדיין חוסמת פעולות מסוכנות |
| `bypassPermissions` | מאשר הכל בלי שום בדיקה. לא מומלץ במחשב שמחובר לכל החשבונות |
| `acceptEdits` | עריכות קבצים מאושרות אוטומטית, ופקודות עדיין שואלות |
| `default` | שואל על כל פעולה |

הגדרות של פרויקט (`.claude/settings.json`) לא יכולות להפעיל `auto`. לכן המצב נשמר ב-`.claude\remote-control.json`, והשרת של הפרויקט מפעיל אותו עם `--permission-mode`. זה חל על כל הסשנים שנפתחים מהטלפון. ב-Claude Desktop בוחרים את המצב בתפריט המצבים של הסשן.

כדי לשנות מצב לפרויקט קיים: עורכים את `.claude\remote-control.json`, סוגרים את חלון ה-Remote Control של הפרויקט ומפעילים אותו מחדש.

## מה ההתקנה משנה במחשב

| קובץ | שינוי |
|---|---|
| `%USERPROFILE%\.claude\skills\new-project\` | ה-Skill, הסקריפטים וקובץ ההמלצות `references/tooling.md` |
| `%USERPROFILE%\.claude\CLAUDE.md` | בלוק בין `BEGIN/END claude-setup:new-project`. שאר הקובץ לא משתנה |
| `%USERPROFILE%\.claude\settings.json` | `"remoteControlAtStartup": true`. שאר ההגדרות לא משתנות |
| `shell:startup\Claude Projects HQ.lnk` | מפעיל את Projects HQ עם ההתחברות ל-Windows |

לפני כל שינוי נשמר גיבוי ב-`%USERPROFILE%\.claude\backups\claude-setup-<timestamp>`. אפשר להריץ את ההתקנה שוב כדי לעדכן. פרויקטים קיימים מחוץ ל-`Projects` לא משתנים.

## שימוש

- **פרויקט חדש**: פשוט מתארים מה רוצים לבנות, או כותבים "פרויקט חדש".
- **פרויקט קיים בטלפון**: "תפתח את הפרויקט X בטלפון". Claude מפעיל Remote Control לתיקייה, בלי להזיז אותה.
- **ידנית**:
  ```powershell
  powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\.claude\skills\new-project\scripts\start-remote.ps1" -Path "<folder>" -Name "<name>" -PermissionMode auto
  ```

## מגבלות

- Remote Control דורש התחברות ל-Claude עם חשבון claude.ai (Pro/Max). הוא לא עובד עם API key.
- מצב `auto` לא זמין בכל תוכנית ובכל מודל. כשהוא לא זמין, Claude Code חוזר לשאול.
- **סשן ענן** (claude.ai/code בלי המחשב) לא יכול ליצור תיקיות במחשב. מהטלפון עובדים דרך Projects HQ.
- כל שרת Remote Control הוא חלון PowerShell פתוח. סוגרים את החלון והשרת נעצר.

## הסרה

1. מוחקים את `%USERPROFILE%\.claude\skills\new-project`.
2. מוחקים מ-`%USERPROFILE%\.claude\CLAUDE.md` את הבלוק `BEGIN … END claude-setup:new-project`.
3. מוחקים את `Claude Projects HQ.lnk` מ-`shell:startup` (Win+R, ואז `shell:startup`).
4. ב-Claude Code מריצים `/config` ומכבים את **Enable Remote Control for all sessions**.

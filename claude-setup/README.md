# ⚙️ claude-setup: ברירות מחדל לפרויקטים חדשים ב-Claude Code

התקנה חד-פעמית על המחשב (Windows). מרגע ההתקנה, כשכותבים ל-Claude "פרויקט חדש" (מהמחשב או מהטלפון), הוא:

1. **שואל מראש את כל שאלות ה-intake** בסבב אחד, ולכל שאלה יש ברירת מחדל מומלצת. אחר כך הוא מחזיר תקציר, ביקורת וסיכונים, ומבקש אישור.
2. **יוצר תיקייה מסודרת** תחת `%USERPROFILE%\Projects\<project-name>` עם `CLAUDE.md`, `README.md`, `docs/BRIEF.md`, `docs/DECISIONS.md`, `.gitignore` ו-git.
3. **רושם את הפרויקט** ב-`Projects\PROJECTS.md`, האינדקס של כל הפרויקטים.
4. **מפעיל Remote Control** לתיקיית הפרויקט, כך שהפרויקט מופיע באפליקציית Claude בטלפון (Code).

בנוסף, כשהמחשב דולק, השרת **Projects HQ** עולה אוטומטית עם ההתחברות ל-Windows. כך אפשר לפתוח פרויקט חדש גם כשלא יושבים מול המחשב, ישירות מהטלפון.

## מבנה

```
%USERPROFILE%\Projects\
  PROJECTS.md            אינדקס כל הפרויקטים
  _archive\              פרויקטים שהסתיימו
  vortex-sample-pack\    דוגמה לפרויקט
    CLAUDE.md            מטרה, MVP, סטאק וכללי עבודה. נטען אוטומטית בכל סשן
    README.md
    .gitignore
    docs\BRIEF.md        כל תשובות ה-intake, סיכונים ושאלות פתוחות
    docs\DECISIONS.md    יומן החלטות
```

## התקנה (פעם אחת, על המחשב)

ב-PowerShell:

```powershell
git clone -b claude/exciting-darwin-6m2ay9 https://github.com/danielsharon1/daniel-sharon.git "$env:USERPROFILE\Projects\daniel-sharon"
powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Projects\daniel-sharon\claude-setup\install.ps1"
```

> אחרי מיזוג ל-`main` אפשר לוותר על `-b claude/exciting-darwin-6m2ay9`.

בסיום ההתקנה נשארו שלושה צעדים ידניים:
1. בחלון **Projects HQ** שנפתח: אם מופיעה השאלה `Enable Remote Control? (y/n)`, עונים `y`. זה קורה פעם אחת בלבד.
2. באפליקציית Claude Desktop: **Settings > Claude Code** ומפעילים את **Connect new sessions to Remote Control**.
3. בטלפון: אפליקציית Claude, לשונית **Code**, פותחים את **Projects HQ** וכותבים "פרויקט חדש".

אפשרויות:

| פרמטר | מה עושה |
|---|---|
| `-ProjectsRoot "D:\Projects"` | תיקיית שורש אחרת לפרויקטים |
| `-NoStartup` | בלי קיצור דרך שמפעיל את Projects HQ עם ההתחברות ל-Windows |
| `-NoAutoRemoteControl` | בלי `remoteControlAtStartup` ב-settings.json |
| `-NoLaunch` | לא להפעיל את Projects HQ עכשיו |

## מה ההתקנה משנה במחשב

| קובץ | שינוי |
|---|---|
| `%USERPROFILE%\.claude\skills\new-project\` | ה-Skill והסקריפטים |
| `%USERPROFILE%\.claude\CLAUDE.md` | בלוק בין `BEGIN/END claude-setup:new-project`. שאר הקובץ לא משתנה |
| `%USERPROFILE%\.claude\settings.json` | `"remoteControlAtStartup": true`. שאר ההגדרות לא משתנות |
| `shell:startup\Claude Projects HQ.lnk` | מפעיל את Projects HQ עם ההתחברות ל-Windows |

לפני כל שינוי נשמר גיבוי ב-`%USERPROFILE%\.claude\backups\claude-setup-<timestamp>`. אפשר להריץ את ההתקנה שוב, למשל כדי לעדכן: היא מחליפה רק את הבלוק, את ה-Skill ואת קיצור הדרך שלה.

## שימוש

- **פרויקט חדש**: כותבים "פרויקט חדש: ..." בכל סשן על המחשב, או ב-Projects HQ מהטלפון.
- **פרויקט קיים בטלפון**: כותבים "תפתח את הפרויקט X בטלפון", ו-Claude מפעיל Remote Control לתיקייה שלו.
- **ידנית**:
  ```powershell
  powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\.claude\skills\new-project\scripts\start-remote.ps1" -Path "<folder>" -Name "<name>"
  ```

## מגבלות

- **המחשב חייב להיות דלוק, ער ומחובר ל-Windows** כדי שאפשר יהיה לעבוד מהטלפון. כדאי לכבות שינה כשהמחשב מחובר לחשמל.
- Remote Control דורש התחברות ל-Claude עם חשבון claude.ai (Pro/Max). הוא לא עובד עם API key.
- **סשן ענן** (claude.ai/code בלי המחשב) לא יכול ליצור תיקיות במחשב. מהטלפון עובדים דרך Projects HQ.
- **אבטחה**: מי שיש לו גישה לחשבון claude.ai יכול להריץ פקודות במחשב דרך Remote Control. חובה להפעיל אימות דו-שלבי.
- כל חלון Remote Control הוא חלון PowerShell פתוח. סוגרים את החלון והשרת נעצר.

## הסרה

1. מוחקים את `%USERPROFILE%\.claude\skills\new-project`.
2. מוחקים מ-`%USERPROFILE%\.claude\CLAUDE.md` את הבלוק `BEGIN … END claude-setup:new-project`.
3. מוחקים את `Claude Projects HQ.lnk` מ-`shell:startup` (Win+R, ואז `shell:startup`).
4. ב-Claude Code מריצים `/config` ומכבים את **Enable Remote Control for all sessions**.

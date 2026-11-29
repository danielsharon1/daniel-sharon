---
name: new-project
description: Start a new project for Daniel the standard way. Confirm it really is a new project, run the intake up front, recommend connectors, plugins and skills, ask about auto-approving, create the folder under his projects root on his Windows PC, scaffold CLAUDE.md, brief and git, then start Remote Control so he can work from the Claude mobile app. Use when he asks to open, start or create a new project, in Hebrew or English ("פרויקט חדש", "תפתח פרויקט", "new project"), when the first message of a conversation describes something new he wants to build or make (app, plugin, automation, track, content, business idea) that is not about the current folder, or when he asks to make an existing project available on his phone.
---

# New project

Daniel wants every project in one predictable place, briefed properly before work starts, set up with the right tools, and reachable from his phone, so he can work without being at the PC. Talk to him in Hebrew; write files, code and commit messages in English.

## 0. Where you are running

- **Windows PC** (a local session, or a Remote Control session opened from his phone, which still runs on the PC): do the full flow.
- **Cloud container** (Linux, no access to his PC): you cannot create folders on the PC. If `list_computer_folders` / `request_computer_folder` are available and list his projects root, request it. Otherwise run steps 1-3 anyway, save the brief where he can read it, and tell him in one line to finish in the **Projects HQ** session (Claude app > Code).

**Projects root**: read `projectsRoot` from `config.json` next to this file. If it is missing, use `%USERPROFILE%\Projects`. Never create a project folder anywhere else (Desktop, Downloads, Documents, OneDrive) unless he explicitly asks for that.

## 1. Confirm and announce

- **He said it is a new project**: go on.
- **You inferred it** from the first message of a conversation: if you are not sure, ask one short question first ("זה פרויקט חדש? אם כן, אפתח לו תיקייה ואדליק Remote Control").
- **It is a question, a one-off task, or work on an existing project**: this skill does not apply. Just help.

Once it is confirmed, say it in one line, for example: "פרויקט חדש: אני פותח לו תיקייה ב-Projects ומדליק Remote Control. קודם כמה שאלות כדי שנתחיל נכון."

## 2. Intake, round 1: the project

First take everything already stated. Ask only what is still missing, all in one round. Use `AskUserQuestion` when available (up to 4 questions per call; two calls are fine). Otherwise send a single numbered list. Every question carries a recommended default, so "default" or "תחליט אתה" is a valid answer.

1. **What and why**: what it is, what problem it solves, for whom.
2. **Type**: app/web, plugin (audio/music tech), automation/agent/script, music, content (video/social/visual), business/product, research, other.
3. **MVP**: what must work in the first usable version, and how he will judge success.
4. **Audience**: just him, his team at work, or a public product (and if public, how it makes money).
5. **Platform and stack**: constraints or preferences, or "you decide".
6. **Accounts and services**: data sources, APIs, keys, budget for paid services.
7. **Timeline and priority**.
8. **GitHub**: create a private repo now? Default: no, local git only; push later.
9. **Existing material**: files, references, links, designs.

Add up to 3 follow-ups that fit the type, and only those:
- **Plugin**: effect or instrument, formats (VST3/AU/CLAP), framework (JUCE?), DAW (Cubase), Windows/macOS.
- **App/web**: web, mobile or desktop; login and payments; hosting.
- **Automation/agent**: trigger (schedule or event), where it runs (PC, cloud, GitHub Actions), how it notifies him.
- **Music**: genre, BPM and key, deliverables and export formats, release date.
- **Content**: platform, format and length, language and captions, cadence.
- **Business/product**: who would pay, existing alternatives, how he will check demand before building much.

## 3. Round 2: brief, tools, permissions

Read [references/tooling.md](references/tooling.md), and check which connectors, plugins and skills are actually available. Then send one message with:

- **The brief**: 5-8 bullets, plus the proposed folder name. The name is kebab-case English, ASCII only, at most 50 characters (for example `vortex-sample-pack`).
- **Your honest critique**: weak assumptions, risks, and a simpler path if there is one.
- **Skills he already has** that fit this project, one line each on when they help.
- **Recommended tools**: connectors and plugins to connect, marking which are already connected, plus at most 3 new skills or plugins worth downloading. Give each a one-line reason: it is good at this kind of work, or it saves usage. Say plainly that every connected connector adds context to every request, while skills cost almost nothing until used.

Then ask, in one `AskUserQuestion` call when available:
1. **Approve** the brief and the name? (adjust / approve)
2. **Which connectors** to connect (multi-select, recommended first).
3. **Which plugins or skills** to install (multi-select, recommended first).
4. **Auto-approve in this project?** The options:
   - `auto` (recommended): Claude works without stopping, and a safety check still blocks risky actions. Best for working while he is away from the PC and the phone.
   - `bypassPermissions`: approves absolutely everything with no checks. Not recommended on his main PC, which is signed in to everything.
   - `acceptEdits`: file edits are approved automatically; commands still ask.
   - `default`: ask every time.

Create nothing until he approves. If he changes something, adjust and continue without another full round.

## 4. Create the folder

Run the scaffold script (it works from Git Bash or PowerShell). `${CLAUDE_SKILL_DIR}` is this skill's folder, normally `%USERPROFILE%\.claude\skills\new-project`:

```
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "${CLAUDE_SKILL_DIR}/scripts/new-project.ps1" -Name <kebab-name> -Title "<Display Title>" -Type <app|plugin|automation|music|content|business|research|other> -Description "<one line, English>" -PermissionMode <auto|bypassPermissions|acceptEdits|default>
```

The script refuses to overwrite an existing folder. If it reports that the folder exists, stop and ask him: open the existing project, or pick another name. It prints one JSON line. It creates:

```
<root>\<name>\
  CLAUDE.md                     stub: you replace it in step 5
  README.md
  .gitignore
  .claude\remote-control.json   the permission mode for this project's Remote Control sessions
  docs\BRIEF.md                 stub: you replace it in step 5
  docs\DECISIONS.md
```

It also adds a row to `<root>\PROJECTS.md`, the index of all projects.

## 5. Write the project files

- `docs/BRIEF.md`: every intake answer in full, the open questions, the risks and your critique, the agreed MVP, and the chosen tools.
- `CLAUDE.md`: what any future session needs to work on this project:

```markdown
# <Title>

## Goal
<problem, for whom, intended outcome: 2-4 sentences>

## MVP scope
- ...

## Out of scope for now
- ...

## Stack and platform
- ...

## Tools
- Connectors: ...
- Skills to use: <skill> for <when>, ...
- Plugins: ...

## Integrations and secrets
- Name the env vars only. Values go in `.env` (git-ignored); document the names in `.env.example`.

## Working rules
- Talk to Daniel in Hebrew; code, docs and commit messages in English.
- Permission mode: <mode>. Work continuously; do not stop for confirmations that this mode already covers.
- Full brief: docs/BRIEF.md. Record significant decisions in docs/DECISIONS.md.

## Status
- Phase: intake done. Next step: <next step>
```

Then make the first commit in the project folder: `git add -A && git commit -m "Initial project scaffold"`. If git reports that the user name or email is not set, skip the commit and tell him. Never set his git identity yourself.

GitHub: only if he said yes, and only if `gh auth status` succeeds, run `gh repo create <name> --private --source . --remote origin --push`.

## 6. Connect the chosen tools

- **Connectors**: use `SuggestConnectors` when available, so he gets a connect card. Otherwise tell him exactly where to click (Settings > Connectors).
- **Plugins**: use `SuggestPluginInstall`, or `/plugin install <name>@<marketplace>`.
- **Skills**: use `SuggestSkills` when available, or point him to Settings > Capabilities.

Do not wait on these. Carry on and list anything still pending in the report.

## 7. Open Remote Control for the project

```
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "${CLAUDE_SKILL_DIR}/scripts/start-remote.ps1" -Path "<project path>" -Name "<Display Title>"
```

This opens a new PowerShell window on the PC that runs `claude remote-control` in the project folder, using the permission mode from `.claude\remote-control.json`. The project appears in the Claude app (Code) under its title. Every session he opens there from the phone runs on the PC in that mode.

- **auto mode**: project settings files cannot enable it, so that flag is the only way to give a project auto mode. In the Desktop app he picks the mode in each session's mode menu.
- **First use**: Claude Code may ask "Enable Remote Control? (y/n)" once, in that window.
- **This session** stays in its old folder, so further work belongs in the new project session, where the project's CLAUDE.md loads.
- **`claude` not found**: tell him to run `claude --version` in a new terminal, and to install Claude Code if the command is missing.

## 8. Report (Hebrew, short)

- The project path, what was created, and the permission mode.
- How to reach it from the phone: Claude app > Code > "<Title>".
- What still needs his action: connectors to approve, GitHub, git identity, API keys.
- The recommended first step for building, and which skill to use for it.

## Existing projects

- **"Make project X available on my phone"**: run step 7 with that folder, wherever it is. Add `-PermissionMode <mode>` if he wants a different mode.
- **Projects created before this setup** (outside the projects root): leave them exactly where they are. Do not move, rename, restructure or register them, and do not suggest doing so.
- **Archiving** a project inside the root: move its folder to `<root>\_archive` and set its status in `PROJECTS.md` to `archived`. Ask first.

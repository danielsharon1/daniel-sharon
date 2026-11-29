---
name: new-project
description: Start a new project for Daniel the standard way - run one up-front intake interview, create the project folder under his projects root on his Windows PC, scaffold CLAUDE.md, brief and git, then start Remote Control so the project is reachable from the Claude mobile app. Use whenever he asks to open, start, create or set up a new project, in Hebrew or English (for example "פרויקט חדש", "תפתח פרויקט", "new project"). Also use when he asks to make an existing project available on his phone.
---

# New project

Daniel wants every project in one predictable place, briefed properly before work starts, and reachable from his phone. Follow these steps in order. Talk to him in Hebrew; write files, code and commit messages in English.

## 0. Where you are running

- **Windows PC** (local session, or a Remote Control session opened from his phone, which still runs on the PC): do the full flow.
- **Cloud container** (Linux, no access to his PC): you cannot create folders on the PC. If `list_computer_folders` / `request_computer_folder` are available and list his projects root, request it. Otherwise run the intake (step 1) anyway, save the brief where he can read it, and tell him in one line to open the **Projects HQ** Remote Control session in the Claude app and say "new project" there to finish.

Projects root: read `projectsRoot` from `config.json` next to this file. If it is missing, use `%USERPROFILE%\Projects`. Never create a project folder anywhere else (Desktop, Downloads, Documents, OneDrive) unless he explicitly asks for that.

## 1. Intake: one round, before creating anything

First take everything already stated in his request. Ask only what is still missing, all together in one round. Use `AskUserQuestion` when available (up to 4 questions per call, so two calls are fine). Otherwise send a single numbered list. Every question carries a recommended default, so "default" or "תחליט אתה" is a valid answer.

Core questions:
1. **What and why**: what it is, what problem it solves, for whom.
2. **Type**: app/web, plugin (audio/music tech), automation/agent/script, music, content (video/social/visual), business/product, research, other.
3. **MVP**: what must work in the first usable version, and how he will judge success.
4. **Audience**: just him, his team at work, or a public product (and if public, how it makes money).
5. **Platform and stack**: constraints or preferences, or "you decide".
6. **Integrations and accounts**: APIs, data sources, services, API keys he will need, budget for paid services.
7. **Timeline and priority**.
8. **GitHub**: create a private repo now? Default: no, local git only; push later.
9. **Existing material**: files, references, links, designs.

Add up to 3 follow-ups that fit the type, and only those:
- **Plugin**: effect or instrument, formats (VST3/AU/CLAP), framework (JUCE?), target DAW (Cubase), Windows/macOS.
- **App/web**: web, mobile or desktop; login and payments; hosting.
- **Automation/agent**: trigger (schedule or event), where it runs (PC, cloud, GitHub Actions), how it notifies him.
- **Music**: genre, BPM and key, deliverables and export formats, release date.
- **Content**: platform, format and length, language and captions, publishing cadence.
- **Business/product**: who would pay, existing alternatives, how he will check demand before building much.

Then reply with:
- A short brief (5-8 bullets) and the proposed folder name: kebab-case English, ASCII only, at most 50 characters (for example `vortex-sample-pack`).
- Your honest critique: weak assumptions, risks, and a simpler path if there is one.
- One question: approve the brief and the name?

Create nothing until he approves. If he changes something, adjust and continue without another full round.

## 2. Create the folder

Run the scaffold script (it works from Git Bash or PowerShell). `${CLAUDE_SKILL_DIR}` is this skill's folder, normally `%USERPROFILE%\.claude\skills\new-project`:

```
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "${CLAUDE_SKILL_DIR}/scripts/new-project.ps1" -Name <kebab-name> -Title "<Display Title>" -Type <app|plugin|automation|music|content|business|research|other> -Description "<one line, English>"
```

The script refuses to overwrite an existing folder. If it reports that the folder exists, stop and ask him: open the existing project, or pick another name. It prints one JSON line with `path`, `git` and `registry`. It creates:

```
<root>\<name>\
  CLAUDE.md          stub: you replace it in step 3
  README.md
  .gitignore
  docs\BRIEF.md      stub: you replace it in step 3
  docs\DECISIONS.md
```

It also adds a row to `<root>\PROJECTS.md`, the index of all projects.

## 3. Write the project files

Replace the stubs using his answers:

- `docs/BRIEF.md`: every intake answer in full, the open questions, the risks and your critique, and the agreed MVP.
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

## Integrations and secrets
- Name the env vars only. Values go in `.env` (git-ignored); document the names in `.env.example`.

## Working rules
- Talk to Daniel in Hebrew; code, docs and commit messages in English.
- Full brief: docs/BRIEF.md. Record significant decisions in docs/DECISIONS.md.

## Status
- Phase: intake done. Next step: <next step>
```

Then make the first commit in the project folder: `git add -A && git commit -m "Initial project scaffold"`. If git reports that the user name or email is not set, skip the commit and tell him. Never set his git identity yourself.

GitHub: only if he said yes in the intake, and only if `gh auth status` succeeds, run `gh repo create <name> --private --source . --remote origin --push`. Otherwise leave it for later.

## 4. Open Remote Control for the project

```
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "${CLAUDE_SKILL_DIR}/scripts/start-remote.ps1" -Path "<project path>" -Name "<Display Title>"
```

This opens a new PowerShell window on the PC running `claude remote-control` in the project folder. The project then appears in the Claude app (Code) under its title, and he can open sessions there from his phone. On first use Claude Code asks "Enable Remote Control? (y/n)" in that window once. The current session stays in its old folder, so further work on the project belongs in the new session, where the project's CLAUDE.md loads.

If the script says `claude` is not found, tell him to run `claude --version` in a new terminal, and to install Claude Code if the command is missing.

## 5. Report (Hebrew, short)

- The project path, and what was created.
- How to reach it from the phone: Claude app, Code, the "<Title>" session.
- What, if anything, needs action from him (GitHub, git identity, API keys).
- The recommended first step for building.

## Existing projects

- **"Make project X available on my phone"**: run step 4 with that folder, wherever it is.
- **Projects created before this setup** (outside the projects root): leave them exactly where they are. Do not move, rename, restructure or register them, and do not suggest doing so.
- **Archiving** a project inside the root: move its folder to `<root>\_archive` and set its status in `PROJECTS.md` to `archived`. Ask first.

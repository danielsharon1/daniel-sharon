<!-- BEGIN claude-setup:new-project (managed by claude-setup/install.ps1; edits inside this block are replaced on reinstall) -->
## Projects: default workflow

- Every project lives in its own folder under `{{PROJECTS_ROOT}}`, named in kebab-case English (for example `vortex-sample-pack`). `PROJECTS.md` in that folder indexes all projects, and finished projects go to its `_archive` folder.
- When Daniel asks to open, start or create a new project, in any wording, Hebrew or English ("פרויקט חדש", "תפתח פרויקט", "new project"), use the `new-project` skill. It runs the full intake up front, creates the folder, writes CLAUDE.md and docs/BRIEF.md, and starts Remote Control so he can work on the project from his phone.
- Never create project folders elsewhere (Desktop, Downloads, Documents, OneDrive) unless he explicitly asks for that.
- To make an existing project reachable from his phone, start Remote Control for its folder with the `new-project` skill's `start-remote.ps1`. Do not copy the folder.
<!-- END claude-setup:new-project -->

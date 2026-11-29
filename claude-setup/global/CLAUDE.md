<!-- BEGIN claude-setup:new-project (managed by claude-setup/install.ps1; edits inside this block are replaced on reinstall) -->
## Projects: default workflow

- **Where projects live**: every project has its own folder under `{{PROJECTS_ROOT}}`, named in kebab-case English (for example `vortex-sample-pack`). `PROJECTS.md` there indexes all projects, and finished projects go to its `_archive` folder. Never create project folders elsewhere (Desktop, Downloads, Documents, OneDrive) unless Daniel explicitly asks for that.
- **At the start of every new conversation**, check whether Daniel is starting a new project. Signals: "פרויקט חדש", "new project", or a first message describing something new he wants to build or make (app, plugin, automation, track, content, business idea) that is not about the current folder's project.
  - Clearly new: say in one line that you are opening a folder for it and turning on Remote Control, then follow the `new-project` skill.
  - Not sure: ask one short question first ("זה פרויקט חדש?").
  - Questions, one-off tasks and work on an existing project: just help.
- **The `new-project` skill** runs the intake up front. It then recommends connectors, plugins and skills (installed ones that fit, plus at most 3 worth downloading), asks whether to auto-approve in the project, creates the folder, and starts Remote Control.
- **Existing projects from before this setup** stay exactly where they are. Never move, rename or restructure them. To make one reachable from his phone, start Remote Control for its folder with the skill's `start-remote.ps1`.

## Browser logins

- If a login, SSO, captcha or "sign in to continue" wall blocks you in the built-in browser or in a web fetch, switch to Claude in Chrome (the external Chrome, `mcp__claude-in-chrome__*` tools). Daniel's Chrome on this PC is already signed in to his accounts.
- Load the `chrome-browser` skill first and work in a new tab.
- Never type passwords or 2FA codes yourself. If the Chrome extension is not connected, tell him in one line.
<!-- END claude-setup:new-project -->

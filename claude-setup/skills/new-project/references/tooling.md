# Tooling recommendations for new projects

Use this in step 2 of the new-project skill. Daniel's account changes over time, so check what is actually available before recommending. The lists below are a starting point, not the truth.

## Check what exists

- **Connectors** (claude.ai MCP connectors such as Gmail or GitHub): use `ListConnectors` if available, otherwise `/mcp`. If a connector is missing, `SuggestConnectors` shows Daniel a connect card. Otherwise he connects it in claude.ai or Claude Desktop, under Settings > Connectors; you cannot do the OAuth for him.
- **Plugins** (Claude Code plugins): use `ListPlugins` / `SearchPlugins`, otherwise `/plugin`. Install with `SuggestPluginInstall` when available, otherwise `/plugin install <name>@<marketplace>`.
- **Skills**: the skill list in your context shows what is installed. Search for new ones with `SearchSkills` / `SuggestSkills` when available. On claude.ai, skills live in Settings > Capabilities.

## Keep usage down

- **Skills are cheap**: only their one-line description sits in context until one is used. Recommending a good skill costs almost nothing.
- **Connectors and MCP-based plugins cost on every request**: their tool definitions add context to each request. Connect only what this project will really use, and disable the rest in `/mcp`.
- **Prefer tools already on the PC** (git, gh, node, python) over an MCP server that does the same thing.
- **Recommend at most 3 new downloads**, each with one line on why it fits this project. Prefer official or widely used sources. Skip a download if an installed skill already covers the job.

## Starting points by project type

Recommended items come first. **Have** means it was available the last time this file was updated; verify it anyway.

| Type | Connectors | Skills (have) | Look for / download |
|---|---|---|---|
| app / web | GitHub, Supabase (DB, auth), Figma (design) | frontend-design, web-artifacts-builder, product-team-gates, product-review-cycle, screen-demo-video, dataviz | A testing skill for his stack (e.g. Playwright). Use Claude in Chrome to test logged-in flows |
| plugin (audio) | GitHub | product-team-gates, screen-demo-video (plugin demo), short-form-video (promo) | A JUCE / C++ / CMake skill or plugin, if a reputable one exists |
| automation / agent | Gmail, Google Calendar, Google Sheets, Google Drive, GitHub (Actions), Supabase | claude-api (if it calls Claude), mcp-builder, product-team-gates | Only if the stack needs one |
| music | Spotify (references), Magnific (artwork, visuals, audio tools), Canva (covers, social), Google Drive (stems) | canvas-design (cover art), short-form-video (track reels), algorithmic-art (visualizers) | Usually none |
| content | Canva, Magnific, Figma, Google Drive | short-form-video, screen-demo-video, canvas-design, theme-factory | Usually none |
| business / product | Google Docs, Sheets, Drive, Gmail, Calendar, Claude Docs | deep-research, docs, doc-coauthoring, xlsx, pptx, product-team-gates | Usually none |
| research | Google Drive, Google Docs, Claude Docs | deep-research, docs, dataviz, pdf | Usually none |

Useful in every project: `product-team-gates` (stage gates while building), `product-review-cycle` (a full review before release), `skill-creator` (turn a workflow that repeats into a skill), and `/code-review` and `/security-review` before shipping code.

## Browser logins

If a site login blocks you in the built-in browser, switch to Claude in Chrome: Daniel's Chrome is already signed in. Load the `chrome-browser` skill first.

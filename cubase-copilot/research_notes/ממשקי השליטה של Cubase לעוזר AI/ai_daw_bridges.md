# AI assistants and AI-to-DAW bridges, with a focus on Cubase (state as of 28 Nov 2026)

Scope note: Direct fetches were possible only for github.com / raw.githubusercontent.com and forums.steinberg.net (raw Discourse threads). All other sites (MusicRadar, MusicTech, SOS, arXiv, vendor help centers, image-line.com, suno.com, uaudio.com) were blocked, so facts from them come from web-search result snippets and are marked "(search snippet)". GitHub star counts and "last updated" dates were read via `gh search repos` on 2026-11-28. Note a naming trap: "Cubase AI" is also the name of Steinberg's bundled entry-level edition (e.g. "Cubase AI 16"), so searches for "cubase ai" return projects about that edition, not artificial intelligence.

## 1. Cubase-specific AI assistants, MCP servers, voice tools and "copilots": what exists, how it works, what was shelved

### Takeaway
As of Nov 2026 there is no official Steinberg AI assistant, MCP server or scripting SDK. Cubase 16 (4 Nov 2026) kept MIDI Remote API 1.3 and added a non-AI "Quick Help". A burst of community Cubase MCP servers appeared in Jun–Nov 2026. Every serious one uses the same route: an external process talks over virtual MIDI ports (loopMIDI on Windows) to a MIDI Remote JS script inside Cubase. SysEx carries request/response, CC or NRPN carries fast writes, and DirectAccess (API 1.2+) does tree and plugin-parameter discovery. Some add Mackie Control, AutoHotkey keystrokes or undocumented native hooks. The hard walls are the same in every project: no track rename, no direct MIDI-event or part insertion, no marker or event read, and commands that open modal dialogs. The best-known "shelved" Cubase AI assistant was abandoned for REAPER, but its author later admitted he had underestimated DirectAccess.

### Cited Findings

**Official Steinberg status**
- Cubase 16 was announced on the Steinberg forum by Matthias Quellmann on 2026-11-04 ("immediate availability"). The announcement does not mention any AI assistant or API — [Steinberg forum: Cubase 16 out now!](https://forums.steinberg.net/t/1044958)
- Cubase 16's headline features are six-stem separation (vocals, drums, bass, piano, guitar, other; Pro-only), Instrument Stacks, a redesigned Audio Pool, a new Settings window with search, and "Quick Help". Quick Help is a context-sensitive help panel. The sources do not describe it as AI, and Steinberg says it will expand in later updates (search snippet) — [Production Expert](https://www.production-expert.com/production-expert-1/steinberg-cubase-16-adds-instrument-stacks-six-stem-separation-and-omnivocal-basic); [Notebookcheck](https://notebookcheck.net/Cubase-16-adds-six-part-stem-separation-and-AI-vocals.1442941.0.html). One web summary called Quick Help an "AI contextual assistant" ([Skippy Studio](https://skippystudio.nl/2026/11/cubase-16-is-out/), via search snippet). That conflicts with the other coverage and should be treated as unverified.
- NeoCP's README says "Cubase 16 still uses MIDI Remote API 1.3". New Cubase 16 commands (6-stem separation, Strum, Stretch Selection, Instrument Stacks) can be bound by name, and Cubase 16 Pro has 16 sends per channel — [neox69/NeoCP README](https://github.com/neox69/NeoCP)
- A user reaction to Cubase 16: "Thank god no AI slop." Several others called the update underwhelming at a $99 upgrade price — [Steinberg forum: Cubase 16 out now! (#40, #59)](https://forums.steinberg.net/t/1044958)
- Steinberg posted a user survey in June 2026 with "lots of AI integration questions" (user report) — [Steinberg forum #124](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/124). A user said in Sept 2026 they were "fairly positive (based on the recent questionnaire) we will see this soon" (speculation) — [Native JS/Python Extension SDK thread](https://forums.steinberg.net/t/native-javascript-python-extension-sdk-for-cubase-16-ai-claude-code/1033961)
- A Nuendo user reports that Steinberg people told him "Cubase was never built for API or scripting" — [Steinberg forum #162](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/162)
- In "Any plans for a Cubase MCP Server?" (Feb–Sep 2026) there is no Steinberg staff answer — [Steinberg forum](https://forums.steinberg.net/t/any-plans-for-a-cubase-mcp-server/1024598)

**The "shelved" Cubase AI assistant, and what the MIDI Remote API can really do**
- Thread "Full Scripting API for Cubase – The AI Integration Gap Is Now a Competitive Threat" (started 2026-03-10, still active Nov 2026). The OP ("Glorious", a developer on Cubase 14 Pro) built a local AI mixing assistant. It analyzes audio, detects frequency masking and applies EQ/compression through natural language. He "had to abandon Cubase entirely and switch to REAPER" and said he had "a detailed architectural plan for a Cubase AI assistant that I had to shelve due to API limitations" — [Steinberg forum #1](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258)
- The OP's original claims about the MIDI Remote API: ~50–100 functions, sandboxed ES5 JS, MIDI-only I/O, no HTTP/WebSocket/file I/O, cannot create tracks, insert plugins, iterate tracks, edit MIDI or audio events, or render. "MCP servers available: 0" — [Steinberg forum #1](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258)
- Correction from the forum's MIDI Remote expert "m.c":
  - Every parameter of an instrument or FX slot exposed to the DAW can be read and written. The "8 Quick Controls" limit is wrong.
  - Since Cubase 15, a VST can be selected into a slot via Direct Access without XML parsing.
  - Creating tracks is "not doable".
  - All tracks can be enumerated since Cubase 13.0.50. A code sample iterates mixer channels via `makeDirectAccess(mMixConsole)` and tag IDs (1024 = Name, 1027 = Mute) — [#3](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/3), [#8](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/8)
- DirectAccess on third-party VSTs: m.c shows `getParameterTagByIndex`, `getParameterTitle` and `getParameterDisplayValue` (human-readable values such as "2.4 kHz"). There is no official tag-ID reference ("I had to log all of them"). He published a 33-row track-tag table (e.g. 4013 Write Automation, 4000 Selected, 1025 Volume, 4101 Input, 4102 Output, 4002 Record Enable, 4113 freeze) — [#16](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/16)
- The OP then retracted part of his post ("my original post overstated the limitations"). His corrected scorecard:
  - Read session state: possible via Direct Access since CB13.0.50.
  - Read all plugin params: yes.
  - Set plugin params: yes — [#62](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/62)
- Another forum user reports building an app that can insert and bypass plugins, read/write all plugin params and list tracks via the API. He says requirements 1–4 of the OP (session state, plugin params read/write, insert/remove plugins) "work" — [#147–#148](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/148)
- Remaining walls, per m.c (Nov 2026): "MR API exposes the Mixer/Transport/Control Room while Reaper SDK goes beyond that, exposing 99% of the environment." Parts, takes and events cannot be read ("we simply can't do such things using the MR API, and I don't even think that MR is the way to go") — [#165](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/165)
- Steinberg's "SKI remote" (Bonjour-based) was sniffed by m.c. It offers little beyond MIDI Remote except sharing part positions and lengths. Steinberg also has an NDA-protected deeper API used by EUCON/Nuage vendors (user report). An older Steinberg SDK for third-party manufacturers "is no longer available" — [#71](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/71), [#13](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/13), [#111](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/111)
- m.c's proposed path: extend MIDI Remote so it can build and run PLE/MLE (Project/MIDI Logical Editor) presets on the fly. He notes virtual-port MIDI is fast enough for an external app to drive such edits. He built a typed "Key Commander / jump bar" app that executes commands through MIDI Remote, and said "it's trivial (to me) to include an AI bot" — [#84](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/84); [A Key Commander for Cubase (Jump Bar), Oct 2025](https://forums.steinberg.net/t/a-key-commander-for-cubase-jump-bar/1011768)
- Proposal for a fast path: a natural-language layer that translates instructions into PLE operations ("The PLE stays the engine; AI becomes the interface") — [#135](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/135)
- A user reports Claude building his orchestral template overnight through screenshot/click computer-use. He calls the process "so much more painful than it needs to be" and is considering leaving Cubase after 20+ years — [#152](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/152)
- A forum user ("greeser", #156) said he was building "DAW MCP for Cubase". The post is no longer retrievable and no repo was shared in the thread — [#158 quoting #156](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/158)
- "Nuendo Agent MCP Demo [Under Development]" (June 2026, YouTube demo). The author plans a free release, but there had been no progress report by Oct–Nov 2026 — [Steinberg forum](https://forums.steinberg.net/t/1034323)

**Open-source Cubase MCP servers on GitHub (all community, none endorsed by Steinberg)**
- **neox69/NeoCP — "AI co-producer for Cubase"** (Cubase/Nuendo 13+, MIT, Win/macOS installers; claims Cubase 16 support) — [README](https://github.com/neox69/NeoCP); [Glama listing](https://glama.ai/mcp/servers/neox69/NeoCP)
  - Architecture: Claude ⇄ MCP stdio ⇄ Python ⇄ 3 virtual MIDI ports ("NeoCP to Cubase", "NeoCP from Cubase", "NeoCP Notes") ⇄ one MIDI Remote script "NeoCP – Bridge" (API 1.1–1.3).
  - The script creates ~2,700 virtual controls, each bound to a Cubase value (volume, send, EQ, parameter, command) and to a 14-bit NRPN. Writes go out as NRPN, "the most reliable write path". On a change, Cubase echoes the value plus its display text (e.g. "-6.02 dB") back over SysEx.
  - Requests (tempo, locators, bank actions, DirectAccess) travel as JSON in chunked 7-bit SysEx and are processed in `mOnIdle`.
  - 87 tools, including `search_commands` / `execute_command` over 1,454 Cubase commands, `review_project`, `load_plugin` (Cubase 15+), `set_plugin_parameter` by name, `write_automation`, `listen_to_cubase` and `run_selftest`, which undoes its own changes.
  - Notes are written by playing them in: select the track, arm it, pre-roll, optionally double the tempo, play the notes on the Notes port, then restore and quantize. This works around "The MIDI Remote API does not allow inserting MIDI events into parts".
  - Automation is written by putting Cubase into Auto-Latch and streaming 40 values/s during playback. The fader dB curve is calibrated once per session.
  - Listening needs a loopback (VB-Cable on Windows) and gives LUFS, true peak, spectrum, key and chords.
  - Tests run the real JS script inside a Node mock of the MIDI Remote API.
  - Stated limits: cannot rename tracks or write notes directly; some commands open dialogs; the API exposes no markers or project events.
  - Compatibility: Cubase 12 (API 1.0) gives mixer, transport and commands only; 13.0 (1.1) adds everything except DirectAccess; 13.0.50 (1.2) adds DirectAccess; 15.0.20 (1.3) adds plugin loading, parameter types and `canPerform`.
- **yokadeeds-dev/yoka-cubase-mcp** (created 2026-06-07, updated 2026-11-23, 9★, AGPL-3.0 + commercial licence, Windows production-tested, macOS stub) — [README](https://github.com/yokadeeds-dev/yoka-cubase-mcp); [User Guide](https://github.com/yokadeeds-dev/yoka-cubase-mcp/blob/HEAD/docs/USER_GUIDE.md)
  - 64 tools across three bridge layers: Mackie Control Universal over loopMIDI with closed-loop verification (`verified: true/false`); an AutoHotkey hotkey bridge for ~1,559 unbound commands and macros, behind a window-focus guard; and MIDI-send for notes and plugin parameters via MIDI Remote `makeValueBinding`.
  - Ships a CC map for all 91 Steinberg stock plugins. Third-party plugins must be scanned by the user.
  - Tools carry safety "zones": green = read-only; yellow = mutates and is undoable with Ctrl+Z; red = destructive or needs explicit intent (`transport_record`, `save_project`). Mutating tools support `dry_run`.
  - A paired "skill" is sold or distributed on Agensi.
- **hedidjs/cubase-mcp** (created 2025-11-14, the earliest found, 13★, MIT, macOS-only)
  - Generic Remote with one-way CC (CC91–95 transport, CC7/10 volume/pan for 8 tracks, CC20–38 mute/solo), plus MIDI file generation (chords, bass, melody, drums) that the user imports by hand.
  - The README is bilingual Hebrew/English, with Hebrew example prompts (e.g. "תפעיל playback בקיובייס").
  - Self-listed limits: importing MIDI cannot be automated; adding VSTs and advanced mixing need manual work — [README](https://github.com/hedidjs/cubase-mcp)
- **ieee0824/cubase_mcp** (Rust, created 2026-08-15; tested on Cubase 13.0.30 macOS) — [README](https://github.com/ieee0824/cubase_mcp)
  - A 6-tool MVP (status, play, stop, record, get_transport, capabilities) over "Bridge Protocol v1 in 7-bit-safe SysEx".
  - It discovers the MIDI Remote instance ID. It returns `BUSY` if more than one Cubase instance is seen, "to avoid operating the wrong project".
  - After a response timeout the instance ID is invalidated and rediscovery is forced. A post-send timeout is treated as "result unknown".
  - It refuses port names that the Cubase side would not auto-detect.
- **PIXELHIZE/CubaseMCP** (TypeScript, created 2026-07-29, Windows) — [README](https://github.com/PIXELHIZE/CubaseMCP)
  - Registers 238 tools. Every capability is marked `testedWithRealCubase: false` until a real-Cubase evidence run proves it.
  - Explicitly excludes AutoHotkey, SendKeys, UI automation, OCR and mouse coordinates.
  - Unsupported operations return machine-readable errors (`NEEDS_CUBASE_SIDE_BRIDGE`, `BLOCKED_BY_CUBASE_API`, `BLOCKED_BY_NO_HEADLESS_API`).
  - It lists project open/save, track create/rename, MIDI note editing and render as "unknown or companion-bridge-required".
- **S4kuzy0/cubase-mcp** (Python, Windows, Codex-oriented; development moved to a merged repo, Nov 2026) — [README](https://github.com/S4kuzy0/cubase-mcp)
  - DirectAccess writes "re-check track, object identity and old value" before writing. Track writes use the latest track-list version.
  - Native MIDI import was tested on a Cubase LE 16 project copy and verified by reading back the saved CPR. Only a recognized RIF2 layout is supported.
  - WAV export goes through the export dialog with a bounded fallback.
  - After a cold start it sometimes got `NO_CUBASE_FEEDBACK`, which "Reload Scripts" fixed.
- **Asakitan/CubaseMCP** (Node, Windows, "Cubase AI 16" edition, created 2026-11-11) — [README](https://github.com/Asakitan/CubaseMCP)
  - Launches its own Cubase on an isolated desktop and never sends keyboard or mouse input.
  - Audio export uses a host "NonUI" exporter. Track/part/note read and edit use native host interfaces found by DLL probing (undocumented, reverse-engineered).
  - Commands that pop dialogs are removed from the whitelist, because "host prompts cannot be answered".
  - After a timeout, results are recorded as `unknown`, "no retry, no replay".
- **jehandy/cubase-mix-bot** (Cubase 13 Pro, macOS IAC, MIDI Remote API v1): selected-track mixer, an 8-channel bank, and WAV mixdown analysis — [README](https://github.com/jehandy/cubase-mix-bot)
- **ryusei01/CubaseAIMCP** ("Cubase AI Mix Advisor", Nov 2026): a custom VST3 "Audio Tap" on Stereo Out copies audio to shared memory, and Python computes LUFS/FFT and asks GPT for advice. It was built because WASAPI loopback could not capture Cubase on a Steinberg UR22. It uses yoka-cubase-mcp for control — [README](https://github.com/ryusei01/CubaseAIMCP)
- **pinklightultra/cubase-mcp** targets Cubase 15 with process/window control and transport key emulation (search snippet; README not retrievable) — [GitHub](https://github.com/pinklightultra/cubase-mcp)
- Others found with no README or very small scope: GPSstub/Cubase-MCP-for-claude (Nov 2026, "not for equip track vst"), alsskrl-ui/CubaseMixAI (Nov 2026), GingerStrings/music-production ("AI skill for editable native Cubase projects") — [gh search, 2026-11-28](https://github.com/search?q=cubase+mcp&type=repositories)
- Star counts on 2026-11-28 (from `gh search repos "cubase mcp"`): all Cubase MCP repos have 13★ or fewer. Ableton's ahujasid/ableton-mcp has 3,464★ — [GitHub search](https://github.com/search?q=cubase+mcp&type=repositories)

**Non-MCP Cubase tools relevant to an assistant**
- Studio Launcher (Oct 2026, free, macOS only, Cubase 15). It is a Cmd+Shift+P command palette that reads key commands and the plugin cache, and can run key commands, PLE presets and macros or drop a plugin into the next free insert slot. It works "via a small MIDI Remote script… instead of just sending keystrokes" — [Steinberg forum](https://forums.steinberg.net/t/1044256)
- Voice Command Assistant (VCA, 2020, Windows). It runs on VoiceAttack and maps "most of the shortcuts from the Steinberg online manual" plus voice tempo entry (50–190 BPM). It does not control plugins. It was originally made for physically disabled users — [Steinberg forum](https://forums.steinberg.net/t/voice-command-assistant-for-cubase-windows/140029)
- A "touch remote" WPF app (~4,800 assignable slots) is being built on MIDI Remote API 1.3. Its author plans a guided window that builds PLEs "from recipes and plain-language descriptions, with a preview of what the PLE will do before saving" — [#163, #173](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/173)
- Commercial "LIA" claims on its blog to be an AI assistant that "connects directly to Cubase" ([liaplugin.com](https://liaplugin.com/blog/ai-assistant-cubase/), search snippet). Directory listings describe LIA as controlling Ableton Live ([stackviv](https://stackviv.ai/ai-tools/lia), search snippet). Its Cubase support is unverified.
- A third-party review (search snippet) says "both Cubase MCP servers are macOS-only and rely on MIDI routing" — [chatforest review](https://chatforest.com/reviews/music-audio-production-mcp-servers/). That is outdated: NeoCP, yoka, PIXELHIZE, S4kuzy0 and Asakitan support Windows. An Oct 2026 guide said Cubase "ships no assistant" — [NOLVRA](https://nolvra.com/guides/does-your-daw-have-an-ai-assistant) (search snippet).

### Inferences
- The community has converged on what this project plans: a MIDI Remote script bridge, SysEx JSON request/response, CC/NRPN host-value bindings, and DirectAccess for discovery. NeoCP is the most complete reference design (87 tools, mock-API test harness, compatibility matrix). It would be the main prior art to study, and possibly to contribute to or differentiate from, since it is MIT-licensed.
- No existing Cubase project offers Hebrew voice control on Windows. hedidjs/cubase-mcp (Hebrew README, macOS, one-way CC) shows Hebrew-speaking demand but is technically shallow. Hebrew voice on Windows looks like an open niche.
- The "shelved" story is a cautionary tale with two lessons. Many claimed Cubase limits are wrong: plugin parameters, track iteration and plugin loading do work on API 1.2/1.3. The real walls are structural edits (create/rename tracks need commands or dialogs), event/part content, markers and render. Scope the action catalog around mixer, transport, commands, plugin parameters and slots, and treat everything else as a "macro/PLE/command plus verification" fallback.
- Projects that rely on keystroke injection (yoka's AHK layer, pinklightultra) need focus guards. Projects that rely on undocumented native DLL interfaces (Asakitan) or CPR parsing (S4kuzy0) are fragile across Cubase versions.

### Gaps
- No official Steinberg statement on an MCP server, assistant or scripting SDK was found. Survey results are not public.
- The current maintenance cadence of most Cubase MCP repos beyond their "updated" dates is unknown. Real-world reliability reports (issues, user reviews) were not collected.
- The NeoCP author's identity and real-world adoption are unknown. Its claims are self-reported.
- "DAW MCP for Cubase" (greeser) and the "Nuendo Agent MCP" demo have no public code found.

## 2. Other DAWs: how assistants and bridges talk to the DAW, catalog design, ambiguity, confirmation, undo, latency and cost

### Takeaway
Shipped in-DAW assistants in 2025–26 fall into two classes. One is help/Q&A only: Fender Studio Assistant, FL Gopher 2025, and Cubase Quick Help, which is not even AI. The other is "agentic operator for admin tasks": FL Studio 2026 Gopher (experimental), Suno Studio 2.0 Chat (beta) and Logic Pro 13 Assistant (beta, subscription). All agentic ones are labelled beta or experimental. They focus on organizing, naming, levels and routing, not composition, and are criticized for gimmickiness or garbled answers. Open-source bridges use the DAW's native scripting where it exists: ReaScript for REAPER, Remote Script/Live API/Max for Ableton, PTSL gRPC for Pro Tools, Remote Control+Lua for Dorico. Where it does not (FL, Studio One, Logic, Cubase), they use MIDI controller scripting, control-surface SDKs, Accessibility or file parsing. The recurring best practices:
- Make each action one undo step.
- Read back and verify every write.
- Start read-only or dry-run.
- Snapshot before and after changes.
- Treat a timeout as "unknown outcome".
- Keep the tool count small (dispatcher tools or profiles).

### Cited Findings

**Shipped commercial products**
- **FL Studio Gopher** (Image-Line)
  - FL Studio 2025 introduced Gopher as an LLM chat assistant grounded in the FL manual, with multilingual support — [AlternativeTo](https://alternativeto.net/news/2025/7/fl-studio-2025-introduces-gopher-an-ai-powered-assistant-for-answering-all-your-questions) (search snippet).
  - FL Studio 2026 turned it into an "agentic assistant that can access and make changes to your project". MusicRadar calls it the first major DAW to do so — [MusicRadar](https://www.musicradar.com/music-tech/you-can-now-control-fl-studio-with-an-ai-chatbot-from-inside-the-daw) (search snippet).
  - The manual labels it "Gopher Assistant Control (Experimental)". It is active only when the Gopher tab is open, and "when Gopher interacts with FL Studio, it works the same way MIDI scripting does" — [Image-Line manual](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/gopher/gopher_control.htm) (search snippet).
  - Reported actions: organize tracks, set track levels, route audio, set up sidechain, tidy the mixer. It is "limited rather than fully autonomous" and "not designed to make creative decisions" — [RouteNote](https://routenote.com/blog/fl-studio-2026-gopher-ai-production-assistant/); [aixploria](https://www.aixploria.com/en/ai-radar/fl-studio-2026-gopher-ai-mixer-routing/) (search snippets).
  - It is included at no extra cost for license holders, and Image-Line says it does not train on project data (search snippets, same sources).
  - A forum skeptic noted that Gopher's main demo example was "reversing audio samples" — [Steinberg forum](https://forums.steinberg.net/t/ai-assistant-for-function-and-preset-navigation/1033875)
- **Suno Studio 2.0** (released 2026-08-13)
  - "Studio Chat" is an agentic chatbot (beta) that controls the DAW. It can generate sounds, organize the project, edit MIDI and audio, and create custom plugins and synth presets. Examples: "bring all of the tracks down by 3dB", "add multiple plugins at once" — [MusicRadar](https://www.musicradar.com/music-tech/sunos-studio-2-0-adds-an-ai-chatbot-that-can-control-your-project-transform-sounds-and-generate-custom-plugins); [MusicTech](https://musictech.com/news/gear/suno-studio-2-0-upgrade-new-features/) (search snippets).
  - It is for Premier subscribers. Prices are reported inconsistently ($24/mo vs $30/mo or $24 annual; £18/mo). It has no DAW sync or plugin-host integration — [Suno help](https://help.suno.com/en/articles/13670529); [MBW](https://musicbusinessworldwide.com/suno-launches-studio-2-0-with-midi-support) (search snippets).
- **Fender Studio Pro 8.1** (June 2026)
  - "Studio Assistant" is an AI help tool that answers questions about features, workflows and troubleshooting from the documentation and knowledge base. It is a public beta for Pro+ subscribers only — [PreSonus support](https://support.presonus.com/hc/en-us/articles/46540794469005-Studio-Assistant-in-Fender-Studio-Pro-8-1-and-Higher); [MusicTech](https://musictech.com/news/gear/fender-studio-pro-8-1/) (search snippets).
  - SOS review: it "does occasionally utter garbled nonsense, and is bizarrely only available to Studio Pro+ subscribers" — [Sound On Sound review](https://www.soundonsound.com/reviews/fender-studio-pro-8-1) (search snippet).
  - It is a help tool, not a DAW operator.
- **Universal Audio LUNA 1.9** (July 2025) Voice Control
  - Wake phrase "Hey LUNA", with the command following within a few seconds. Mainly record/transport control, "to help musicians stay in the creative flow of a performance".
  - Runs locally with no cloud and no audio collected. Apple Silicon only, English only.
  - The user can choose a specific input for voice commands, which makes it "more responsive when recording in denser mixes".
  - Also added Instrument Detection, which auto-names and colours tracks — [UA press](https://www.uaudio.com/blogs/press/hey-luna-start-recording); [UA help](https://help.uaudio.com/hc/en-us/articles/39319582758676); [MusicRadar](https://www.musicradar.com/music-tech/universal-audios-free-daw-luna-updated-with-ai-powered-tools-including-voice-control-and-instrument-detection) (search snippets).
  - A Steinberg forum user says (Nov 2026) that UA released an SDK so users can have Claude modify LUNA, but that it "doesn't appear to go very deep into the Luna engine" (unverified hearsay) — [Steinberg forum](https://forums.steinberg.net/t/1047046)
- **Logic Pro 13** (Nov 2026)
  - "Assistant (beta)" is an agentic chatbot that "can control a project by adding tracks, opening plugins and adjusting levels". It runs on Apple models plus a third party (reported as OpenAI). It needs macOS 27, an Apple-Intelligence Mac, US English and an Apple Creator Studio subscription — [MusicRadar](https://www.musicradar.com/music-tech/apple-goes-all-in-on-ai-with-logic-pro-13-introducing-an-intelligent-assistant-that-can-control-your-daw); [MusicRadar on subscription](https://www.musicradar.com/music-tech/one-of-logic-pro-13s-biggest-new-features-can-only-be-had-on-subscription-is-that-fair-and-should-you-care) (search snippets).
  - Creator Studio costs $12.99/mo or $129/yr. Assistant use has a monthly cap, and extra capacity can be bought — [MacRumors](https://macrumors.com/2026/01/28/apple-creator-studio-now-available); [Notebookcheck](https://notebookcheck.net/Apple-Creator-Studio-Additional-AI-usage-costs-50.1446190.0.html) (search snippets).
  - A Steinberg forum user who tried it reports it is "great for project admin and housekeeping tasks… Track organisation, colouring, naming" but "can't create music, manipulate third party plugins, or edit midi". Another user mocked a demo in which it replaced vocals with a tambourine — [Steinberg forum](https://forums.steinberg.net/t/1045616)
- **Vienna Ensemble Pro 8.1** (June 2026) ships a public-beta MCP server. Claude, ChatGPT and Gemini can create, name and organize channels and folders and enable/disable sections in templates. It is a free update, but the user needs their own AI subscription — [VSL manual: AI Integration](https://www.vsl.co.at/manuals/vep8/vep-ai) (search snippet); [Steinberg forum #135](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/135)
- **Ableton Extensions SDK** (public beta 2026-06-02) is a free JS/Node toolkit for tools that run inside Live 12 Suite (12.4.5 beta+). Extensions can read and write Live Set structure, devices and arrangement, use the file system, and show a web-view UI. Ableton says it "wasn't created with this [AI] use case in mind" — [Ableton blog](https://www.ableton.com/en/blog/introducing-extensions-sdk); [MusicRadar](https://www.musicradar.com/music-tech/after-seeing-it-in-action-im-convinced-that-abletons-extensions-is-going-to-change-how-music-makers-use-live-forever) (search snippets).
- **Pro Tools**: Avid's PTSL scripting SDK (2022) and a 2026 "extension" GUI framework let third-party apps dock inside Pro Tools, for example to batch-import AAFs into template tracks (forum user descriptions) — [#109](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/109), [#176](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/176)

**Research / prototypes**
- **DAWZY** (REAPER)
  - Paper: arXiv:2512.03289, submitted 2 Dec 2025 (Elkins, Singh, Kieback, Blankenship, Amadasun, Chadha). There is an OpenReview version, "DAWZY: Human-in-the-Loop Natural-Language Control of REAPER", and a "NeurIPS_Dawzy_Poster" PDF, which suggests a NeurIPS 2025 workshop/poster rather than the main track — [arXiv](https://arxiv.org/abs/2512.03289v1); [OpenReview PDF](https://openreview.net/pdf?id=GUgut5mO52); [poster](https://sanchitsingh.com/documents/NeurIPS_Dawzy_Poster%20.pdf) (search snippets).
  - Pipeline: GPT-5 interprets intent, calls MCP tools (set FX params, get state, generate beat) and emits Lua ReaScript, which ReaPy executes. It "refreshes state before mutation" and wraps scripts in `Undo_BeginBlock`/`Undo_EndBlock` so changes are reversible. Input can be text, voice (Whisper) or humming (BasicPitch) — (search snippets of the arXiv/OpenReview pages above).
  - Results: 21-participant study. Ratings: Enjoyment 4.48, Learning 4.38, Collaboration 4.29, Usability 4.14, Control 3.81 (the lowest). Open-source LLMs reached only 25–50% success "often failing due to hallucinated or invalid ReaScript functions and mis-indexed parameters" (search snippet). A forum post claims "100% task success rate with GPT-5" — [#1](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258). An aggregator claims 78% vs 0% against an Ableton-MCP baseline — [emergentmind](https://www.emergentmind.com/topics/reaperai). These figures are unverified and partly conflicting.
  - Code: [soysaucewaso/DAWZY](https://github.com/soysaucewaso/DAWZY) uses two Lua actions loaded into REAPER (`get_state.lua`, `dynamic.lua`) and lets the LLM "run any of the 711 ReaScript API functions through lua code". It began as a Berkeley AI Hackathon 2025 project using OpenAI voice-to-voice, Claude for scripting and Beatoven for generation — [rrisic/DAWZY](https://github.com/rrisic/DAWZY)
- **Melosurf** (Ableton Live): a voice-controlled LLM assistant built as a Max for Live device ("a website embedded inside a M4L device") that acts through the Live API. It launches scenes, changes levels, opens windows and answers project questions. It is a prototype with a private-beta waitlist and pricing undecided — [MusicRadar](https://www.musicradar.com/music-tech/is-this-the-future-of-the-daw-melosurf-is-a-voice-controlled-ai-assistant-that-lets-you-talk-to-ableton-live); [Soundgale](https://soundgale.com/melosurf-voice-ai-assistant-for-ableton-live/) (search snippets).

**Open-source bridges in other DAWs (architecture and safety patterns)**
- **ahujasid/ableton-mcp** (created 2025-03-19, 3,464★, updated 2026-11-28, MIT) — [README](https://github.com/ahujasid/ableton-mcp)
  - An Ableton MIDI Remote Script opens a socket server. The protocol is JSON over TCP.
  - Remote Script 1.7.2 queues reads and writes and processes them on Live's main thread in `update_display`: at most 64 pending commands, 8 per callback, a 10 s timeout (60 s for imports).
  - "If an operation already started when its request times out, the error reports an unknown outcome: inspect Live's state before repeating a write."
  - Server and script do a version handshake.
  - Anonymous telemetry is on by default. Dataset recording (prompts, MIDI, names) is opt-in through MCP elicitation.
  - Stated limits: "Always save your work before extensive experimentation"; complex arrangements need smaller steps.
- **adamjmurray/producer-pal** (Ableton, Live 12.3+): an MCP server running in Node for Max inside a M4L device. It doubles as a REST API for Live. It cites accessibility, including voice control, as a design goal — [README](https://github.com/adamjmurray/producer-pal)
- **REAPER**:
  - shiehn/total-reaper-mcp: a Lua bridge in REAPER with Python MCP over file-based JSON IPC. It offers "tool profiles" because "many LLMs have tool count restrictions (e.g., Groq: 128, OpenAI: 128)" — [README](https://github.com/shiehn/total-reaper-mcp)
  - TwelveTake-Studios/reaper-mcp (188 tools, in the MCP Registry): "every change the AI makes is one named step in REAPER's undo history". Overwriting tools are flagged `destructive` "so a client can prompt first". File mode has "~50ms latency per call" — [README](https://github.com/TwelveTake-Studios/reaper-mcp)
  - mthines/reaper-mcp: snapshot before and after every change for one-click A/B; each edit is one undo step; write tools can dry-run. It loops snapshot → measure → decide → change → re-measure. "Ask it to explain before it acts" — [README](https://github.com/mthines/reaper-mcp)
  - wretcher207/reaper-daemon: "no network socket, no port": the agent drops JSON command files and a Lua script executes them inside undo blocks. `verify_change` measures before and after — [README](https://github.com/wretcher207/reaper-daemon)
  - dschuler36/reaper-mcp-server is "read-only by design", parsing .RPP files plus audio analysis — [README](https://github.com/dschuler36/reaper-mcp-server)
  - bonfire-systems/reaper-mcp (61 tools) uses python-reapy's "distant API" — [README](https://github.com/bonfire-systems/reaper-mcp)
- **Logic Pro** (no public API):
  - koltyj/logic-pro-mcp combines 5 macOS channels with latencies: CoreMIDI <1 ms, Accessibility ~15 ms, CGEvent <2 ms, AppleScript ~200 ms, OSC <1 ms. It has fallback routing and only "8 dispatcher tools + 7 resources, ~3k context tokens. Not 100+ individual tools" — [README](https://github.com/koltyj/logic-pro-mcp)
  - MongLong0214/logic-pro-mcp (223★) is "fail-closed": "every write is checked against what Logic reports back". Only programmatically verifiable channels report `ready`. Its doctor is read-only — [README](https://github.com/MongLong0214/logic-pro-mcp)
- **Studio One / Fender Studio Pro**: NeanderthalMan/studio-one-mcp. "Studio One has no public API, no OSC, and no network scripting." It combines offline parsing of the .song file (zip of XML) with a control-surface device written in Studio One's JS device SDK, answering through a file mailbox. Its README warns to "check the result rather than counting undo steps". Some actions (sends to existing bus) "are not reliably undone". Mix and plugin "snapshots" stand in for presets — [README](https://github.com/NeanderthalMan/studio-one-mcp)
- **FL Studio**: karl-andres/fl-studio-mcp (311★) uses the MIDI Controller Scripting API over loopMIDI. It "cannot load plugins — the FL Studio scripting API does not support loading new VST/AU plugins" — [README](https://github.com/karl-andres/fl-studio-mcp). synopsys0/postfader "starts read-only, so nothing changes until you ask for an edit" — [README](https://github.com/synopsys0/postfader-fl-studio-mcp)
- **Pro Tools**: skrul/protools-mcp-server uses the official PTSL gRPC API. It is read-only by default, and permission groups (`ALLOW_WRITES`: memory, clipboard, export, track_structure, session, recording) must be enabled explicitly. MIDI clip positions are unavailable via PTSL — [README](https://github.com/skrul/protools-mcp-server)
- **Bitwig**: WeModulate/bitwig-mcp-server uses Bitwig's OSC controller ("work in progress") — [README](https://github.com/WeModulate/bitwig-mcp-server). ptaczek/daw-mcp uses a Bitwig extension (port 8181) and Ableton (8182) for cross-DAW MIDI clip read/write — [README](https://github.com/ptaczek/daw-mcp)
- **Dorico** (Steinberg sibling product): kulbiq/mka142 doricomcp uses Dorico's Remote Control plus built-in Lua. "Every edit appears in Dorico as one ordinary undo step, and it is read back and checked; if the check fails, the edit is undone at once" — [README](https://github.com/kulbiq/doricomcp)

### Inferences
- Shipped agentic assistants converge on the same "safe" scope: track organization, naming, colours, levels and routing, plus Q&A grounded in the manual. That matches what the MIDI Remote API can actually do in Cubase (mixer, transport, commands, plugin parameters). A Cubase assistant can credibly reach parity with Gopher 2026 and Logic 13 on admin tasks. It cannot easily reach parity on MIDI editing or composition.
- Patterns worth adopting:
  - Ableton-mcp's main-thread queue and "unknown outcome on timeout".
  - Dorico-mcp and MongLong's read-back-and-verify-or-undo.
  - Pro Tools MCP's read-only default with permission groups.
  - mthines' before/after snapshots.
  - koltyj's few dispatcher tools to save context.
- Every agentic product is beta or experimental, and reviewers note errors ("garbled nonsense", "Control" rated lowest in DAWZY). Users will expect visible confirmation and easy undo.
- DAWZY's finding that weaker LLMs hallucinate API functions argues for a closed, validated action catalog (fixed tool schemas and enums of command names) rather than free-form code generation. That suits Cubase anyway, since MIDI Remote cannot accept arbitrary code at runtime.

### Gaps
- The exact Gopher 2026 action list, its confirmation/undo UX and its LLM provider could not be read: image-line.com is blocked and only snippets were seen.
- Latency and cost figures for Gopher, Suno Chat and the Logic Assistant were not found. The Logic Assistant's extra-capacity price is unclear from the snippet.
- The DAWZY paper's task-level success rates and latency were not read in full (arXiv blocked).
- Fender Studio Pro+ subscription price was not found.

## 3. Plugin understanding: identifying or classifying plugins by audio analysis, and text-to-audio preset search

### Takeaway
No existing project was found that identifies unknown plugins by rendering test signals end-to-end inside a DAW-assistant pipeline. Cubase assistants instead rely on host-reported metadata: plugin names and vendors per slot via DirectAccess or MIDI Remote, parameter names and display values, and hand-made parameter maps for popular plugins. Research tools offer building blocks for offline probing (Spotify pedalboard, DawDreamer) and for text-to-sound preset search (LAION-CLAP, as in SynthScribe and CLAP-Search). Both have known reliability limits.

### Cited Findings
- NeoCP lists "which plugins are loaded" with name and vendor per slot, sets parameters by name (e.g. "Threshold of the Compressor to −18 dB"), and lists available plugins — [NeoCP README](https://github.com/neox69/NeoCP)
- yoka-cubase-mcp ships a CC map for 91 Steinberg stock plugins, which are identical across Cubase 15 installs. Third-party plugins are scanned via `nicker_sync_plugins_from_cubase`. Gotchas:
  - The scan fires only on a real track switch.
  - Waves-style plugins expose MIDI-Learn placeholder parameters ("Control 14") next to real ones.
  - Some plugins expose only Bypass.
  - `value_pct` is travel position, not musical units.
  - Instruments are reachable only through 8 Quick Controls in their approach — [yoka User Guide](https://github.com/yokadeeds-dev/yoka-cubase-mcp/blob/HEAD/docs/USER_GUIDE.md)
- This contradicts m.c, who says DirectAccess reaches every exposed parameter of instrument and FX slots — [Steinberg forum #3](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/3). The difference is likely binding method (value binding vs DirectAccess), but this is unverified.
- REAPER projects keep curated, verified parameter maps for specific plugins (Pro-Q 4, Pro-C 3, Odeholm Thall, Archetype Misha Mansoor X) — [reaper-daemon README](https://github.com/wretcher207/reaper-daemon). mthines/reaper-mcp ships a curated read-only knowledge set and accepts user plugin records as pull requests — [README](https://github.com/mthines/reaper-mcp)
- S4kuzy0/cubase-mcp reads instrument plugins from Cubase's local VST3 cache (`cubase_list_vst3_instruments`) — [README](https://github.com/S4kuzy0/cubase-mcp). Studio Launcher reads the Cubase plugin cache to insert plugins by name — [Steinberg forum](https://forums.steinberg.net/t/1044256)
- Spotify pedalboard exposes `plugin.is_effect` for loaded external plugins, which distinguishes instrument from effect without rendering — [pedalboard API docs](https://spotify.github.io/pedalboard/reference/pedalboard.html) (search snippet)
- A DAFx 2026 paper on Linux VST3 compatibility reports pedalboard loaded 56/96 plugins (58.3%) while DawDreamer fully worked with 74 (77.9%). Offline probing therefore has to handle load failures, silence and crashes — [DAFx26 paper 56](https://www.dafx.de/paper-archive/2026/papers/DAFx26_paper_56.pdf) (search snippet). DawDreamer keeps a plugin compatibility wiki — [DawDreamer wiki](https://github.com/DBraun/DawDreamer/wiki/Plugin-Compatibility)
- Classifying guitar effects by feeding specific test signals and extracting features from the output is an established research technique — [Comunità et al. 2021](https://mcomunita.github.io/files/comunita2021guitarfx-paper.pdf) (search snippet). Open-Amp builds synthetic data for audio-effect foundation models — [arXiv 2411.14972](https://arxiv.org/pdf/2411.14972) (search snippet)
- **SynthScribe** recorded and embedded 3,529 synth preset sounds with LAION-CLAP for multimodal text/audio search, and evaluated how well CLAP searches synth sounds — [arXiv 2312.04690](https://arxiv.org/html/2312.04690v2) (search snippet). TimbreCLIP evaluated text-to-synth-patch retrieval — [ml4cd2023 paper](https://neuripscreativityworkshop.github.io/2023/papers/ml4cd2023_paper31.pdf) (search snippet)
- CLAP-Search (text-to-sound-effects without human annotations) showed "significantly enhanced productivity and reduced frustration" vs the BBC SFX library in a user study — [arXiv 2504.15575](https://arxiv.org/html/2504.15575v1) (search snippet). Text2FX uses CLAP embeddings for text-guided audio effects — [arXiv 2409.18847](https://arxiv.org/html/2409.18847v2) (search snippet)
- A DAFx 2026 paper argues CLAP-style text descriptions are "coarse, subjective, and require labor-intensive human labels" — [DAFx26 paper 33](https://www.dafx.de/paper-archive/2026/papers/DAFx26_paper_33.pdf) (search snippet)
- User demand in Cubase forums: "Find a warm analog pad", "Show similar sounds to this preset", "show me the bass presets I use most often" — [Steinberg forum](https://forums.steinberg.net/t/ai-assistant-for-function-and-preset-navigation/1033875). Also "A browser that recognizes if a sample is a one shot, a loop, drums, bass… categorizes and labels it" — [Steinberg forum #12](https://forums.steinberg.net/t/1045616). A skeptic pointed to Sononym (similarity-based sample browser) and existing MediaBay tags — [Steinberg forum #12](https://forums.steinberg.net/t/ai-assistant-for-function-and-preset-navigation/1033875)

### Inferences
- For a Cubase assistant, the cheapest reliable "plugin understanding" layers are, in order:
  1. Host metadata: DirectAccess slot plugin names and vendors, parameter titles and display values.
  2. The Cubase VST3 cache and plugin manager for the installed inventory.
  3. Curated maps for common plugins (Steinberg stock plugins plus popular third-party ones).
  4. Offline audio probing (pedalboard or DawDreamer rendering impulse, sweep and noise) only for unknown plugins, expecting roughly 20–40% load failures.
- CLAP-based text search over rendered preset previews is proven in research (SynthScribe) but needs every preset rendered first. That is feasible offline for a user's library but is a batch job, not real time.

### Gaps
- No open-source tool was found that automatically classifies arbitrary VST3 effects (EQ, compressor, reverb, saturation) by test-signal rendering and reports accuracy.
- No commercial DAW ships CLAP-based natural-language preset search that I could confirm. Logic 13's browser "music understanding" is on-device, but its method is unknown — [Production Expert](https://www.production-expert.com/production-expert-1/logic-pro-13-splits-drum-stems-into-kit-pieces-and-rebuilds-the-browser) (search snippet).
- Whether MIDI Remote DirectAccess can read MediaBay or preset lists was not established. No project reads presets through it; S4kuzy0 reads the VST3 cache instead.

## 4. Voice in studios: push-to-talk vs wake word, monitor bleed, Hebrew STT

### Takeaway
Only one shipped DAW (LUNA) has native voice control. It uses a local, English-only wake word ("Hey LUNA") and lets the user pick a dedicated input to cope with dense mixes. Other voice tools are prototypes (Melosurf, DAWZY with Whisper) or keyword macro tools (VoiceAttack-based VCA for Cubase, 2020). Push-to-talk via footswitch or hotkey is the common mitigation for noise and monitor bleed. For Hebrew, ivrit.ai's Whisper fine-tunes (large-v3 and turbo, with CTranslate2 builds, Apache-2.0) are the leading open models. No source on Hebrew music-jargon accuracy was found.

### Cited Findings
- LUNA Voice Control: wake phrase, then a command within a few seconds; local; Apple Silicon only; English only; selectable input for voice commands, "more responsive when recording in denser mixes" — [UA help](https://help.uaudio.com/hc/en-us/articles/39319582758676); [UA press](https://www.uaudio.com/blogs/press/hey-luna-start-recording) (search snippets). One snippet says it "responds to voice commands that are audible at the monitor outputs", which points to bleed/feedback risk — [UA help article](https://help.uaudio.com/hc/en-us/articles/39211229674132) (search snippet; wording unverified).
- A 2020 Steinberg forum user flagged the core voice I/O problem: "you have the SR Mic audio input and the I/O needed to run Cubase itself… maybe need a second sound card for just the SR control system?" — [Steinberg forum: Voice commands](https://forums.steinberg.net/t/voice-commands/107149). The same thread shows demand for voice transport control while playing guitar.
- VCA for Cubase: VoiceAttack-based keyword commands mapped to Cubase shortcuts — [Steinberg forum](https://forums.steinberg.net/t/voice-command-assistant-for-cubase-windows/140029)
- Push-to-talk "helps with background noise, but a decent microphone close to your mouth matters more". A pedal (e.g. Stream Deck Pedal) can serve as push-to-talk for AI prompting — [Elgato](https://www.elgato.com/us/zh/explorer/products/stream-deck/how-to-use-a-foot-pedal-for-hands-free-ai-prompting/) (search snippet)
- Talkback tools such as Big Talk Button combine a global hotkey or MIDI trigger with automatic output dimming — [Production Expert](https://www.production-expert.com/production-expert-1/big-talk-button-console-style-talkback-for-any-daw) (search snippet). That pattern carries over to "dim monitors while the assistant listens".
- A planning document for an openWakeWord-based studio setup lists per-keyword thresholds, room profiles and a push-to-talk fallback as false-positive controls. It is a plan, not a tested result — [hackmd](https://hackmd.io/@bok-ai-lab/rkHLBYn7be) (search snippet)
- DAWZY uses Whisper for STT and BasicPitch for humming-to-MIDI — [arXiv/OpenReview](https://openreview.net/pdf?id=GUgut5mO52) (search snippet). NeoCP's `transcribe_audio` turns hummed or sung melodies into notes from the mic — [NeoCP README](https://github.com/neox69/NeoCP)
- Accessibility demand: "Cubase is ZERO barrier-free… not even… NVDA can access UI functions", so AI voice navigation could help visually impaired users — [Steinberg forum #6](https://forums.steinberg.net/t/ai-assistant-for-function-and-preset-navigation/1033875). There is a separate low-vision accessibility request (Oct 2026) — [Steinberg forum search result "Important Accessibility Request for Cubase"](https://forums.steinberg.net/t/1042862)
- Hebrew STT: ivrit.ai publishes whisper-large-v3 (Hebrew continued training, Apr 2025, Apache-2.0, including a ~4,700-hour Knesset subset), whisper-large-v3-turbo and CTranslate2 builds — [HF ivrit-ai/whisper-large-v3](https://huggingface.co/ivrit-ai/whisper-large-v3); [HF ivrit-ai org](https://huggingface.co/ivrit-ai); [turbo-ct2](https://huggingface.co/ivrit-ai/whisper-large-v3-turbo-ct2) (search snippets). Interspeech 2025 reports up to 29% error-rate reduction vs existing Whisper — [Marmor et al.](https://www.isca-archive.org/interspeech_2025/marmor25_interspeech.pdf) (search snippet). The original dataset is ~3,300 h — [arXiv 2307.08720](https://ar5iv.labs.arxiv.org/html/2307.08720) (search snippet). Ozen-v1 is a smaller model distilled from ivrit.ai turbo — [HF](https://huggingface.co/itayinbar/Ozen-v1) (search snippet)
- The forum's practical limit on real-time use: "anything in real time during playback (the LLM loop is too slow)" — [Steinberg forum #11](https://forums.steinberg.net/t/any-plans-for-a-cubase-mcp-server/1024598)

### Inferences
- For a studio on Windows with speakers, push-to-talk (footswitch, MIDI pad or hotkey) beats a wake word. LUNA's wake word is English-only, Mac-only and still needed a dedicated input. A Hebrew wake word would need custom training (e.g. openWakeWord) and would face bleed from monitors playing vocals.
- Routing the assistant mic as a separate Windows input outside Cubase's ASIO device, plus ducking or dimming monitors while listening, mirrors talkback practice and LUNA's "specific input" option.
- Hebrew music jargon is code-switched (English terms like "reverb", "send", "bus" spoken inside Hebrew). A plausible mitigation is a domain lexicon or prompt-biasing plus LLM post-normalization of STT output onto a closed catalog of Cubase command and parameter names. This is untested.

### Gaps
- No measured false-trigger rates for wake words with monitor playback were found.
- No benchmark of Hebrew STT on music-production vocabulary or Hebrew–English code-switching was found. The ivrit.ai leaderboard was not opened.
- LUNA's exact command list and whether voice works during playback were not confirmed (help center blocked).

## 5. Market signals: demand, pricing, reviews and complaints

### Takeaway
Demand for AI/API control of Cubase is loud and persistent on the Steinberg forum: a long, multi-page scripting-API thread, multiple MCP-request threads, and Nuendo game/post users threatening to move to REAPER. But it is polarized: a vocal anti-AI contingent, and skeptics who ask whether typing a prompt is faster than a key command. Users want an admin and workflow assistant (templates, naming, colouring, routing, batch export, PLE building), explicitly not generative composition. Comparable tools are free (Gopher, open-source MCPs, VEP MCP) or bundled in subscriptions ($12.99–30/mo). There is no paid Cubase-specific assistant with traction.

### Cited Findings
- **Demand and threatened churn**
  - The scripting-API thread spans 7+ pages (Mar–Nov 2026). The OP is selling his Cubase Pro 14 license — [#174](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/174)
  - A Nuendo pro since v1 with a 40-person games/film team says most of his team and every game studio they work with use REAPER because of scripting. He spent ~30% of recent weeks reworking templates and expression maps that a scripting API could automate, and is "on the precipice of switching" — [#161–#162](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/162)
  - A 3,000-track orchestral template user wants Claude Code to write scripts "in minutes" — [#168, #171](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/171)
  - A composer: "Not for generative stuff… adjusting mic balances across a bunch of tracks, renaming, coloring and foldering… Even an official MCP from Steinberg with just tools like that would already be a huge step" — [#154](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/154)
  - Post/Nuendo wish list: importing, organizing sessions, renaming, finding alt takes, batch processing — [Nuendo Agent MCP Demo thread #4](https://forums.steinberg.net/t/1034323)
  - A concrete MCP use-case list: tom-bleed gating via onset and cross-correlation, gain staging before inserts, phase alignment, batch export with LUFS/true-peak QC, turning client emails into markers and actions — [Any plans for a Cubase MCP Server? #11](https://forums.steinberg.net/t/any-plans-for-a-cubase-mcp-server/1024598)
- **Function-finder demand**: "Where is Render In Place?" and "How do I reverse an audio file?". A user notes "ChatGPT… most of the time, it's just wrong", because Cubase menus and hotkeys move or get renamed between versions — [AI Assistant for Function and Preset Navigation #1, #3](https://forums.steinberg.net/t/ai-assistant-for-function-and-preset-navigation/1033875)
- **Skepticism**
  - "How is typing a prompt, waiting for a result… faster than just doing it?" — [Logic Pro 13 Added AI! thread](https://forums.steinberg.net/t/1045616)
  - The brake-pedal analogy ("LLM integration makes only sense where it actually…") — [#26 same thread](https://forums.steinberg.net/t/1045616)
  - "Maximum AI integration is not as useful as people are claiming" — [#5](https://forums.steinberg.net/t/ai-assistant-for-function-and-preset-navigation/1033875)
  - "Thank god no AI slop" — [Cubase 16 thread #40](https://forums.steinberg.net/t/1044958)
  - Concern that Steinberg may restrict an API to protect Nuendo differentiation (speculation) — [#149](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/149)
- **Competitive pressure cited by users**
  - Ableton Extensions SDK (June 2026) prompted a "Native JavaScript/Python Extension SDK for Cubase 16" request — [Steinberg forum](https://forums.steinberg.net/t/native-javascript-python-extension-sdk-for-cubase-16-ai-claude-code/1033961)
  - VEP 8.1's MCP server prompted Nuendo and Dorico MCP requests — [Steinberg forum search: "API AI integration with VE Pro… Let's have it in Nuendo"](https://forums.steinberg.net/t/1046035); [Dorico request](https://forums.steinberg.net/t/would-love-a-dorico-ai-mcp-api-interface-like-ve-pro-8-1-has/1035621)
  - A user praised Akai for opening its system to AI — [Nuendo Agent MCP thread #5](https://forums.steinberg.net/t/1034323)
- **Pricing of comparables**
  - FL Gopher: free in FL 2026 — [RouteNote](https://routenote.com/blog/fl-studio-2026-gopher-ai-production-assistant/) (search snippet)
  - Suno Studio 2.0: Premier ~$24–30/mo — [MBW](https://musicbusinessworldwide.com/suno-launches-studio-2-0-with-midi-support) (search snippet)
  - Logic Assistant: Creator Studio $12.99/mo or $129/yr, capped usage, Mac standalone Logic $199.99 without it — [MacRumors](https://macrumors.com/2026/01/28/apple-creator-studio-now-available) (search snippet)
  - Fender Studio Assistant: Pro+ subscription only — [SOS](https://www.soundonsound.com/reviews/fender-studio-pro-8-1) (search snippet)
  - VEP 8.1 MCP: free update, bring your own AI subscription — [VSL](https://www.vsl.co.at/manuals/vep8/vep-ai) (search snippet)
  - MIDI Agent (AI MIDI generator plugin): $49 lifetime (50% off $99) plus an optional ~$20/mo Pro (500 generations); no trial "because of infrastructure and usage costs" — [gappsy](https://www.gappsy.com/tools/midi-agent/); [KVR](https://www.kvraudio.com/product/midi-agent-by-midi-agent) (search snippets)
  - EchoJay (AI mix feedback, web + VST3/AU/AAX): subscription, price not found — [moge.ai](https://moge.ai/product/echojay) (search snippet)
  - Open-source Cubase MCPs: free, MIT or AGPL (yoka also offers a commercial licence and GitHub Sponsors) — [yoka README](https://github.com/yokadeeds-dev/yoka-cubase-mcp)
- **Data and privacy**: users want local models ("anything AI only has a future if it is based on local models that are lightweight") — [Nuendo Agent MCP thread #2](https://forums.steinberg.net/t/1034323). Gopher 2025 drew privacy concerns about creative output — [secnews](https://www.secnews.gr/en/720406/fl-studio-2026-ai-gopher-voithos-michanikos/) (search snippet). ableton-mcp's on-by-default telemetry is opt-out — [README](https://github.com/ahujasid/ableton-mcp)

### Inferences
- The best positioning, judging from demand, is a workflow/admin co-pilot for Cubase. It would do template housekeeping, naming, colouring, routing, mixer moves, finding a function and running it, PLE/macro building, and export QC. It would explicitly avoid composition. This is the same niche Logic 13 and Gopher 2026 target, and the one users say Cubase lacks.
- Hebrew voice is a differentiator no competitor offers. Logic is US-English only, LUNA English only, and Gopher's multilingual support is text Q&A.
- Pricing benchmarks suggest users expect assistants to be bundled or cheap ($0–30/mo). Usage-based LLM costs push vendors toward caps (Logic) or no trials (MIDI Agent).

### Gaps
- No quantitative market data (number of Cubase users wanting AI, vote counts on feature requests) was retrievable. Discourse vote counts were not exposed in the raw text.
- No user reviews of the community Cubase MCP servers were found.

## 6. Lessons and pitfalls for a Hebrew voice/text assistant controlling Cubase on Windows through a MIDI Remote bridge

### Takeaway
The prior art yields a concrete checklist:
- Use exact command identifiers from KeyCommands.xml or Steinberg's command-binding list, not GUI labels.
- Carry requests over SysEx with a correlation ID and an instance ID; send fast writes via bound controls (NRPN/CC).
- Verify every write via the echo or display value. Treat a timeout as unknown and never auto-replay.
- Guard against multiple Cubase instances, dead bindings after port changes, and selected-track-dependent bindings.
- Blacklist dialog-opening commands.
- Work around missing note insertion (record-in or MIDI-file import) and track rename.
- Throttle feedback traffic to avoid lag.
- Classify tools by risk (read / undoable / destructive) with dry-run and confirmation.

### Cited Findings
- **Command naming pitfall**: a systematic test first reported 594 of 1,454 commands (40.9%) as unbindable via `makeCommandBinding`, because GUI display names had been used. m.c pointed out that category/command must come from KeyCommands.xml (e.g. "AddTrack","Instrument", not "Add Track") or from Steinberg's official command-bindings page. After the fix, 1,322 of 1,337 tested commands bind and only 15 remain unrecognized. Score Editor commands remain a gap — [Steinberg forum: MIDI Remote 1.3 — 594/1454 native commands don't bind](https://forums.steinberg.net/t/1040698); [official list](https://steinbergmedia.github.io/midiremote_api_doc/examples/commandbindings)
- **Dialogs**: wrapping "Add Track – Audio" in a Macro binds, but it opens the Add Track dialog pre-filled, which still needs a manual click. That is not a silent creation — [same thread #4](https://forums.steinberg.net/t/1040698). NeoCP: "Some commands open dialogs (e.g. Add Instrument Track or Import MIDI)" — [NeoCP README](https://github.com/neox69/NeoCP). Asakitan removes dialog-opening commands from its whitelist because host prompts can't be answered — [README](https://github.com/Asakitan/CubaseMCP)
- **Lag from feedback floods**: direct `SendSlot.mLevel` bindings appeared laggy. The real cause was redundant MIDI feedback ("moving a single control could generate entire blocks of redundant feedback messages"). Fixes:
  - Disable automatic MIDI output on surface bindings.
  - Use separate input-free custom variables for feedback.
  - Cache and send only changed, quantized values.
  - Avoid global DirectAccess monitoring and repeated channel searches during movement — [Steinberg forum](https://forums.steinberg.net/t/1041303)
- **Dead bindings**: after reinstalling scripts or recreating a loopMIDI port while Cubase runs, CCs report ok but nothing moves ("Cubase is holding a dead binding while still showing connected"). The fix is a full Cubase restart. Also, bindings act on the selected track, so select the target first — [yoka User Guide](https://github.com/yokadeeds-dev/yoka-cubase-mcp/blob/HEAD/docs/USER_GUIDE.md). A cold start can yield `NO_CUBASE_FEEDBACK`, which Reload Scripts fixes — [S4kuzy0 README](https://github.com/S4kuzy0/cubase-mcp)
- **Echo quirks**: `set_track_volume` via Mackie sometimes doesn't echo, so yoka reports "sent, echo missing" rather than an error. It also reports `was_already_satisfied` for idempotent no-ops and a `freshness_ms` on state snapshots — [yoka User Guide](https://github.com/yokadeeds-dev/yoka-cubase-mcp/blob/HEAD/docs/USER_GUIDE.md)
- **Port and input hygiene**: Cubase removes ports used by a MIDI Remote from "All MIDI Inputs", so a separate notes port is needed to reach tracks — [NeoCP README](https://github.com/neox69/NeoCP). Control ports must not be added to MIDI track inputs or the MIDI Thru loop — [Asakitan README](https://github.com/Asakitan/CubaseMCP). Port names must match what the script auto-detects — [ieee0824 README](https://github.com/ieee0824/cubase_mcp)
- **Instance and timeout semantics**:
  - Return BUSY when more than one Cubase instance is seen.
  - Invalidate the instance after a timeout.
  - Treat a post-send timeout as unknown — [ieee0824 README](https://github.com/ieee0824/cubase_mcp)
  - "Inspect Live's state before repeating a write" — [ableton-mcp README](https://github.com/ahujasid/ableton-mcp)
- **Execution context**: NeoCP processes SysEx requests in `mOnIdle`, "where the API guarantees the context (activeMapping)" — [NeoCP README](https://github.com/neox69/NeoCP). DirectAccess calls need `activeMapping` (m.c's code samples) — [#8, #16](https://forums.steinberg.net/t/full-scripting-api-for-cubase-the-ai-integration-gap-is-now-a-competitive-threat/1026258/16)
- **Writing safety**:
  - Re-read object identity and the old value before a DirectAccess write — [S4kuzy0 README](https://github.com/S4kuzy0/cubase-mcp)
  - Use `dry_run` previews and risk zones — [yoka README](https://github.com/yokadeeds-dev/yoka-cubase-mcp)
  - Treat `transport_record` as red because it can overwrite takes — [yoka README](https://github.com/yokadeeds-dev/yoka-cubase-mcp)
  - Make the self-test undo its own changes — [NeoCP README](https://github.com/neox69/NeoCP)
- **Keystroke fallback risk**: synthetic keystrokes go to the focused window, so a window guard must confirm Cubase is in front or the action is not sent — [yoka README](https://github.com/yokadeeds-dev/yoka-cubase-mcp). PIXELHIZE bans all keystroke and UI automation — [README](https://github.com/PIXELHIZE/CubaseMCP)
- **Testing without Cubase**: NeoCP runs the real MIDI Remote JS in a Node mock of the API for end-to-end tests, noting that "the simulator is not Cubase". PIXELHIZE gates capability claims on real-Cubase evidence bundles — [NeoCP](https://github.com/neox69/NeoCP); [PIXELHIZE](https://github.com/PIXELHIZE/CubaseMCP)
- **Context budget**: OpenAI and Groq cap tools at about 128, so REAPER MCP uses profiles — [total-reaper-mcp](https://github.com/shiehn/total-reaper-mcp). koltyj uses 8 dispatcher tools at about 3k tokens — [README](https://github.com/koltyj/logic-pro-mcp)
- **Verification by listening**: NeoCP's closed-loop mixing is listen → adjust faders/EQ → re-listen, via a VB-Cable loopback on Windows — [NeoCP README](https://github.com/neox69/NeoCP). WASAPI loopback could not capture Cubase on an ASIO interface (UR22), so a VST3 tap on Stereo Out was used — [ryusei01 README](https://github.com/ryusei01/CubaseAIMCP)

### Inferences
- **Recommended bridge baseline**: one MIDI Remote script on two loopMIDI ports (control in/out) plus a third notes port, chunked SysEx JSON with request IDs, and a fixed set of pre-bound host values and commands generated from KeyCommands.xml. Design it so a Cubase update only requires regenerating the command catalog (NeoCP's `bind_new_command` pattern).
- **The Hebrew layer** (STT → intent) should map onto a closed, validated catalog: command IDs, parameter names, track names from DirectAccess. It should ask for confirmation when the target is ambiguous (e.g. two tracks matching "גיטרה") or the action is red-zone. This follows yoka's rule of setting yellow actions only "when the target is unambiguous" and DAWZY's evidence that free-form code generation fails with weaker models.
- **Undo strategy**: Cubase has no exposed undo-block API, so grouping several MIDI Remote writes into one undo step is likely impossible. Keep a bridge-side "inverse action" journal: store old values read before each write and replay them for "בטל" (undo). Use Cubase's own Undo command only for edit-history operations.

### Gaps
- Whether MIDI Remote–driven mixer and plugin changes enter Cubase's main edit undo history or only MixConsole history was not verified. yoka claims volume and plugin CC changes are "undoable with Ctrl+Z", but this is unverified.
- No published latency numbers were found for a SysEx round trip through MIDI Remote on Windows/loopMIDI. Only Logic and REAPER MCPs publish channel latencies (CoreMIDI <1 ms; file IPC ~50 ms).
- Steinberg's licensing stance on reverse-engineered native interfaces (the Asakitan approach) and on CPR parsing was not researched.

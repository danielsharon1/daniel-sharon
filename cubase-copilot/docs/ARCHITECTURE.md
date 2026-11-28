# Architecture

## Why not a VST plugin
A VST3 plugin runs inside the host's plugin sandbox. VST3 has no host-control API: a plugin cannot create tracks, load other plugins, change routing or trigger commands. It would be the wrong container.

## Components
```
┌────────────── Windows ───────────────────────────────────────────┐
│  Cubase                                                          │
│   └─ MIDI Remote script (ES5 JS, official Steinberg API)         │
│        ▲  SysEx (JSON chunks)                                     │
│        │  virtual MIDI port pair                                  │
│        ▼                                                          │
│  Copilot desktop app (Tauri 2: Rust core + React/TS UI)          │
│   ├─ Overlay bubble + chat panel (docked to Cubase window)       │
│   ├─ Bridge client (midir) · Action executor · Undo/log          │
│   ├─ Fast-path intent parser (local, no LLM)                     │
│   ├─ Voice: push-to-talk capture → STT; TTS playback             │
│   └─ Sound Map sidecar (Python: pedalboard + features + CLAP)    │
└──────────────────────────────┬───────────────────────────────────┘
                               │ HTTPS
                     Copilot cloud (M6): LLM proxy, licensing, usage
                               │
                          Claude API (tool use)
```

## Capability matrix (what is done how)
Source: `reports/ממשקי השליטה של Cubase לעוזר AI.md` (Nov 2026). Target: Cubase 16.0.5, with 15.0.20+ supported. MIDI Remote API 1.3 is the latest; no 1.4 is documented.

**Execution tiers:** 1 = direct API · 2 = command / macro / Project Logical Editor (PLE) preset · 3 = keystroke into a verified foreground dialog, or a generated-file import (track preset, DAWproject) · 4 = guide mode (the user clicks).

| Capability | Path | Tier | Status |
|---|---|---|---|
| Enumerate all channels with names | DirectAccess on the "VST Mixer" root (13.0.50+) | 1 | Community-proven on 15/16 |
| Volume, pan, mute, solo, arm, monitor, sends | DirectAccess tags / bound surface values | 1 | Community-proven; tags undocumented |
| Rename channel | DirectAccess name tag (1024, observed) | 1 | Verify in M1 |
| Transport, tempo | `mTransport` (incl. `setTempoBPM`) | 1 | Documented |
| Plugin parameters | DirectAccess + 1.3 parameter introspection | 1 | Documented |
| Load plugin into insert | 1.3 `mPluginManager.trySetSlotPlugin(activeMapping, slotObjectID, pluginUID, dontAskDiscard)` on the slot object; success = slot gets a child `<classUID>-<n>` | 1 | Community-proven on 15/16; verify in M1 |
| ~1,300 commands, macros, PLE/LE presets, Process Plug-in | `makeCommandBinding` with **internal** names from `Key Commands.xml` (15 of 1,337 fail) | 2 | Documented + community census |
| Create track | `'AddTrack'` opens a modal dialog, so: keystroke-confirm with read-back, a curated track preset, or DAWproject import | 3 | Verify in M1 |
| Input/output routing | PLE preset or DirectAccess (unknown) | 2/1 | Verify in M1, fallback guide |
| Sidechain routing | Not exposed | 4 | Guide |
| Parts, notes, markers, events, expression maps | Not in API | — | Out of scope (guide) |
| Export with settings | Not in API | 4 | Guide |
| Settings (audio system, MIDI ports, devices) | Not in API; read `Defaults.xml`, `Port Setup.xml`, `HKLM\SOFTWARE\ASIO` for specific guidance | 4 | Guide (Edit > Settings in 16) |
| Plugin catalog | `%APPDATA%\Steinberg\Cubase NN_64\Cubase Pro VST3 Cache\vst3plugins.xml` | — | Local file read |
| Open project | OS shell open of a `.cpr` | — | Community-observed |

**Verification and undo:** every write is read back through DirectAccess. It is unknown whether MIDI Remote writes enter Cubase's undo history (M1), so the app keeps its own inverse-action journal. A timeout counts as "outcome unknown" and is reported to the user as such, never as success.

**Known bridge pitfalls (community):** binding pages that do heavy work during activation fail silently on 16.0.5 (keep callbacks O(1) and split pages). Changing a virtual port while Cubase runs kills bindings until restart. Ports used by MIDI Remote disappear from "All MIDI Inputs". Bindings act on the selected track. Calling `getUniqueIDString`/`getRuntimeID` inside MIDI callbacks destabilized 15.0.10. Unique IDs last for one session only.

**Prior art to study (not to copy blindly):** NeoCP (MIT, 87 tools) and muhwagwa0112/cubase-complete-mcp (MIT) use the same architecture. Do not reuse code from AGPL projects (e.g. yoka-cubase-mcp) in the commercial product.


## Drivers (since 0.2)
The app talks to Cubase through one of two drivers, chosen automatically at connect time:
| Driver | Cubase | Transport | What it can do |
|---|---|---|---|
| **Mackie Control** | 11+ (any edition with Mackie support) | loopMIDI pair `Copilot MCU To/From Cubase`; the app emulates an MCU | Track list (6-char names, bank paging), volume (fader law approximate until calibrated; LCD read-back when Cubase shows dB), pan (closed loop on LCD), mute/solo/arm/select (LED-verified), transport, save, undo, F1–F8 user commands (add/remove/duplicate track, MixConsole). Plugin loading and rename: guide mode. |
| **MIDI Remote bridge** | 13.0.50+ (plugin loading 15.0.20+) | loopMIDI pair `Copilot To/From Cubase` + `Copilot_Bridge.js` | Full names, exact dB read-back, plugin loading by name, rename, all of the capability matrix above |

Upgrading Cubase needs no app change: once the bridge answers, it is preferred over Mackie.

## Bridge
Cubase MIDI Remote scripts can only talk MIDI, so the bridge is a virtual MIDI port pair carrying SysEx. See `../bridge/PROTOCOL.md`.
Virtual ports on Windows: Cubase 16 moved to **Windows MIDI Services**, whose built-in loopback endpoints are preferred. Users report virtual-port problems around this change, so SysEx integrity is an M1 test. The fallback is the teVirtualMIDI SDK (loopMIDI's driver), which needs a commercial license. Community bridges use 7-bit packed chunks of about 2 KB under manufacturer ID `0x7D`.

## Conversation layer
- **LLM:** Claude with tool use. Tools are a closed, typed action catalog: `add_track`, `delete_track`, `load_plugin`, `set_volume`, `set_pan`, `set_mute`, `set_solo`, `transport`, `set_tempo`, `route_io`, `run_key_command`, `guide_user`, `diagnose`, `find_sound`, `undo`.
- **Context per request:** a compact project snapshot from the script (tracks, selection, inserts, transport), cached with prompt caching. The system prompt and tool definitions stay static and cached.
- **Fast path:** a local rule-based parser handles about 70% of frequent commands (transport, mute/solo, ± dB, undo) with no LLM call. This keeps them near-instant and free.
- **Safety:** the executor validates every tool call against the catalog, asks for confirmation on destructive actions, snapshots before each action and writes an action log.
- **Prompt-injection hygiene:** plugin names, track names and preset names are data. They never become instructions.

## Sound Map (plugin understanding)
1. Scan VST3 folders; read `moduleinfo.json` / factory info: vendor, category (`Fx|Reverb`, `Instrument|Synth`), UID.
2. LLM knowledge enrichment for known products (cached, offline after first run).
3. Listening analysis in an isolated sidecar process per plugin, with a timeout. Test signals are an impulse, a log sweep, pink noise and a drum loop. Features are frequency-response delta, harmonic distortion, RT60 tail, echo periodicity, gain reduction, stereo width and modulation depth, then rule-based plus small-model classification. For instruments: render notes, compute a CLAP audio embedding, and search by text embedding ("dark pad").
4. Store everything in SQLite (`plugins`, `features`, `embeddings`) and rescan incrementally by file hash.
Known failures (iLok dialogs, WaveShell, crashes) fall back to layers 1–2 and are flagged `analysis: failed`.

## Voice
Push-to-talk on a global hotkey (default) and the bubble button. TTS is suppressed while transport is recording or playing (configurable). The STT/TTS provider is chosen in M3 by benchmark on a Hebrew/English music-jargon test set. Candidates: ivrit.ai Whisper (local) against a cloud STT; Azure he-IL against ElevenLabs for TTS.

## Data and privacy
- Projects stay local. The LLM receives only the project snapshot (names, values), never audio.
- Voice audio goes to the STT provider only while push-to-talk is held. A local STT option is kept for privacy-sensitive users.
- API keys live in the cloud proxy (M6), never in the client.

## Staying current with Cubase releases
Steinberg ships a major version every early November and 4–8 maintenance updates per major, some of which add features, commands and API levels. The assistant must never depend on one hard-coded version.
1. **Runtime handshake:** on connect, the script reports `mDefaults.mAppVersion.getVersionString()`, which API methods exist (feature probing; there is no API-version call), and `canPerform()` results for key commands. Features the host lacks are disabled.
2. **Local scanners:** read the user's own `Key Commands.xml` (written only when Cubase exits) to build the command catalog, and `vst3plugins.xml` for the plugin catalog. Rescan on version change or file change.
3. **Versioned capability manifest:** one JSON file per Cubase version/edition with features (`added_in`/`removed_in`), command names, UI paths (for example "Edit > Key Commands" up to 15, "Edit > Settings > Key Commands" in 16), API level and preference-file formats. It ships over the air, separately from the app.
4. **Monitoring pipeline (daily):** release-notes JSON at `steinberg.net/cubase/release-notes/<N>/`, forum RSS (`/c/announcements/5.rss`, `/tag/cubase-16.rss`), steinberg.help manual metadata, and the MIDI Remote docs, plus a diff of the `Driver Scripts/.api` typings shipped with each Cubase build. An LLM drafts the manifest change; a person reviews it before release.
5. **Regression lab:** each new Cubase version is tested on the 30-day trial installed side by side, against the M1 checklist. Apply to the NDA beta program for early access.
6. **Documentation:** no embedding of Steinberg manuals (the EULA covers them, and robots.txt rules limit crawling). The assistant uses its own written summaries plus deep links to steinberg.help. Ask Steinberg for permission before doing more. Legal points need a lawyer's confirmation.

## Testing strategy
- Unit: fast-path parser (Hebrew phrase corpus), action validation, SysEx chunking/reassembly.
- Integration: a bridge simulator (a fake Cubase that speaks the protocol) for CI.
- E2E on real Cubase: a manual checklist on Daniel's machine per milestone, with screenshots and logs.
- Prototype: Playwright scenario run (`prototype/test-scenarios.js`).

## Top risks
| Risk | Mitigation |
|---|---|
| `trySetSlotPlugin` unusable | Community code shows it works on 15/16; M1 confirms; fallback to presets or guide |
| Track creation needs a modal dialog | Tier 3 (keystroke + read-back), curated track presets, DAWproject import |
| Free open-source Cubase MCP servers already exist | Differentiate on Hebrew voice, consumer UX, guide/diagnostics, safety, no setup |
| Steinberg changes or limits the API | Thin script layer; version guards; follow API releases |
| LLM/STT cost per user | Fast path, prompt caching, small model for simple turns, usage caps |
| Hebrew STT on music jargon | Benchmark set, custom vocabulary/prompting, fallback to text |
| Virtual MIDI driver licensing | Windows MIDI Services first |
| Steinberg platform risk | Speed to market, multi-DAW option later |

## Running cost
Unknown until measured in M2 (tokens per command × commands per session). No figures are assumed in this document.

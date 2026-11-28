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
| Capability | Path | Status |
|---|---|---|
| Volume, pan, mute, solo, arm, sends of selected/any channel | MIDI Remote host values / DirectAccess | Documented API |
| Transport (play, stop, record, cycle) | MIDI Remote transport | Documented API |
| Select track, read track names, read insert names | Mixer bank zone, `mOnTitleChange` | Documented API |
| Any key command (Add Track, Export, Undo…) | `makeCommandBinding` | Documented API |
| Plugin parameters (focused/any plugin) | DirectAccess + 1.3 introspection | Documented, verify in M1 |
| Load plugin into insert by UID | API 1.3 `mPluginManager` / `trySetSlotPlugin` | **Conflicting forum reports — M1 spike** |
| Tempo change | Transport value / key command | Verify in M1 |
| Track input/output routing | DirectAccess (unknown) | Verify in M1, fallback: guide |
| Sidechain routing | Not exposed (assumed) | Guide mode |
| Studio Setup, ASIO driver, MIDI Port Setup | Not exposed | Guide mode + Windows device detection |
| Open project file | OS shell open of `.cpr` | Works outside the API |

The M1 fallback for plugin loading: FX Chain / Track Presets triggered by key commands, otherwise guide mode.

## Bridge
Cubase MIDI Remote scripts can only talk MIDI, so the bridge is a virtual MIDI port pair carrying SysEx. See `../bridge/PROTOCOL.md`.
Virtual ports on Windows: **Windows MIDI Services** (built-in loopback endpoints on Windows 11) are preferred. The fallback is the teVirtualMIDI SDK (loopMIDI's driver), which needs a commercial license.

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

## Testing strategy
- Unit: fast-path parser (Hebrew phrase corpus), action validation, SysEx chunking/reassembly.
- Integration: a bridge simulator (a fake Cubase that speaks the protocol) for CI.
- E2E on real Cubase: a manual checklist on Daniel's machine per milestone, with screenshots and logs.
- Prototype: Playwright scenario run (`prototype/test-scenarios.js`).

## Top risks
| Risk | Mitigation |
|---|---|
| `trySetSlotPlugin` unusable | M1 spike first; fallback to presets or guide |
| Steinberg changes or limits the API | Thin script layer; version guards; follow API releases |
| LLM/STT cost per user | Fast path, prompt caching, small model for simple turns, usage caps |
| Hebrew STT on music jargon | Benchmark set, custom vocabulary/prompting, fallback to text |
| Virtual MIDI driver licensing | Windows MIDI Services first |
| Steinberg platform risk | Speed to market, multi-DAW option later |

## Running cost
Unknown until measured in M2 (tokens per command × commands per session). No figures are assumed in this document.

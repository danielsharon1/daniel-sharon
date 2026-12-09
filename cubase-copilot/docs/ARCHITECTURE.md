# Architecture

## Shape (since 0.4)
Copilot is a VST3 plug-in opened from an insert slot in Cubase. The plug-in (`plugin/`, JUCE 8 + WebView2) hosts the app
(`m1/app/Copilot.html`) and gives it what a web page can't have: native Win32 access to Cubase's windows and menus,
the MIDI ports that drive Cubase as a Mackie Control surface, and local files (plug-in caches, settings, samples).
A plug-in can't control its host through VST3, so control goes through Mackie Control, Cubase's own menus and windows,
and on Cubase 13.0.50+ the MIDI Remote bridge.

```
┌────────────── Windows (everything runs here; no cloud) ──────────────┐
│  Cubase                                                               │
│   ├─ Copilot.vst3 (insert slot) ── WebView2: Copilot.html             │
│   │     ├─ chat + voice (local whisper; Web Speech as fallback)       │
│   │     ├─ rule engine → local intents → ask / to-teach list          │
│   │     ├─ executor: verify by read-back, undo journal                │
│   │     └─ native: windows, menus, keys, files, hardware              │
│   ├─ Mackie Control (loopMIDI pair) ◄── Copilot emulates an MCU       │
│   └─ MIDI Remote script (13.0.50+) ◄── SysEx bridge                   │
└───────────────────────────────────────────────────────────────────────┘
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
Fully local and free (Daniel, 2026-12-08: no paid services). Details and measurements: `AUTONOMY.md`.
- **Rule engine:** the routes in `Copilot.html` (channel names, amounts, plug-in names, menu phrasings from the capability map).
- **Local intents:** what the rules didn't take is matched against a Hebrew/English phrase bank by character n-grams; a sure match runs, a likely one is asked first, and confirmed answers are remembered per user.
- **Safety:** destructive actions ask first, every write is read back, every action enters the undo journal.
- **Prompt-injection hygiene:** plug-in, track and preset names are data and never become instructions.

## Sound Map (plugin understanding)
1. Scan VST3 folders; read `moduleinfo.json` / factory info: vendor, category (`Fx|Reverb`, `Instrument|Synth`), UID.
2. A shipped table of known products (vendor and category), offline.
3. Listening analysis in an isolated sidecar process per plugin, with a timeout. Test signals are an impulse, a log sweep, pink noise and a drum loop. Features are frequency-response delta, harmonic distortion, RT60 tail, echo periodicity, gain reduction, stereo width and modulation depth, then rule-based plus small-model classification. For instruments: render notes, compute a CLAP audio embedding, and search by text embedding ("dark pad").
4. Store everything in SQLite (`plugins`, `features`, `embeddings`) and rescan incrementally by file hash.
Known failures (iLok dialogs, WaveShell, crashes) fall back to layers 1–2 and are flagged `analysis: failed`.

## Voice
Push-to-talk from the chat's mic button. The page records 16 kHz mono (stops 1.2 s after speech ends, or at 15 s) and sends
it to the plug-in's `speech` message; whisper.cpp (small, q8_0) detects Hebrew or English from the speech and transcribes,
with no button and no cloud. The model (264 MB) is installed by `m1/Install-Copilot.ps1`; if it's missing, the plug-in fetches it in the
background, unasked. Both check it by SHA-256. Nothing about it is shown to the user.
Fallback: the browser's speech recognition, following the language of the last request.

## Data and privacy
Nothing leaves the computer: no account, no API key, no telemetry. Projects, voice and the to-teach list stay local.

## Staying current with Cubase releases
Steinberg ships a major version every early November and 4–8 maintenance updates per major, some of which add features, commands and API levels. The assistant must never depend on one hard-coded version.
1. **Runtime handshake:** on connect, the script reports `mDefaults.mAppVersion.getVersionString()`, which API methods exist (feature probing; there is no API-version call), and `canPerform()` results for key commands. Features the host lacks are disabled.
2. **Local scanners:** read the user's own `Key Commands.xml` (written only when Cubase exits) to build the command catalog, and `vst3plugins.xml` for the plugin catalog. Rescan on version change or file change.
3. **Versioned capability manifest:** one JSON file per Cubase version/edition with features (`added_in`/`removed_in`), command names, UI paths (for example "Edit > Key Commands" up to 15, "Edit > Settings > Key Commands" in 16), API level and preference-file formats. It ships over the air, separately from the app.
4. **Monitoring pipeline (daily):** release-notes JSON at `steinberg.net/cubase/release-notes/<N>/`, forum RSS (`/c/announcements/5.rss`, `/tag/cubase-16.rss`), steinberg.help manual metadata, and the MIDI Remote docs, plus a diff of the `Driver Scripts/.api` typings shipped with each Cubase build. A person writes the manifest change and reviews it before release.
5. **Regression lab:** each new Cubase version is tested on the 30-day trial installed side by side, against the M1 checklist. Apply to the NDA beta program for early access.
6. **Documentation:** no embedding of Steinberg manuals (the EULA covers them, and robots.txt rules limit crawling). The assistant uses its own written summaries plus deep links to steinberg.help. Ask Steinberg for permission before doing more. Legal points need a lawyer's confirmation.

## Testing strategy
- Plug-in end to end against simulated Cubase (Mackie, windows, menus): `m1/test/e2e-plugin-shim.js`, `m1/test/e2e-mackie.js`; MIDI Remote bridge: `m1/test/e2e.js`.
- Local intents on phrasings they were not written from: `m1/test/intent-eval.js`.
- Native helpers: `plugin/tests/`.
- Live runs on Daniel's Cubase 11 by the tester session, written up in `docs/qa/`.
- Prototype: Playwright scenario run (`prototype/test-scenarios.js`).

## Top risks
| Risk | Mitigation |
|---|---|
| `trySetSlotPlugin` unusable | Community code shows it works on 15/16; M1 confirms; fallback to presets or guide |
| Track creation needs a modal dialog | Tier 3 (keystroke + read-back), curated track presets, DAWproject import |
| Free open-source Cubase MCP servers already exist | Differentiate on Hebrew voice, consumer UX, guide/diagnostics, safety, no setup |
| Steinberg changes or limits the API | Thin script layer; version guards; follow API releases |
| Understanding limited to the phrase bank | Ask instead of guess, remember confirmed answers, grow the bank from the to-teach list; measured on a blind set (`m1/test/intent-eval.js`) |
| Hebrew STT on music jargon | Benchmark set, custom vocabulary/prompting, fallback to text |
| Virtual MIDI driver licensing | Windows MIDI Services first |
| Steinberg platform risk | Speed to market, multi-DAW option later |

## Running cost
Unknown until measured in M2 (tokens per command × commands per session). No figures are assumed in this document.

# Decisions log

| Date | Decision | Reason |
|---|---|---|
| 2026-11-28 | Companion desktop app + MIDI Remote script, not a VST plugin | VST3 cannot control the host; MIDI Remote is Steinberg's official scripting surface |
| 2026-11-28 | Windows first | Daniel's environment; macOS after beta |
| 2026-11-28 | Tauri 2 (Rust + React/TS) for the app | Small footprint, native MIDI via `midir`, web UI skills reuse |
| 2026-11-28 | Bridge = virtual MIDI + SysEx JSON chunks | MIDI is the only I/O available to MIDI Remote scripts |
| 2026-11-28 | Unsupported operations go to a guide mode, not UI automation | Simulated clicks on Cubase's custom UI are brittle |
| 2026-11-28 | Commercial goal, but no paid infrastructure before M1 passes | API feasibility (plugin loading) is unproven |
| 2026-11-28 | Working name only; must not use "Cubase AI" (an existing Steinberg edition) | Trademark |
| 2026-11-28 | Target Cubase 16.0.5, with 15.0.20+ supported (MIDI Remote API 1.3) | Cubase 16 shipped 4 Nov 2026; 1.3 is the latest API and is needed for plugin loading |
| 2026-11-28 | Four execution tiers (API → command/PLE → dialog keystroke/file import → guide), with every write read back | The API cannot create tracks without a dialog or touch settings; silent failures must be caught |
| 2026-11-28 | Command catalog built from the user's own `Key Commands.xml`, not a hard-coded list | Bindings need internal names, and catalogs differ per install and version |
| 2026-11-28 | Versioned capability manifest shipped over the air, plus daily release monitoring with human review | Yearly majors and frequent feature-bearing updates |
| 2026-11-28 | No embedding of Steinberg manuals; own summaries plus deep links | EULA and robots.txt; legal confirmation pending |
| 2026-11-28 | No reuse of AGPL code; MIT projects may be referenced with attribution | Commercial licensing |
| 2026-11-29 | Support Cubase 11 through a Mackie Control driver; keep the MIDI Remote bridge for 13.0.50+, auto-selected | Daniel runs Cubase 11 and does not want to buy an upgrade now; Mackie is the only bidirectional surface in 11 |
| 2026-11-29 | Volume in Mackie mode is approximate until a one-minute calibration; plugin loading and rename are guide mode in Cubase 11 | Cubase does not echo fader values or expose plugin loading over Mackie |
| 2026-11-29 | The Mackie driver follows Cubase's own MCU layout (Steinberg "Remote Control Devices", Cubase/Nuendo mode), measured on Cubase 11.0.41 (`qa/M1-probe.md`) | The first live run read the wrong LCD row and sent wrong buttons: in Cubase mode SHIFT is MCU note 0x53, UNDO 0x46, SAVE 0x48, MASTER 0x51, INSTRUMENT 0x50; channel names are on the lower LCD row; the CHANNEL buttons switch pages |
| 2026-11-29 | On Cubase 11, Copilot never turns V-Pot 3 in PLUG-INS/MASTER/INSTRUMENT: plugins are loaded by the user (guided) and verified by reading the slots | Each V-Pot 3 step loads the plugin and opens its editor, and Cubase then stops at modal dialogs ("Discard changes", Waves and PACE licensing) that freeze the Mackie link |
| 2026-11-29 | Inside the VST3 plugin, Copilot confirms Cubase's "Add Track" dialog with Enter (allowlisted title, only when it is Cubase's foreground window), and checks Cubase's windows before toggling the MixConsole | The Add Track User Commands always open that dialog; MIXER toggles and Cubase reports no state for it |
| 2026-11-30 | Inside the plugin, inserts on an existing channel or Stereo Out are loaded through Cubase's Channel Settings window (posted click on the first empty slot found over Mackie, type the name, Enter), and removed through the slot's arrow with "No Effect" | Measured on Cubase 11.0.41 (`qa/M1-probe-inserts.md`); a click on an occupied slot toggles its editor instead, so the slot comes from the Mackie slot table and the result is read back the same way |
| 2026-12-08 | AI music (Vortex Forge): Copilot calls its local engine through the plugin's native `forge` message, limited to `127.0.0.1:7865` `/health` and `/v1/*`, then imports the audio onto a new track and the section markers from a MIDI file | Copilot parses requests by rules and is no MCP client; the engine sends no CORS headers on purpose, so no web page can reach its file API. Run on Cubase 11.0.41 |
| 2026-12-08 | Understanding is fully local: rule engine + local intents (character n-grams over a phrase bank); the cloud brain and its server are removed | Daniel: "no extra payment, a tool of its own". Local LLMs measured too weak (1.7B, 16/50) or too slow (4B, 20 s+); n-grams: 97/112 on a blind set, sure matches 80/81 right (`AUTONOMY.md`) |
| 2026-12-09 | Speech: whisper.cpp (small, q8_0) in the plug-in; the model comes with the installer, and the plug-in fetches it in the background, unasked, when it's missing | Daniel: language detected from the speech, nothing paid, and no download step for the user ("transparent to the user"). A full package with the model (~270 MB) can't live in the repo (GitHub's 100 MB limit) and publishing a release would make it public; a smaller model loses too much Hebrew |

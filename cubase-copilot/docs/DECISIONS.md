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

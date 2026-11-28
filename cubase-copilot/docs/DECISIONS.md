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

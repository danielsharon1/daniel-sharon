# Cubase Copilot (working name)

A Hebrew-first voice/text assistant that controls Cubase: a floating bubble docked to the Cubase window that opens a chat, takes commands ("open an audio track and put a reverb on it") and executes them through Steinberg's MIDI Remote API.

**Status: 0.2 test build: Cubase 11 (Mackie Control) and Cubase 13.0.50+ (MIDI Remote). Install guide `m1/README.he.md`, package `m1/dist/CubaseCopilot-0.2.zip`. Tested against simulated Cubase only.**

| Path | What |
|---|---|
| `docs/PRD.md` | Problem, users, MVP stories, success metrics |
| `docs/DESIGN.md` | Tokens, components, states, flows |
| `docs/ARCHITECTURE.md` | Components, capability matrix, risks |
| `docs/DECISIONS.md` | Decision log |
| `docs/qa/M0.md` | Prototype test run |
| `bridge/PROTOCOL.md` | App ↔ MIDI Remote script protocol (draft) |
| `prototype/index.html` | Clickable prototype (simulated Cubase, example data) |
| `reports/ממשקי השליטה של Cubase לעוזר AI.md` | Deep research: Cubase control interfaces and staying current (Hebrew) |
| `m1/` | Installable build: app, bridge script, installer, tests (`m1/test/e2e.js`, `m1/test/e2e-mackie.js`) |
| `prototype/test-scenarios.js` | Playwright scenario run: `node prototype/test-scenarios.js [screenshotDir]` |

## Milestones
M0 prototype → **M1 bridge spike on real Cubase (go/no-go)** → M2 text MVP (Tauri app) → M3 Hebrew voice → M4 Sound Map → M5 guide and diagnostics → M6 commercial (proxy, licensing, signed installer, closed beta).

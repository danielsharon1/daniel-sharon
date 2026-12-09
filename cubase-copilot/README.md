# Cubase Copilot (working name)

A Hebrew-first voice/text assistant that controls Cubase: a floating bubble docked to the Cubase window that opens a chat, takes commands ("open an audio track and put a reverb on it") and executes them through Steinberg's MIDI Remote API.

**Status: VST3 plug-in for Cubase 11 (Mackie Control, opened from an insert slot), built by `.github/workflows/copilot-vst3.yml` into `m1/dist/Copilot-VST3.zip` with `m1/app/Copilot.html` inside. Install: `m1/Install.cmd` (guide `m1/README.he.md`). Understanding is fully local and free: the rule engine plus local intents, and speech by whisper.cpp in the plug-in, Hebrew or English detected from the speech (`docs/AUTONOMY.md`). Cubase 13.0.50+ MIDI Remote bridge: `m1/cubase-script/`. Tested against simulated Cubase and in live runs on Daniel's PC (`docs/qa/`).**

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
| `m1/` | App (`app/Copilot.html`), MIDI Remote bridge, installer, tests: `test/e2e-plugin-shim.js` (plug-in), `test/e2e-mackie.js` (Mackie), `test/e2e.js` (bridge), `test/intent-eval.js` (local intents) |
| `plugin/` | JUCE VST3 host for the app (native window, MIDI and file access, local speech); `plugin/tests/run-speech-test.sh` tests speech natively |
| `docs/AUTONOMY.md` | How Copilot understands requests without any cloud service |
| `prototype/test-scenarios.js` | Playwright scenario run: `node prototype/test-scenarios.js [screenshotDir]` |

## Milestones
M0 prototype → M1 bridge on real Cubase → VST3 plug-in with text and voice → automatic Hebrew/English speech, on the computer (**now: built, live mic test pending**) → Sound Map → guide and diagnostics → commercial (licensing, signed installer, closed beta). No paid services at any stage (Daniel, 2026-12-08).

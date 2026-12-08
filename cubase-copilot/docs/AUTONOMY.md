# Autonomy: from hand-written phrases to a product that learns

Goal (Daniel, 2026-12-08): a commercial product that understands any request, in Hebrew or English, typed or spoken,
and learns Cubase, new plug-ins and extensions by itself, without a developer adding phrases.
Decision: **hybrid** (Daniel chose it on 2026-12-08). Everything about Cubase stays on the user's computer, and only free-form understanding goes to the cloud.

## Layers

| Layer | Where | What it does | State |
|---|---|---|---|
| Discovery | plug-in | Reads what this computer has: Cubase's full menu, key commands, installed instruments and effects, each plug-in's parameters and presets, tracks | Menu, plug-ins, parameters, tracks: done. Key commands: fixture only |
| Local engine | plug-in | Fast path for common requests, offline, free: the routes in `m1/app/Copilot.html` | Done, grows from QA |
| Brain | `server/brain.mjs` (your server) | A request the local engine didn't take, with what discovery found; returns one action: a command, an exact menu path, a question, a guide or "unsupported" | Built and tested against a fake API; not deployed |
| Check and run | plug-in | A menu path must exist in this Cubase; a command must be understood locally; it runs with the usual verification, undo and delete confirmation | Done |
| Memory | plug-in | An answer that ran is kept per request; next time it runs offline and free | Done |
| Speech | plug-in | Language detected automatically, Hebrew or English | Next: whisper.cpp in the plug-in (see below) |

New plug-ins need no code: discovery lists them and their parameters, the brain sees them by name, and the generic
plug-in engine sets their parameters.

## The brain

- Model `claude-opus-5-5` at low effort, structured output (one action), server-side refusal fallback. The model is set by `BRAIN_MODEL`.
- The API key lives only on the server (`ANTHROPIC_API_KEY`); the plug-in holds a URL (`copilot.brain`), never a key.
- The menu and plug-in list are sent as a cached block (stable per computer), so repeated requests cost mostly the request itself.
- Run: `cd server && npm install && ANTHROPIC_API_KEY=... npm start` (port 8787). Test: `npm test` (fake API, no cost).
- To decide before launch: hosting (with accounts and a per-user limit), cost per request measured on real traffic, privacy wording (track and plug-in names leave the computer).

## Speech without a language button

The browser's speech recognition hears one language at a time, so today the mic follows the language of the last request.
True automatic detection needs a multilingual model: whisper.cpp built into the plug-in (CMake, built by the existing Windows CI),
push-to-talk, the model downloaded once on first use. Open: model size against Hebrew quality (CPU use inside the DAW, download size), to be measured.

## Known limits

- The local engine can take a request too eagerly before the brain sees it (e.g. "התוף הבסיסי" became Bass). Next: a confidence gate that hands weak matches to the brain.
- Cubase 11 through Mackie Control and menus can't reach every dialog setting; such requests get "guide".

# Autonomy: from hand-written phrases to a product that learns

Goal (Daniel, 2026-12-08): a commercial product that understands any request, in Hebrew or English, typed or spoken,
and learns Cubase, new plug-ins and extensions by itself, without a developer adding phrases.

Decision (Daniel, 2026-12-08, replacing the earlier hybrid choice): **local only**. "No extra payment, a tool of its own
that depends on nothing." No cloud API, no per-request cost, works offline. Everything below runs inside the plug-in.

## Layers

| Layer | Where | What it does | State |
|---|---|---|---|
| Discovery | plug-in | Reads what this computer has: Cubase's full menu, key commands, installed instruments and effects, each plug-in's parameters and presets, tracks | Menu, plug-ins, parameters, tracks: done. Key commands: fixture only |
| Local engine | plug-in | The routes in `m1/app/Copilot.html`: exact phrasings, channel names, amounts, menu phrasings | Done, grows from QA |
| Local intents | plug-in | A request the routes didn't take is compared with a bank of example phrasings (Hebrew and English) by character n-grams: no model, no download, under 2 ms. The intent becomes one command the engine understands | Done (`INTENT_BANK`, `intentLocal`, `useLocal`) |
| Check and run | plug-in | Sure matches run; likely ones are asked first with the next guess; deletes and recording keep their own confirmation; everything has undo | Done |
| Memory | plug-in | An answer that ran is kept per request (`copilot.intentMemo`); the same words next time run without asking. The user also teaches phrases in the chat ("כשאני אומר X תעשה Y") | Done |
| Speech | plug-in | Language detected automatically, Hebrew or English | whisper.cpp in the plug-in (see below); live mic test pending |

New plug-ins need no code: discovery lists them and their parameters, "תפתח X" and "תשים X על Y" find them by name,
and the generic plug-in engine sets their parameters.

## What was measured (2026-12-08, this container, 4 CPU cores)

| Approach | Result | Verdict |
|---|---|---|
| Local LLM, Qwen3 1.7B (llama.cpp, JSON schema) | 16/50 right, 7.4 s median | Too weak |
| Local LLM, Qwen3 4B | over 20 s per request, still many errors | Too slow inside a DAW |
| Multilingual sentence embeddings (MiniLM, mpnet, e5-large) + kNN | 27–31/50 | No better than n-grams, adds a 0.2–2 GB model |
| Character n-grams + phrase bank (shipped) | blind set 99/112 top-1; every sure match right (72/72); asked 35, answer among the two offered in 30 | Chosen |

The blind set (`m1/test/fixtures/intent-blind.json`) was written by a separate agent that never saw the phrase bank.
`node m1/test/intent-eval.js` re-measures it and fails if top-1 drops below 85% or sure matches below 97% right.

## Extending

- A new intent: add phrasings to `INTENT_BANK` and a line to `intentCommand` that turns it into an engine command.
- Phrasings Copilot asked about and the user confirmed are remembered per user; requests answered "לא, משהו אחר" go to
  the to-teach list, which is the source for new bank phrasings in the next version.

## No cloud

A cloud model behind a server was built before the local-only decision. Daniel asked for it to be removed (2026-12-08:
"I don't want anything paid"): the server and the plug-in's client for it are deleted. Nothing in Copilot calls a paid service.

## Speech without a language button

whisper.cpp v1.9.6 is built into the plug-in (`plugin/Source/Speech.cpp`, `SpeechService.cpp`). The mic records 16 kHz in the
chat page, the plug-in detects the language from the speech (restricted to Hebrew vs English) and transcribes it; no button,
no cloud. The model, `ggml-small-q8_0.bin` (264 MB, MIT, SHA-256 checked), is installed by the installer to
`%APPDATA%/CubaseCopilot/models`; if it's missing, the plug-in fetches it in the background, unasked (Daniel, 2026-12-09:
"transparent to the user"). Settings that matter: the encoder window cut to the clip (`audio_ctx`, 3–6x faster),
greedy decoding without fallbacks, 64 tokens, the project's track and plug-in names as the prompt.

Measured here (8 s FLEURS clips, 8 threads): language right 20/20, about 0.7 s per clip. Without the plug-in, on a CPU
without AVX2/FMA, or until the model is downloaded, the mic uses the browser's recognizer as before.
Not yet measured: real spoken commands with studio jargon, the mic permission inside Cubase's WebView2, CPU while Cubase plays.

## Known limits

- The local engine can take a request too eagerly before the intent layer sees it (e.g. "התוף הבסיסי" became Bass).
- Nonsense that shares words with a phrasing can be matched; if it needs a channel and names none, the engine asks which channel.
- Cubase 11 through Mackie Control and menus can't reach every dialog setting; such requests get a guide.

# PRD — Cubase Copilot (working name)

## Problem
Cubase has thousands of functions hidden behind menus, dialogs and key commands. Routine work (create a track, load a plugin, set levels, route inputs, connect a controller) costs many clicks and breaks creative flow. Beginners get stuck on setup; pros lose time on repetition. Plugin names often say nothing about what the plugin sounds like.

## Target users
| Segment | Core need |
|---|---|
| Producers (e.g. psytrance / techno) | Speed, multi-step chains, staying in flow |
| Hobby players | Setup help in plain Hebrew, "what did you just do" |
| Mix / sound engineers | Precise numeric control, read-back, undo |
| Live techs / backliners | Fast I/O routing and troubleshooting |
| Beginners / learners | Explanations of every action |

First market: Hebrew-speaking Cubase users on Windows. English UI and macOS follow after the beta.

## Existing alternatives
- FL Studio "Gopher", Suno Studio chat, Logic Pro 13 Assistant (US English, subscription), Melosurf (Ableton, Max for Live) and DAWZY (REAPER, open source) are assistants for other DAWs.
- For Cubase: about 10 open-source MCP servers appeared between Nov 2025 and Nov 2026 (e.g. NeoCP, cubase-complete-mcp), all developer-oriented, English, set up by hand and used through a generic chat client. None offers Hebrew, voice, an in-app overlay, guided setup or diagnostics. **This is the competition: differentiation must come from UX, Hebrew voice, safety and zero setup, not from access to the API.**
- Cubase's own Key Commands, Macros and the Logical Editor are powerful but require memorizing and setup.
- Platform risk: Steinberg could ship a native assistant.

## MVP user stories (acceptance criteria)
1. **Open and talk.** A floating bubble docked to the Cubase window opens a Hebrew chat. *AC: open in under 300 ms; a connection status is always visible.*
2. **Mixer control by text.** "Turn the bass down 3 dB", "mute the hats", "pan the pad left". *AC: the value changes in Cubase, the new value is read back, one-click undo.*
3. **Create tracks.** "Open an audio track called Vocal". *AC: the track exists, is named and selected. Cubase only creates tracks through a modal dialog, so this runs as tier 3 (dialog confirm + read-back) or from a curated track preset, and the user is told when a step needs a click.*
4. **Load plugins by description.** "Put a reverb on the vocal" or "something that gives the pad a dreamy space". *AC: the plugin loads into the next free insert; if the match is uncertain, the assistant offers 2–3 options with the reason.*
5. **Voice.** Push-to-talk in Hebrew, with an optional spoken reply. *AC: speech is never sent while Cubase is recording; music jargon accuracy of at least 90% on the internal test set.*
6. **Guided setup and diagnostics.** "Connect my MIDI keyboard" or "no sound from the keyboard". *AC: detects the connected devices and walks step by step, checking each step where the API allows.*
7. **Safety.** Destructive actions need confirmation; every executed action is logged and undoable. *AC: no destructive action runs without explicit approval.*

## Success metric (beta)
- At least 60% of beta users use it in 3 or more sessions a week, 4 weeks after install.
- At least 85% of commands succeed without rephrasing.
- Median latency under 1.5 s for simple commands.

## Out of scope (MVP)
macOS, UI automation (simulated clicks), audio/MIDI editing on clips, mixing "by ear" (auto-mix), wake word, multi-user/cloud projects, mobile control.

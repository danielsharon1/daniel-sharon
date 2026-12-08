# Vortex Forge

AI music creation inside Cubase: generate tracks from a genre or from structured lyrics, remix audio into another
style, and turn a hummed melody into MIDI on any instrument. Runs locally on your own GPU with the open-source
ACE-Step 1.5 model; no per-song fees. The Cubase Copilot can drive it through MCP.

Research and design decisions (Hebrew): [docs/RESEARCH_HE.md](docs/RESEARCH_HE.md)

| Advanced mode | Hum > Instrument |
|---|---|
| ![](docs/img/plugin-advanced.png) | ![](docs/img/plugin-hum.png) |

## Architecture

```
 Cubase ── Vortex Forge VST3 (JUCE) ──┐                      ┌── ACE-Step 1.5 API (127.0.0.1:8001, GPU)
                                      ├─ HTTP ─ Forge Engine ┤
 Cubase Copilot ── MCP (forge_mcp.py)─┘    (127.0.0.1:7865)  └── hum→MIDI (GAME singing transcriber, CPU)
```

- **plugin/** – VST3 insert effect (C++/JUCE 8). Tabs: Create (Simple/Advanced), Hum > Instrument; a remix page for each result.
  Reads the project tempo, records the track input for humming, and results are dragged straight onto the timeline.
- **engine/** – Python service. Lyrics/structure parser (English + Hebrew section names), 311 genres
  (`genre_data.py`: sound, tempo and arrangement, named in English or Hebrew),
  job queue, ACE-Step client, hum→MIDI transcriber, section-marker MIDI export. `mock` provider for working without a GPU.
- **copilot-bridge/** – MCP server exposing the engine as tools to an AI assistant.

## Setup (Windows)

**Ready-made build:** every push builds a Windows bundle in GitHub Actions (workflow *Vortex Forge*, artifact
`VortexForge-Windows`): the VST3, a standalone app, `vortex-forge-engine.exe`, `vortex-forge-mcp.exe` and the
scripts in `windows/` (see `התחלה-מהירה.txt`). No Python or Visual Studio needed. Manual build:

1. **Music model** – run `windows\Setup-ACEStep.ps1` once: it installs
   [ACE-Step 1.5](https://github.com/ace-step/ACE-Step-1.5). Afterwards **Start Vortex Forge** in the Start menu
   starts the model's API and the engine; the models (about 9 GB) download on first run. It goes through
   `windows\acestep_api.py`, which fits ACE-Step to small GPUs (INT8, CPU offload, no language model) and to GPUs
   without bfloat16 (GTX 16xx), where ACE-Step's own `start_api_server.bat` gives silence or is very slow.
2. **Engine** – Python 3.11+:
   ```
   cd vortex-forge\engine
   pip install -e .
   vortex-forge            # serves http://127.0.0.1:7865
   ```
   Env: `FORGE_PROVIDER=acestep|mock`, `ACESTEP_URL`, `FORGE_OUTPUT_DIR` (default `Documents\VortexForge`).
3. **Plugin** – Visual Studio 2022 + CMake:
   ```
   cd vortex-forge\plugin
   cmake -B build -A x64
   cmake --build build --config Release --target VortexForge_VST3
   ```
   Copy `build\VortexForge_artefacts\Release\VST3\Vortex Forge.vst3` to `C:\Program Files\Common Files\VST3\`,
   then rescan plug-ins in Cubase (Studio > VST Plug-in Manager).
4. **Copilot** – Cubase Copilot calls the REST API itself ("תעשה לי אינטרו של 30 שניות בפסיטראנס אפל"). For a
   copilot that is an MCP client, add:
   ```json
   { "mcpServers": { "vortex-forge": { "command": "python", "args": ["C:/path/to/vortex-forge/copilot-bridge/forge_mcp.py"] } } }
   ```

## Using it in Cubase

- Insert **Vortex Forge** on an audio track. Create tab: type a genre (Simple) or a style plus lyrics (Advanced),
  set the length, press Generate, drag a version onto the track. In Advanced mode the "section markers" MIDI
  carries Intro/Verse/Chorus marker events (enable marker import in Cubase's MIDI-file preferences).
- **Lyrics format** – a header on its own line, `Chorus:` or `[Chorus]`; Hebrew works (`פזמון:`, `בית:`, `גשר:`).
  An empty section is instrumental. Recognised: Intro, Verse, Pre-Chorus, Chorus, Post-Chorus, Bridge, Build,
  Drop, Breakdown, Instrumental, Outro.
- **Genres** – naming one, in English or Hebrew, is enough: it adds its own description, tempo and arrangement. The plugin
  shows which one it recognised. With "Project tempo" on, the project's tempo is used if it suits the genre (also at double
  or half time); a project left at Cubase's 120 gets the genre's. Club music comes out instrumental unless a voice is asked
  for ("trance with a female vocal"); words to sing need Advanced.
- **Remix** – the circular arrows on a finished track open its remix page: a new style (empty = the same), its lyrics to
  edit, and how close to the original to stay. Dropping a WAV/MP3 on the plugin opens the page for that file.
- **Hum > Instrument** – put the plugin on a track with your mic as input and monitoring on, Record, hum, Stop.
  You get the melody to drag into the project as MIDI, as a WAV played on the chosen instrument (Hebrew names work: חצוצרה),
  or as a WAV of your own voice. Hum at any tempo: your quarter note becomes the project's. Humming while the project plays
  also keeps the melody's place in the bar.

## REST API (127.0.0.1:7865)

| Method | Path | Body |
|---|---|---|
| GET | `/health` | – |
| POST | `/v1/generate` | `mode` simple/advanced, `description` \| `style`+`lyrics`, `duration_s`, `bpm` \| `project_bpm`, `key_scale`, `instrumental`, `vocal_gender`, `variations` |
| POST | `/v1/remix` | `source_path`, `style`, `lyrics`, `strength` (1 = close to the source, 0 = loosely based on it), `duration_s`, `bpm` |
| POST | `/v1/genre` | `text`, `project_bpm`: the genre a description is taken for |
| GET | `/v1/presets` | – (all genres) |
| POST | `/v1/repaint` | `source_path`, `start_s`, `end_s`, `style`, `lyrics` |
| POST | `/v1/hum2midi` | `audio_path`, `instrument`, `bpm`, `quantize_grid`, `start_beat`, `snap_key`, `render_audio` |
| POST | `/v1/lyrics/parse` | `lyrics`, `bpm`, `duration_s` |
| GET | `/v1/jobs/{id}` | – (poll until `done`/`error`; `result.tracks[].path`) |

Each POST that makes audio also takes `sample_rate`: the project's rate, since Cubase doesn't convert what it imports
(default: the model's 48 kHz).

## Tests

```
cd engine && pip install -e .[dev] && pytest
```
86 tests: lyric parsing, recognising genres, timeline planning, hum→MIDI accuracy (detuned, noisy, 24-bit, repeated notes),
the REST API end to end, and the ACE-Step client against a fake server built from ACE-Step's documented API.

## Status / not yet verified

- Run on Windows 11 with Cubase Pro 11 and a real ACE-Step server on a 4 GB GTX 1650 SUPER (2026-12-08): generate,
  remix, repaint, hum→MIDI, dragging a result onto the timeline, and requests through Cubase Copilot. 30 s of music
  takes about 20 s there. Not yet checked: vocals by ear.
- ACE-Step code and model weights are MIT (checked on the Hugging Face model card).
- Hum→MIDI, measured on 90 recordings of people humming known melodies (HumTrans): 82% of the notes right and 84% of the
  rhythm, whatever the project's tempo (the pitch tracker before it, which still runs where the model isn't installed: 64%, and
  53% falling to 45% at other tempos).
- Next: ARA2 (remix a clip straight from the timeline), stems.

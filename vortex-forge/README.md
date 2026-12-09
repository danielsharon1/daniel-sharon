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
 Cubase ── Vortex Forge VST3 (JUCE) ──┐                      ┌── ACE-Step 1.5 XL (acestep.cpp, GPU; started per track)
                                      ├─ HTTP ─ Forge Engine ┤
 Cubase Copilot ── MCP (forge_mcp.py)─┘    (127.0.0.1:7865)  └── hum→MIDI (GAME singing transcriber, CPU)
```

- **plugin/** – VST3 insert effect (C++/JUCE 8). Tabs: Create (Simple/Advanced), Hum > Instrument; a remix page for each result.
  Reads the project tempo, records the track input for humming, and results are dragged straight onto the timeline.
- **engine/** – Python service. Lyrics/structure parser (English + Hebrew section names), 311 genres
  (`genre_data.py`: sound, tempo and arrangement, named in English or Hebrew),
  job queue, hum→MIDI transcriber, section-marker MIDI export, and a finishing step (`master.py`) that moves each track's
  tonal balance, width and loudness toward released songs of its genre. Providers: `acestep_cpp.py` (used when installed), `acestep.py`
  (a running ACE-Step API server) and `mock.py` for working without a GPU.
- **copilot-bridge/** – MCP server exposing the engine as tools to an AI assistant.

## Setup (Windows)

**Ready-made build:** every push builds a Windows bundle in GitHub Actions (workflow *Vortex Forge*, artifact
`VortexForge-Windows`): the VST3, a standalone app, `vortex-forge-engine.exe`, `vortex-forge-mcp.exe` and the
scripts in `windows/` (see `התחלה-מהירה.txt`). No Python or Visual Studio needed. Manual build:

1. **Music model** – run `windows\Setup-ACEStep.ps1` once: it downloads [ACE-Step 1.5](https://github.com/ace-step/ACE-Step-1.5)
   XL, the turbo version merged with the fine-tuned one (sftturbo50), compressed (4.1 GB), for [acestep.cpp](https://github.com/ServeurpersoCom/acestep.cpp), which is in the bundle
   (built from source by the workflow). A graphics card with 4 GB and Vulkan is enough. Afterwards **Start Vortex Forge** in
   the Start menu starts the engine, which runs the model only while it makes a track. (An ACE-Step server installed by an
   older version, with `windows\acestep_api.py`, still works where these models aren't installed.)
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
  press Generate, drag a version onto the track. Length "Auto" is as long as the lyrics take to sing. In Advanced mode the "section markers" MIDI
  carries Intro/Verse/Chorus marker events (enable marker import in Cubase's MIDI-file preferences).
- **Lyrics format** – a header on its own line, `Chorus:` or `[Chorus]`; Hebrew works (`פזמון:`, `בית:`, `גשר:`).
  An empty section is instrumental. Recognised: Intro, Verse, Pre-Chorus, Chorus, Post-Chorus, Bridge, Build,
  Drop, Breakdown, Instrumental, Outro.
- **Genres** – naming one, in English or Hebrew, is enough: it adds its own description, tempo and arrangement. The plugin
  shows which one it recognised. With "Project tempo" on, the project's tempo is used if it suits the genre (also at double
  or half time); a project left at Cubase's 120 gets the genre's. Club music comes out instrumental unless a voice is asked
  for ("trance with a female vocal"); words to sing need Advanced.
- **Remix** – the circular arrows on a finished track open its remix page: a new style (empty = the same), its lyrics to
  edit, and how close to the original to stay. The original is sped up or slowed down to the new genre's tempo, since a genre
  is hardly itself at another's, unless "Keep the original's tempo" is on. Dropping a WAV/MP3 on the plugin opens the page
  for that file.
- **Hum > Instrument** – put the plugin on a track with your mic as input and monitoring on, Record, hum, Stop.
  You get the melody to drag into the project as MIDI, as a WAV played on the chosen instrument (Hebrew names work: חצוצרה),
  or as a WAV of your own voice. Hum at any tempo: your quarter note becomes the project's. Humming while the project plays
  also keeps the melody's place in the bar.

## REST API (127.0.0.1:7865)

| Method | Path | Body |
|---|---|---|
| GET | `/health` | – |
| POST | `/v1/generate` | `mode` simple/advanced, `description` \| `style`+`lyrics`, `duration_s`, `bpm` \| `project_bpm`, `key_scale`, `instrumental`, `vocal_gender`, `variations` |
| POST | `/v1/remix` | `source_path`, `style`, `lyrics`, `strength` (1 = close to the source, 0 = loosely based on it), `keep_tempo`, `duration_s`, `bpm` (the source's) |
| POST | `/v1/genre` | `text`, `project_bpm`: the genre a description is taken for |
| GET | `/v1/presets` | – (all genres) |
| POST | `/v1/repaint` | `source_path`, `start_s`, `end_s`, `style`, `lyrics` |
| POST | `/v1/hum2midi` | `audio_path`, `instrument`, `bpm`, `quantize_grid`, `start_beat`, `snap_key`, `render_audio` |
| POST | `/v1/lyrics/parse` | `lyrics`, `bpm`, `duration_s` |
| GET | `/v1/jobs/{id}` | – (poll until `done`/`error`; `result.tracks[].path`) |

Each POST that makes audio also takes `sample_rate`: the project's rate, since Cubase doesn't convert what it imports
(default: the model's 48 kHz), and `finish` (default on; not for repaint): the finishing step above.

## Tests

```
cd engine && pip install -e .[dev] && pytest
```
105 tests: lyric parsing, recognising genres, timeline planning, hum→MIDI accuracy (detuned, noisy, 24-bit, repeated notes),
the REST API end to end, finding and changing a song's tempo, both ACE-Step providers against fakes of them, and the finishing step.

## Status / not yet verified

- Run on Windows 11 with Cubase Pro 11 and a 4 GB GTX 1650 SUPER (2026-12-08): generate, remix, repaint, hum→MIDI,
  dragging a result onto the timeline, and requests through Cubase Copilot. With acestep.cpp, two minutes of music take about
  45 s there, four about 90 s, and five over 6 minutes: past four, the model no longer fits in 4 GB.
- Songs, scored by programs against real songs of each genre (how alike they sound, the music, the sound, the mix, and which of the
  words a speech recogniser hears): three songs in each of 26 genres, made as the engine makes them, average 8.3 to 9.8 out of 10
  per genre, 9.2 in all. Single songs range from 7.4 (drum and bass) to 9.9. Nobody has judged them by ear yet. With the model
  and finishing step installed on 2026-12-09, one song per genre: 9.3 in all, none under 8.5 (the same songs before: 9.05).
- Hebrew lyrics, transcribed by a Hebrew speech recogniser from the separated vocals: 88% of the letters sung are heard (18 songs
  in six Israeli styles; 80% with the model before). Niqqud, Latin letters and slower singing were tried and did worse.
- Remixes, scored the same way on 8 pairs of genres, slider in the middle: music 9.4, sound 9.7, mix 9.1, words 7.2, and 4.5 for sounding like
  the new genre, where released remixes by artists get 6.3. Before the tempo was changed that was about 1. A new song in the
  genre with the same words also gets about 4.6, so the rest is in the words' structure: verses written for pop, in techno.
  With the model installed on 2026-12-09: words 8.6, style 4.1.
- ACE-Step code and model weights are MIT (checked on the Hugging Face model card).
- Hum→MIDI, measured on 90 recordings of people humming known melodies (HumTrans): 82% of the notes right and 84% of the
  rhythm, whatever the project's tempo (the pitch tracker before it, which still runs where the model isn't installed: 64%, and
  53% falling to 45% at other tempos).
- Next: ARA2 (remix a clip straight from the timeline), stems.

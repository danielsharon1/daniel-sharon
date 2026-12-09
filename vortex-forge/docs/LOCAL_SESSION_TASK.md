# Vortex Forge — local Windows session task

This file is the single source of instructions for a Claude Code session running
**locally on Daniel's Windows PC** (next to Cubase). A cloud session could not reach
the PC, so everything that needs the PC, the GPU or Cubase is done from here.

## Rules

- Talk to Daniel in Hebrew; code, commits and technical files in English.
- Installs and changes needed for this task are approved. Ask before anything
  destructive (deleting his files/projects) or anything that costs money.
- Repo: `danielsharon1/daniel-sharon`, branch `claude/ecstatic-brahmagupta-n4byjf`,
  folder `vortex-forge/`. Read `vortex-forge/README.md` and `vortex-forge/docs/RESEARCH_HE.md` first.
- Commit Vortex Forge changes to that branch. Commit CubaseCopilot changes in the
  CubaseCopilot project's own repo/folder, following its conventions.
- Keep a short progress log at the bottom of this file (section "Progress log")
  and commit it, so the next session knows where things stand.

## Already done (cloud session)

- Engine tests: 35 pass. Linux build click-tested. Windows VST3 passes pluginval strictness 5.
- The ACE-Step provider (`engine/forge_engine/providers/acestep.py`) was checked
  against the ACE-Step-1.5 server source (commit `ca1e85f`, `acestep/api/http/`):
  request fields, multipart `src_audio` upload, `/query_result` envelope and
  `/v1/audio` match. Commit `3ab1747` added server progress, error text, `models_initialized`
  from `/health`, and absolute file URLs.
- Latest Windows bundle (includes `3ab1747`): CI run **48030778421**, artifact `VortexForge-Windows`.

## Not verified yet

A real ACE-Step server with models, the plugin inside Cubase, Hum > Instrument with a
real mic, and the Copilot integration.

## Steps

1. **Inventory (report to Daniel):** Cubase version (registry `HKLM\SOFTWARE\Steinberg`
   or the exe file version under `C:\Program Files\Steinberg\Cubase*`), GPU model and VRAM
   (`nvidia-smi`), free disk, Python/git/uv/gh availability.
2. **Clone or update** the repo at the branch above. If there is no local clone, clone to
   `%USERPROFILE%\source\daniel-sharon`.
3. **Install the plugin** from the CI bundle:
   `gh run download 48030778421 -R danielsharon1/daniel-sharon -n VortexForge-Windows`
   (or build locally per README if gh is unavailable), then run `Install-VortexForge.ps1`.
   It self-elevates: tell Daniel when the UAC prompt appears.
4. **ACE-Step:** run `windows/Setup-ACEStep.ps1`, then start the API with `start_api_server.bat`
   in `%LOCALAPPDATA%\VortexForge\ACE-Step-1.5`. Choose settings that fit the VRAM per ACE-Step's
   README tiers. Wait for the model download and until `GET http://127.0.0.1:8001/health`
   returns `data.models_initialized: true`.
5. **Real end-to-end test:** start `vortex-forge-engine.exe` (default provider `acestep`) and,
   through the REST API, run: simple generation ("uplifting psytrance", 30 s); advanced with
   structured lyrics (Intro/Verse/Chorus/Outro); a remix of the first result; hum2midi on a WAV.
   If any request/response differs from what `acestep.py` expects, fix the provider,
   add/adjust tests in `engine/tests/test_api.py` (FakeAceStep), run `pytest`, commit and push.
6. **Cubase check with Daniel:** ask him to rescan plug-ins, insert Vortex Forge on an audio
   track, generate, and drag a result onto the timeline; also try Hum > Instrument with his mic.
   Collect what he reports and fix issues.
7. **Copilot:** inspect the `CubaseCopilot` project on this PC. Work out how it calls tools
   (MCP client? Claude API tool use? something else) and integrate Vortex Forge the cleanest
   way: register `vortex-forge-mcp.exe` / `copilot-bridge/forge_mcp.py` as an MCP server, or
   call the REST API. A request like "make me a 30-second dark psytrance intro" should
   generate a track and import it into the Cubase project where the Copilot can (also markers
   and MIDI). Don't rewrite the Copilot; keep changes focused.
8. **Report to Daniel in Hebrew:** what works, what was tested, what failed or remains.

## Progress log

- (cloud) Provider aligned with ACE-Step 1.5 source; bundle run 48030778421. PC steps 1–8 pending.
- (PC, 2026-12-08) **Step 1:** Cubase Pro 11.0.41; GTX 1650 SUPER 4 GB (no bf16); Ryzen 9 5900X; 32 GB RAM; C: (SSD) 120 GB
  free, D: (HDD) 1.8 TB free; git, Python 3.12/3.11, CMake, VS 2022 Build Tools, uv; no gh.
- **Step 2:** cloned to `%USERPROFILE%\source\daniel-sharon`.
- **Step 3:** no gh, so built locally; VST3 installed in `Common Files\VST3`.
- **Step 4:** installed in `C:\VortexForge` (`ACE-Step-1.5`, `app`) instead of `%LOCALAPPDATA%`: the Hebrew user name broke
  Python's `.pth` reading, and the Claude app's writes to AppData are hidden from other programs. `windows/acestep_api.py`
  starts the API with INT8 + CPU offload and no LM on small GPUs (the API server itself never applies INT8). float16 gave
  NaN on this GPU and emulated bf16 was 7 times slower, so it computes in float32 on INT8 weights. Start menu: "Start
  Vortex Forge" (about 1 minute to load). `/health`: `models_initialized: true`, `llm_initialized: false`.
- **Step 5:** through the REST API with the real model: simple 30 s of music in 20 s; advanced with lyrics 60 s in 24 s, and
  `markers.mid`; remix of the first in 48 s; repaint changed only the range asked for; two versions of 180 s in 167 s;
  hum2midi 8/8 notes right on a synthetic hum. The provider works without the LM; 42 tests pass. Vocals not judged by ear.
- **Step 7:** Cubase Copilot parses requests by rules and is no MCP client, so it calls the REST API through its plugin
  (branch `claude/friendly-cannon-frh9gv`, `cubase-copilot/`). In Cubase, with everything stopped, "תעשה לי טראק פסיטראנס אפל
  עם אינטרו, דרופ ואאוטרו של דקה" started Vortex Forge, generated with the real model and imported the audio on a new track
  in under 90 s; the section markers were imported from its MIDI file after it offered to change the tempo to the track's.
  Found and fixed there: Cubase didn't convert the model's 48 kHz in a 44.1 kHz project (slow and low), so requests now
  carry `sample_rate`. Known: importing the marker MIDI also adds a HALion Sonic SE track.
- **Step 6:** in Cubase with the real model: Generate from the plugin window (two versions of 65 s in
  111 s), the result dragged onto the timeline at the right length; Hum > Instrument recorded a synthetic hum playing on
  the track, 8/8 notes right, and its MIDI dragged into the project. Then Daniel hummed into his microphone (Focusrite input 1, a mono track with
  Monitor on): the six notes, G G F# E F# C, match the pitches measured in the recording; a 0.3 s low sound at its start
  was left out. The MIDI is on a trumpet track. Daniel also generated a 180 s track from the window in 75 s. Daniel has yet
  to say whether both sound right. Fixed: two recordings without Monitor were silent and still showed "ready", so an empty
  recording now shows why in its row (the plugin part loads when Cubase next starts; not yet seen there). Hebrew lyrics went
  to the model as English; the engine now tells it the language of the lyrics (Hebrew or English), running since 14:27.
- **Step 8:** reported to Daniel in Hebrew, 2026-12-08, and again after the microphone test.
- **After the task (2026-12-08):** Daniel asked for the remix to start from a result instead of a tab, and for genres the
  model gets right.
  - Remix: circular arrows on each finished row open its remix page (new style, lyrics, "Close to the original / Very
    different"). Measured through the engine, deep house into drum and bass: the close end is a near copy (onsets .99 alike), the
    middle is heard as Drum n Bass .80 with part of the source (.20), the far end shares hardly anything (.01).
  - Genres: 311, from six research passes over written guides and the transcripts of ten YouTube lessons (read, not heard).
    Many tempos rest on one source, and the Hebrew names and the Mizrahi, Hebrew drill and zenonesque entries are unverified.
    Before, "trance" reached the model as "trance, 120 bpm". Judged by MAEST's Discogs style classifier on 45 s clips, the right
    style was in its top 3 for 4 of 12 genres before and 11 of 12 now (seed 3; the 12th, reggae, came first with seed 5).
    Techno is heard as Tech House first. Section tags in the lyrics matter as much as the caption. Not judged by ear.
  - The ACE-Step server grew by 6 GB per track, to 103 GB; now flat at 13 GB (`windows/acestep_api.py`).
  - Installed: the engine (running since 15:48) and the VST3, which Cubase loads when it next starts. The remix page was
    tested off-screen and pluginval passed in CI; not yet seen inside Cubase, where Daniel had an unsaved project open.
- **Humming (2026-12-08):** Daniel's recordings came out with wrong notes and rhythm. Three causes: the pitch tracker lost a
  low voice and merged repeated notes, the key snap moved right notes, and the hum was put on the project's grid although
  it was hummed at 118–134 bpm against the project's 143. Now a neural singing transcriber (GAME small, MIT, on the CPU)
  hears the notes and the hum's own tempo sets the rhythm. On 90 HumTrans recordings with known notes, the whole pipeline went from 64%
  of the pitches and 53% of the rhythm right (45% when the tempo was 12% off) to 82% and 84% (84–86% at any tempo).
  Daniel's four recordings give steady patterns, but there is no written melody to check them against. The result is now draggable
  as MIDI, as a WAV on the chosen instrument, and as a WAV of the voice. Installed: engine 16:46; the VST3 loads when
  Cubase next starts.
- **Songs and remixes (2026-12-08/09):** Daniel asked for a song with lyrics in each genre, compared with real ones until it gets 8
  out of 10, then for the same check of the remixes. Everything here is judged by programs, not by ear: `D:\vf-build\eval` compares
  with previews of real songs.
  - Music model: ACE-Step 1.5 XL turbo instead of the small one, through acestep.cpp (4-bit, Vulkan), which fits 4 GB; no server
    on port 8001 any more. Song scores went from 8.6 to 9.0 on average, and all 26 genres are at 8.0 or more. Its language model was
    tried and left out: no better songs, and gibberish for lyrics, in Hebrew above all.
  - Length "Auto": as long as the lyrics take to sing. Songs at a fixed length dropped words.
  - Remixes hardly took on the new genre (style 1 out of 10), because the model takes the beat from the source. The source is now
    stretched to the genre's tempo first (style 4.5; released remixes get 6.3 on this scale), and the slider keeps from 1.6 (very different)
    through 2.6 (middle) to 6.6 (.9 close) of 10 of the original's harmony. Tried without gain: the vocals alone as the source, the original's vocals
    over a new instrumental, a club arrangement, a song of the genre as a reference.
  - Installed: the engine (00:06) and the VST3 ("Auto" length, "Keep the original's tempo"), which Cubase loads the next time
    the plugin is inserted; not yet seen inside Cubase. Tested through the installed engine: a Hebrew song with Auto length,
    remixes, repaint, a 5-minute track, and one of Daniel's hum recordings.
  - The model ended its music 2 to 5.5 s before the length asked for and left silence (found by the Copilot session on 20 s
    clips). It is now asked for 3 s more and the silence is cut, so a track ends within about 2 s of its length.
  - Remixes into club genres (drum and bass, house, techno, psytrance), two seeds each: with the words placed as club tracks place
    them (a verse after the intro, the chorus in the breakdown and the last drop) the genre came through a little more (style 4.2
    instead of 3.5) but half the words were lost (4.1 instead of 7.0); the chorus alone, 4.1 and 2.1. Left as it was.
- **2026-12-09:** three songs per genre, made as the engine now makes them (3 s longer, silence cut): every genre averages 8.2 or
  more (techno 8.3, drum and bass 8.4, trance 8.5 the lowest; 9.2 over all 78). Drill had two songs under 8 and heard as pop; a plainer
  description (sliding 808s, skippy hi-hats, cold street rap) took it from 8.2 to 8.65, none under 8.2. A liquid drum and bass
  description did worse (7.8) and was left out. Installed: engine 09:30.
- **Sound and Hebrew (2026-12-09):** Daniel: better sound, and Hebrew lyrics sung more clearly. Measured, not heard.
  - Hebrew is now measured on its own (`hejudge.py`): the vocals are separated (HDemucs), transcribed by a Hebrew speech
    recogniser (ivrit-ai whisper-large-v3-turbo) and compared with the lyrics, as the share of words and of letters heard.
  - Music model: XL "sftturbo50" (turbo merged half and half with the fine-tuned model) instead of XL turbo, same size and speed.
    Hebrew letters heard 80% → 88% (18 songs in six Israeli styles), production quality higher in 24 of 26 genres, songs 9.05 →
    9.19 (one per genre); remixes keep more words (7.2 → 8.6), style 4.1 instead of 4.5 (within the noise of 8 pairs). The less
    compressed turbo (Q5) needs over 4 GB: 10 minutes a song.
  - Tried for Hebrew and dropped: lyrics with niqqud (words 33%) or in Latin letters, "clear diction" or "sung in Hebrew" in the
    description, language "unknown", singing 25% slower, long lines split in two, 12 steps instead of 8, another solver.
  - Finishing step (`master.py`): our mixes have 1.5–2.5 dB too much 250–500 Hz, 2.4 dB too little 6–11 kHz, are wider and a
    little quieter than released songs. Matched fully, the mix score rose 9.1 → 9.7, but 3–4% fewer Hebrew letters were heard
    (the EQ and the fast limiter each took some). Installed lighter: a third of each band's difference, at most 1.5 dB louder, a
    limiter that holds its gain around peaks: mix 9.4, Hebrew as before (4 songs lower, 5 higher). On by default, not for repaint.
  - Installed: engine 14:45 with the new model (the old one moved to `D:\vf-build\models`). Through it: Hebrew rap 93% of the
    letters, mizrahi 81%, all at -1 dBFS peak, 40–55 s a song.
- **Training feasibility (2026-12-09):** Daniel wants the model itself improved, for free, on his own music only. Training from
  scratch is out of reach. A LoRA on ACE-Step XL looks feasible: ACE-Step's trainer handles XL and fp16, the installed runner
  loads LoRAs, and a free Kaggle T4 (16 GB) should fit with 30–45 s clips. Not yet tried. Plan in `docs/TRAINING_PLAN.md`:
  first clearer Hebrew, from the model's own clearest clips, then Daniel's sound from his tracks. Needs a Kaggle account
  that Daniel opens himself.
- **Hebrew training set and Kaggle notebook (2026-12-09):** Daniel opens Kaggle himself; lyrics from his own songs.
  - Lyrics: 9 of his Hebrew songs from his Suno library (his YouTube channel isn't visible without his sign-in); the song
    that names him is left out, two are held out to measure the layer.
  - 255 takes sung by the installed model in six Israeli styles and scored by `hejudge`; the 54 clearest kept (91% of
    letters heard on average, 36 minutes). The held-out songs average 65%.
  - `training/kaggle_hebrew_lora.ipynb` (written by `training/make_notebook.py`) builds sftturbo50 from the official weights
    and trains a LoRA on a free T4. Dry-run end to end here on the small model (`D:\vf-build\train\nbtest.py`); that found
    and fixed two faults (tensor folder outside the trainer's root; failed training reported as success). The installed
    runner loads the layer it writes. Whether XL fits the T4 is known only after the Kaggle run.
  - For Daniel: `Documents\VortexForge\אימון` (zip of the clips, the notebook, Hebrew steps). The engine gets adapter
    support only after a layer proves clearer on the held-out songs.
- **Training set from Daniel's real songs (2026-12-09):** Daniel: no Suno and no model-made audio as examples, only songs
  made by people, his own, from YouTube or Spotify; compare against how he sings. The set above (model takes on Suno lyrics)
  was withdrawn before any upload.
  - 33 non-VORTEX videos from his channel (audio only, his uploads): 25 sung in Hebrew, 21 with lyrics in the description.
    Each line placed in time by aligning the lyrics with the recognised words; cut into 60 clips from 23 songs, 39 minutes.
  - He is heard at 86% of letters; the installed model singing the same held-out lines: 45%.
  - Notebook set to 80 rounds, a checkpoint every 10; dry run passed on two of his clips. Upload `vf-hebrew-songs.zip`.
- **The first layer trains (2026-12-09):** on this PC and on Kaggle at once.
  - This PC: the model is built from the app's own GGUF (no 40 GB download), and the 4 GB card trains XL by streaming one
    layer at a time (`training/local/`). Two fp16 faults found here would have stopped any fp16 run: the VAE gives NaN, and
    XL's residual passes fp16's limit; on a T4 the condition encoder overflows too. All three fixed; this card trains in fp32.
  - Kaggle (Daniel signed in): the clips as a private dataset, the notebook running on a T4, 80 rounds.
  - The app's engine could not load a layer into the Q4_K_M model on Vulkan; patched (`acestep-cpp-adapter-vulkan.patch`),
    built and checked, not yet installed in the app.

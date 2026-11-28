# Cubase Feature Map for an AI Assistant (status as of 28 November 2026)

Scope: Cubase Pro on Windows, with edition limits noted. Primary sources are Steinberg's release notes, the edition comparison page, the Cubase 16 / 15 / 14 Operation Manuals ("Help") and Plug-in References on steinberg.help (read through the portal's content API), the Steinberg Help Center troubleshooting articles, and the Steinberg forum (Cubase category, top threads by views). Third-party news and reviews were only reachable as search snippets, so they are marked as secondary.

Method note for the report writer: www.steinberg.net pages render client-side; their text was extracted from the embedded page state (`window.__INITIAL_STATE__`). The steinberg.help pages were read through the Fluid Topics API (`/api/khub/maps/...`). Forum data came from the Discourse JSON endpoints. Sites other than the Steinberg hosts (MusicRadar, Sound On Sound, SonicState, MusicTech, etc.) could not be fetched directly in this session. The claims attributed to them come from search-result summaries only.

---

## 1. Current versions, release timeline, maintenance updates, and editions

### Takeaway
**Cubase 16 is the newest version that has shipped.** It was released on 4 November 2026 in Pro, Artist and Elements, with AI and LE as OEM editions. Steinberg's forum shows the release build as **16.0.5**. No later 16.x maintenance update had appeared by 28 November 2026. Cubase 15 (5 November 2025) had five maintenance or hotfix releases: 15.0.6, 15.0.10, 15.0.20 (which added features), 15.0.21 and 15.0.30, followed by **15.0.40** on 14 October 2026. Steinberg's pattern is one major release a year, in early November, with a free "grace period" update for licenses activated from about a month before. Many features are restricted to Pro, which matters for an assistant: Modulators, Stem Separation, Expression Maps, Control Room, VCA, Direct Routing, MixConsole Snapshots, Spectral Comparison EQ, Dolby Atmos, Global Tracks, Project Logical Editor and more.

### Cited Findings

**Release timeline (major versions)**
- Cubase 12: released 2 March 2022. Its grace period started 10 November 2021. — [Cubase 12 release notes](https://www.steinberg.net/cubase/release-notes/12/); [forum "Cubase 12 out now!" (created 2022-03-02)](https://forums.steinberg.net/t/769760)
- Cubase 13: released 2 November 2023. Its grace period started 23 August 2023. — [Cubase 13 release notes](https://www.steinberg.net/cubase/release-notes/13/); [forum "Cubase 13 out now!" (2023-11-02)](https://forums.steinberg.net/t/876202)
- Cubase 14: the forum release thread "Cubase 14 available now" was created 6 November 2024, and the 14.0 Plug-in Reference is dated 2024-11-04. — [forum thread 948453](https://forums.steinberg.net/t/948453); [steinberg.help maps listing](https://www.steinberg.help/api/khub/maps)
- Cubase 15: released 5 November 2025. Its grace period began 8 October 2025. — [Cubase 15 release notes](https://www.steinberg.net/cubase/release-notes/15/)
- Cubase 16: available 4 November 2026. Its grace period started 7 October 2026: anyone who redeemed a Download Access Code for Pro/Artist/Elements 15 or earlier on or after that date gets the matching 16 edition free. — [Cubase 16 release notes](https://www.steinberg.net/cubase/release-notes/16/); [forum "Cubase 16 out now!" (Matthias Quellmann, 2026-11-04)](https://forums.steinberg.net/t/cubase-16-out-now/1044958)
- A forum thread titled "Cubase 16.0.5 has arrived!" was posted on release day ("Check your download manager… it's real"). This suggests the initial public build is 16.0.5. — [forum thread 1044946](https://forums.steinberg.net/t/cubase-16-0-5-has-arrived/1044946)
- Similarly, the 15.0.6 hotfix notes mention values "entered in Cubase 15.0.5". This suggests Cubase 15 shipped as build 15.0.5. — [Cubase 15 release notes](https://www.steinberg.net/cubase/release-notes/15/)

**Maintenance updates (selected)**
- 12.x: 12.0.10 (13 Apr 2022, added Dolby Atmos for music and multi-track freeze), 12.0.20 (27 Apr 2022), 12.0.30 (8 Jun 2022), 12.0.40 (3 Aug 2022), 12.0.50 (3 Nov 2022, more MIDI Remote features), 12.0.52 (22 Nov 2022), 12.0.60 (30 Mar 2023), 12.0.70 (28 Jun 2023). — [Cubase 12 release notes](https://www.steinberg.net/cubase/release-notes/12/)
- 13.x: 13.0.20 (12 Dec 2023), 13.0.21 Windows graphics fix (25 Jan 2024), 13.0.30 (20 Mar 2024, UI refinements and project files larger than 2 GB), 13.0.40 (28 May 2024), 13.0.41 (13 Jun 2024), 13.0.50 (24 Oct 2024, Windows on Arm preview), 13.0.51 (4 Dec 2024), 13.0.55 (26 Mar 2025). — [Cubase 13 release notes](https://www.steinberg.net/cubase/release-notes/13/)
- 14.x: 14.0.10 (4 Dec 2024), 14.0.20 (12 Mar 2025, official Windows on Arm support plus Score Editor, Pattern Editor, export and event-volume features), 14.0.30 (4 Jun 2025), 14.0.32 (20 Jun 2025), 14.0.40 (22 Oct 2025), 14.0.41 (3 Dec 2025, Dolby Atmos stability). — [Cubase 14 release notes](https://www.steinberg.net/cubase/release-notes/14/)
- 15.x — all from the [Cubase 15 release notes](https://www.steinberg.net/cubase/release-notes/15/):
  - 15.0.6 hotfix (3 Dec 2025): stability fixes for Dolby Atmos, Hub start-up and projects with missing plug-ins.
  - 15.0.10 (27 Jan 2026): patterns inherit chords from Chord Input; a Pattern field on the info line; Pattern Editor auto-scroll; HALion Sonic resizing (with HALion Sonic 7.1.50); Omnivocal beta 1.1.3; many Score Editor and Expression Map fixes.
  - 15.0.20 (1 Apr 2026), a feature update:
    - Folder Tracks with an optional summing Group Channel.
    - WaveLab Go as an ARA extension (Pro and Artist).
    - A Step Selection tool in the Pattern Editor (Pro and Artist).
    - Automation copy/paste between tracks, improved Auto-Latch/Cross-Over punch-out, and a vertical Automation Panel that can also live in the Right Zone.
    - Up to 256 FX tracks (Pro).
    - Seven scale-based Chord Pad presets.
    - Chord-symbol presets and custom guitar tunings/capo in the Score Editor.
    - Resizable Padshop and Retrologue, and a dockable MediaBay.
    - Video export at UHD/HD/SD on a GPU engine.
    - Omnivocal beta updates, including CC11 for Power, CC1 for Vibrato and CC7 for Output.
  - 15.0.21 (17 Apr 2026): fixed regressions in 15.0.20, including Logical Editor preset values reset to 0, export/Render in Place hangs, and corrupted MIDI Control insert settings.
  - 15.0.30 (3 Jun 2026): a free Celemony **Tonalic essential** license for Pro and Artist 15 customers, which adds a Right Zone tab; Folder/Group-channel routing fixes; Novation Launch Control 3 support; **MIDI Remote API 1.3**.
  - **15.0.40 (14 Oct 2026)**: fixes to Render in Place with Q-Link, the Play tool, Expression Map presets, the MixConsole pan context menu, automation (preview and punch-out), saving modulator names, VariAudio stability and 64-bit float preview.
- 16.x: the release-notes page lists only the 16 launch content, and no 16.0.x maintenance update was found as of 28 Nov 2026. — [Cubase 16 release notes](https://www.steinberg.net/cubase/release-notes/16/)

**Cubase 16 headline features (shipped 4 Nov 2026)** — [Cubase 16 release notes](https://www.steinberg.net/cubase/release-notes/16/); [Cubase Pro 16 manual "New Features"](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/new_features/new_features.html)
- **Instrument Stacks** (Pro and Artist): several VST instruments, Sampler Tracks and Drum Tracks combine into one playable stack track. Each layer has its own key and velocity ranges, transposition and MIDI modifiers. Stacks can be saved and loaded as presets, and they appear in the MixConsole as a folder-group type.
- **Redesigned Settings workspace**. Preferences, Key Commands, Project Setup, Audio Connections, External Devices and the MIDI Remote scripts are now one searchable, non-modal "Settings" dialog. Setting up external instruments and effects is streamlined: audio, MIDI and sync in one place.
- **Improved Stem Separation** (Pro only), using zplane technology. It now has 6 categories: vocals, drums, bass, piano, guitar and other. Cubase 15 had 4.
- **Key Editor**: a **Strum** Inspector section, a **Stretch Selection** mode of the Object Selection tool (accelerando and ritardando without changing tempo), and a **Lyrics lane / lyric events**.
- **Redesigned Tempo Detection** that applies the detected tempo straight to the Tempo Track. "Musical Mode" has been renamed **"Follow Tempo"**.
- **Spectral AudioWarp modes** (Pro only), based on HALion-team algorithms.
- **New content and tools**:
  - **DrumChain**: a drum multi-effect with up to 6 re-orderable modules and 42 presets (Pro and Artist).
  - **VocalTouch**: a style-based vocal processor with 30 presets covering 15 styles (all editions).
  - **Omnivocal Basic**: Yamaha Omnivocal NX singing synthesis with 2 voicebanks (all editions). Omnivocal Pro, with 10 voicebanks, is sold separately.
  - **Module**: an FM Lab-based HALion Sonic library with 200+ presets (Pro and Artist).
  - Five Wavetick sample packs.
  - **Waves Illugen** sample-generation integration in the Right Zone, with a two-month voucher.
- **Ableton Link** (all editions). **MIDI 2.0**: Note Expression for per-note controllers and Note On Orchestral Articulations. **Windows MIDI Services** on Windows 11 25H2 or later.
- **Quick Help**: context help in the Left Zone or a floating window. It is rolling out gradually and does not cover every area yet.
- **ASIO-Guard** pre-processing buffer extended from about 100 ms to up to 280 ms.
- **Other improvements**:
  - Routing: 16 audio sends per channel (was 8); 8 Control Room cue sends and 8 MIDI sends (was 4).
  - Drag and drop of inserts, Channel Strip modules and Modulators between tracks. Dropping an insert onto empty Track List space creates an FX Channel.
  - Plug-in handling: a key command that opens a plug-in selector and adds an insert; "remove bypassed/deactivated plug-ins"; parameter randomization for Steinberg plug-ins; better Modulator latency compensation.
  - MIDI: CC names can be renamed globally or per track; "Create Drum Map from Instrument" (Drum Machine pad names).
  - New mastering FX-chain presets for each edition.
  - Redesigned Pool. Key commands can be assigned from context menus. Folder expand/collapse state syncs between the Track List and the MixConsole.
  - Onboarding: a Guided Tour of the Project Window.
  - MIDI Remote factory scripts can now update separately from Cubase.
  - Video: output to the on-screen player and a Blackmagic device at the same time.
  - Import of M4A, M4B and M4R files (AAC).
  - Sampler Track and Drum Machine: pitch detection, Quantize Pitch and phase invert.

**Cubase 15.0.0 headline features (5 Nov 2025)** — [Cubase Pro 15 manual "New Features"](https://www.steinberg.help/r/cubase-pro/15.0/en/cubase_nuendo/topics/new_features/new_features.html); [Cubase 15 release notes](https://www.steinberg.net/cubase/release-notes/15/)
- Redesigned Cubase Hub.
- **Stem Separation** of mixed audio (Pro).
- **Six new Modulators**: Random, Attack Decay, Morph LFO, Wavefold LFO, Crossfader and Sample & Hold.
- MIDI 2.0 RPN/NRPN controller support.
- A completely redesigned **Expression Maps** system.
- New plug-ins **UltraShaper** and **PitchShifter**.
- Volume and Pan as track controls, with new track-control presets (Standard, Simple, Recording, Mixing).
- **Plug-in UI scaling**.
- Sampler Track hot-swap from the Media Rack.
- Automation context-menu overhaul and a searchable parameter selector.
- **Pattern Editor Melodic Mode**, for monophonic and polyphonic step sequencing.
- Redesigned VST Plug-in Manager, with a filter for plug-ins used in the active project and separators.
- **Quick Audio Export**, also available on the toolbar.
- An "Audio Settings" window drawn from Studio Setup.
- A status-line display of the driver buffer size.
- Horizontal scroll direction unified across Windows and macOS.
- Known issues at launch: Stem Separation was not available on Windows on Arm, and Steinberg advised using 14.0.32 for Dolby Atmos projects.
- Search summaries of reviews and news add: Omnivocal (beta) in all three editions, Groove Agent SE 6 (scalable UI, new mixer and effects), Writing Room Synths, 40 new Drum Machine kits, and a 4-stem split (vocals, drums, bass, other). — [MusicRadar review](https://www.musicradar.com/music-tech/daws/steinberg-cubase-15-review); [Synth Anatomy](https://synthanatomy.com/2025/11/steinberg-cubase-15-daw-receives-a-major-update-with-new-features.html); [Attack Magazine](https://www.attackmagazine.com/news/cubase-15-released-heres-whats-new/) (secondary, snippet-only)
- Reviews: MusicRadar called it "A strong update overall…" and said Modulators were still basic in pattern management and copy/paste. Audiofanzine scored Cubase Pro 15 9/10. — [MusicRadar](https://www.musicradar.com/music-tech/daws/steinberg-cubase-15-review); [Audiofanzine](https://en.audiofanzine.com/general-sequencer/steinberg/cubase-pro-15/editorial/reviews/screencast/test-cubase-pro-15.html) (snippet-only)

**Cubase 14 headline features** — [Cubase Pro 14 manual "New Features"](https://www.steinberg.help/r/cubase-pro/14.0/en/cubase_nuendo/topics/new_features/new_features.html)
- 14.0.0:
  - A Dorico-powered **Score Editor** that replaced the old one.
  - New plug-ins: **Shimmer**, **StudioDelay**, **AutoFilter**, **Underwater** and **Volume**.
  - **SpectraLayers Go 11** as an extension.
  - A new **Drum Track**, made up of the **Drum Machine** and the **Pattern Editor**.
  - The first set of six **Modulators**.
  - Large **Range tool** improvements.
  - Event Volume curves.
  - Reorderable MixConsole channels.
  - Note-off velocity, velocity variance and **play probability** in the Key and Drum Editors.
  - SuperVision color mapping and a music loudness scale.
  - Auto Saves folder.
  - Full MixConsole in the Lower Zone.
  - **Control Room overhaul**.
  - ADM and Ambisonics (4OA) improvements.
  - Video playback up to 8K.
  - **Audio Performance Monitor** (shows dropouts and suggests fixes).
- 14.0.20:
  - Dorico and MusicXML import into the Score Editor.
  - Pattern Editor undo.
  - Range-tool segment auto-detection.
  - Play or loop the selection with the tracks soloed.
  - Record from selection start.
  - Markers from WAV files.
  - Export of arranger chains and cycle markers.
  - DAWproject automation.
- 14.0.30: DAWproject channel-strip settings.

**Cubase 13 (2 Nov 2023)**
- The release notes discontinued the Project Browser and VST Transit. They also note hybrid-CPU (P/E-core) optimisation. — [Cubase 13 release notes](https://www.steinberg.net/cubase/release-notes/13/)
- Search summaries name VocalChain as the headline plug-in, along with a refreshed MixConsole without the Racks section, extended Key and Drum Editors (including the Range tool in MIDI editors and multi-part editing in Pro), and the return of the Vocoder. Reception was mixed: MusicTech gave 10/10, while Sound On Sound called it "light on headline features". — [MusicRadar news](https://musicradar.com/news/steinberg-cubase-13); [MusicTech review](https://musictech.net/reviews/digital-audio-workstations/steinberg-cubase-pro-13-review/); [Sound On Sound review](https://www.soundonsound.com/reviews/steinberg-cubase-pro-13) (snippet-only)
- Strong forum backlash over the Cubase 13 look: "Cubase 13 is great, but the look changed for the worse" is the most-viewed Cubase thread, at 36.6k views and 699 posts. — [forum top threads (all time)](https://forums.steinberg.net/c/cubase/6/l/top?period=all)

**Cubase 12 (2 Mar 2022)** — [Cubase 12 release notes](https://www.steinberg.net/cubase/release-notes/12/)
- **Steinberg Licensing** replaced the USB-eLicenser: one license on up to 3 computers, no dongle.
- The **MIDI Remote** API and integration for controllers.
- Scale Assistant in VariAudio.
- Chord events created from audio.
- An overhauled Logical Editor, Project Logical Editor, Input Transformer and Transformer.
- FX Modulator and Raiser plug-ins.
- Lin One Dither replaced UV22HR.
- Fourth MixConsole, second video track, 256 VCA tracks.
- Near sample-accurate volume automation.
- Native Apple silicon support.
- WinRT and Bluetooth MIDI.
- Support for up to 128 logical cores.
- Dolby Atmos for music arrived later, in 12.0.10.

**Cubase 16 prices (secondary)**
- Pro 16 is €599 / $599.99 and Artist 16 is €299 / $299.99, per SonicState as summarised by search. Elements 16 is €99.99 / $99.99 according to search-summarised reviews. — [SonicState](https://sonicstate.com/news/2026/11/05/steinberg-releases-cubase-16/); [i4studio](https://i4studio.eu/whats-new-in-steinberg-cubase-16-features-versions-and-prices/)
- For comparison, Cubase 15 was €579 (Pro), €329 (Artist) and €99.99 (Elements). — [MusicRadar/search summary](https://www.musicradar.com/music-tech/daws/steinberg-cubase-15-review)
- These prices are not confirmed from Steinberg's shop data, which shows "{{price}}" placeholders in the static page.

**Editions (Cubase 16 comparison page; columns are Pro / Artist / Elements / AI / LE)** — [Compare Cubase editions](https://www.steinberg.net/cubase/compare-editions/)
- Positioning:
  - Pro: "for creators and studios working at the highest level…"
  - Artist: "the complete creative environment for musicians and producers…"
  - Elements: "Everything you need to make music… Simple, focused…"
  - AI: "A compact version exclusive to customers of selected Yamaha hardware products."
  - LE: "The perfect entry… bundled with partner products."
- Limits:
  - Audio tracks: unlimited / unlimited / 48 / 32 / 16.
  - MIDI tracks: unlimited / unlimited / 64 / 48 / 24.
  - Instrument tracks: unlimited / unlimited / 24 / 16 / 8.
  - VCA tracks: 256 in Pro, 0 in all others.
  - Physical I/O: 256 / 32 / 24 / 16 / 8.
  - Insert slots per channel: 16 / 16 / 8 / 4 / 4.
  - Group channels: 256 / 32 / 16 / 8 / 8.
  - FX sends and returns: S16·R64 / S8·R64 / S8·R8 / S4·R4 / S4·R4.
  - Rack instruments: 64 / 32 / 16 / 8 / none.
  - MIDI plug-in slots and sends: 8 / 8 / 0 / 0 / 0.
  - Marker tracks: 10 / 1 / 1 / 1 / 1.
  - Simultaneous MixConsoles: 4 / 1 / 1 / 1 / 1.
  - Audio resolution: 192 kHz in all editions except LE (96 kHz).
- Content counts:
  - VST instruments and libraries: 12 / 12 / 7 / 3 / 3.
  - Instrument sounds: more than 3000 / 2600 / 1500 / 1500 / 1500.
  - VST audio effects: 92 / 66 / 46 / 28 / 23 in the "General" table, but 98 / 75 / 45 / 31 / 29 in the "Overview" table. The page is internally inconsistent.
  - VST MIDI effects: 17 / 17 / 0 / 0 / 0.
- **Pro only**:
  - Composing and editing: Expression Maps, Time Warp, Chord Assistant Proximity Mode, Tempo Detection Panel, Global Tracks (in editors), Audio Alignment, Direct Offline Processing, Group Editing.
  - Audio: Modulators, Stem Separation, Spectral AudioWarp.
  - Monitoring and routing: Control Room including cue sends, Direct Routing, Link Groups, VCA faders, Listen Mode.
  - Mixing: Spectral Comparison EQ, MixConsole Snapshots, Automation Virgin Territories, Stereo Combined Panner.
  - Metering: Loudness Meter, Wave Meters, multichannel true-peak master meter.
  - Immersive and video: ADM authoring and the Renderer for Dolby Atmos, VR production suite, Video Follows Edit Mode.
  - Collaboration: VST Connect SE 5.
  - Project handling: Import Tracks from Projects, Project Logical Editor, Project Browser, Track Archives, AAF and OMF, Profiles, Advanced Audio Export.
- **Pro + Artist**:
  - Global and composing tracks: Tempo Track, Signature Track, TrackVersions, Global Transpose Track, Note Expression.
  - Recording and editing: Comping, Instrument Stacks, Pattern Sequencer, Drum Track, List Editor, In-Place Editor, MPE, Logical Editor, Render in Place, AudioWarp Quantize, VariAudio 3, Combined Selection Tools.
  - ARA and extensions: SpectraLayers Go, WaveLab Go, ARA 2.
  - Mixing: MixConsole History, SuperVision, Track visibility management.
  - All 17 MIDI effects.
  - DAWproject, Workspaces.
  - Instruments: Retrologue 2, Padshop 2, Drum Machine, Module, Writing Room Synths, Verve.
- **Pro + Artist + Elements**: Scale Assistant, Arranger Track, Audio-to-MIDI chords, Hermode tuning, Chord Editing Section, Sampler Track 2, Iconica Sketch, Mastering Presets, Waves Illugen, Video export render, Softube Console 1 support, Disabling Tracks.
- Side-chaining is available in Pro, Artist and Elements but not in AI or LE.
- **All editions**:
  - Composing and recording: Chord Pads, Chord Track, Chord Assistant (Circle of 5ths), Score Editor, Dorico and MusicXML import/export, audio pre-record, MIDI retrospective record, punch in/out.
  - MIDI editing: Key, Drum and Chord Editors, drum maps, Track Quick Controls.
  - Audio editing: Sample Editor, hitpoints, time stretch.
  - MixConsole: full-screen MixConsole, A/B comparison.
  - Infrastructure: MIDI Remote, Performance and Latency monitors, MediaBay, Safe Start Mode, Ableton Link, VST System Link.
  - New-in-16 items for everyone: Strum, Stretch, the new Settings, new Tempo Detection, VocalTouch, Omnivocal Basic, new sounds and loops.
- Metronome is "Advanced" in Pro and Artist and "Basic" in the other editions. Channel Strip 2 is "Advanced" in Pro and Artist and "Basic" in the others.
- **Cubase 16 system requirements**:
  - OS: 64-bit Windows 11 25H2 or later, or Windows 10 22H2 or later; macOS 15, 26 or 27.
  - CPU: at least an Intel Core i5 (8th generation), AMD Ryzen 3000 series, or Windows on Arm processor; 4 or more cores.
  - At least 16 GB RAM; 89 GB disk (1.5 GB for the core installation); 1440×900 display minimum.
  - ASIO-compatible hardware is "recommended for low-latency performance".
  - Internet connection needed for account and registration, download and license activation.

— [Compare Cubase editions](https://www.steinberg.net/cubase/compare-editions/)

### Inferences
- An assistant should treat **16.0.5** as the current release build and **15.0.40** as the last Cubase 15 build. It should expect a 16.0.10-style maintenance update in Q1 2027, by analogy with the 15.0.10 timing in late January, but that is not announced.
- Edition gating must be part of the action catalog. Asking a Cubase Artist user to "open the Control Room", "add a VCA", "use the Modulators", "separate stems", "edit expression maps" or "take a MixConsole snapshot" will fail. The assistant should check the edition first and offer a workaround: for example, use group channels in place of VCAs, or tell the user that Stem Separation needs Pro.
- Menu paths from old tutorials have changed. In 16, Preferences, Key Commands, Studio Setup and Audio Connections have moved into the unified **Settings** dialog. In 15 they were under Studio > Audio Settings, Studio > Studio Setup, Studio > Audio Connections, and Edit > Preferences / Key Commands (on Windows, Key Commands sat at the bottom of the Edit menu). Help Center articles still describe "Studio > Studio Setup". The assistant needs version-aware navigation instructions.
- Terminology changes the assistant should map: "Musical Mode" became "Follow Tempo" in 16; "MixConsole Racks" were removed in 13; Folder Tracks with a group channel are sometimes called "Folder Group" or "Group-Folder" tracks (15.0.20).

### Gaps
- No Steinberg page listing 16.0.5 build notes was found. The release-notes page shows only the 16 launch content, so whether 16.0.5 is the launch build or a day-one patch is inferred from forum posts.
- A primary-source Cubase 13 feature list (the "What's New" product page) was not retrieved. The Cubase 13 items above come from review snippets.
- The exact Cubase 14 release date is inferred from the forum thread date (6 Nov 2024). The 14 release-notes page starts at 14.0.10.
- The compare page has data quirks: the "Pitch" row is empty; "MixConvert" is false for Pro even though MixConvert V6 is in the Pro Plug-in Reference; UV22HR is still listed although Lin One Dither replaced it in 12; "Tranceformer" appears under MIDI effects where Transformer is meant; Direct Offline Processing and Tempo/Signature Track are shown as limited to Pro or Pro+Artist. Verify against the per-edition manuals before hard-coding gates.
- Elements, AI and LE prices for 16 were not confirmed from primary sources.

---

## 2. Functional areas of Cubase Pro 16 (map for the assistant's knowledge and action catalog)

### Takeaway
The Cubase Pro 16 Operation Manual has 68 top-level chapters. They group into about 15 functional domains. In the list below, a "→" separates a domain from the manual chapters and objects it covers. The domains with the most parameters, and the heaviest manual coverage, are MixConsole (142 TOC nodes), MIDI Editors (178), Track Handling (86), the Project Window (83), MediaBay (79), Surround (70) and Settings (62).

### Cited Findings

The chapter list and sub-sections come from the Cubase Pro 16 Help table of contents. — [Cubase Pro 16 Help](https://www.steinberg.help/r/cubase-pro/16.0/en)

- **System setup** → "Setting up Your System": audio driver selection, audio hardware, external clock, several audio applications at once, input/output ports, bus setup, monitoring, MIDI ports, "All MIDI Inputs", plug-and-play, synchronizers. Also "Audio Connections": input and output busses, child busses, group and FX channels, Monitoring bus, external instruments and effects. — [Setting up Your System](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/setting_up/setting_up_system_c.html)
- **Settings (new in 16)** — [Settings Dialog](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/settings_dialog/cubase_nuendo_settings_dialog_c.html)
  - Project: Setup, Metadata, Startup & Save, Workspaces, Usage Logger.
  - Appearance: User Interface, Events, Chords & Pitches, Meters, Cursors.
  - Interaction: Mouse & Zoom, Warnings.
  - Audio: Connections (Inputs, Outputs, Group/FX, External Instruments, External FX, Control Room), Ports, Advanced.
  - MIDI: Setup, Ports, Filter, Import & Export.
  - External Devices: Devices, MIDI Remote Scripts.
  - Editing: General, Tracks & Channels, Events & Parts, Scores, Auto Fades, Modifiers.
  - Mixing.
  - Transport: General, Recording, Metronome, External Sync (Sources, Destinations, Machine Control, VST System Link, Ableton Link).
  - Video.
  - Plug-ins: Effects, Instruments, Modulators, Blocklist, Components, Advanced.
  - Key Commands.
- **Project and file management** → Project Handling: new projects, **Cubase Hub**, templates, project folders, self-contained projects, revert, Auto Save. Also the **Pool** (redesigned in 16), **MediaBay and Media Rack** (Right Zone; volume databases), and Exchanging Files: **AAF, ADM, DAWproject, OMF**. — [Cubase Pro 16 Help](https://www.steinberg.help/r/cubase-pro/16.0/en)
- **Project Window UI**:
  - Zones: Project Zone, Left Zone (Inspector, Track Visibility, Quick Help), Lower Zone, Right Zone.
  - Lower Zone tabs: MixConsole, Editor, Sampler Control, Chord Pads, MIDI Remote, Modulators, Pattern Editor, Drum Machine.
  - Right Zone tabs: VSTi Rack, Media Rack, Control Room, Meter. Tonalic and Waves Illugen tabs appear when installed.
  - Also: the Channel tab, toolbar, info line, status line, transport bar, zoom presets, Snap and Grid types, the cross-hair cursor, the Edit History dialog, and color handling.
  — [Cubase Pro 16 Help](https://www.steinberg.help/r/cubase-pro/16.0/en); [Cubase 15 release notes (Tonalic tab)](https://www.steinberg.net/cubase/release-notes/15/)
- **Track types** → "Tracks and Channels": Audio, Instrument, **Sampler**, **Drum** (14+), MIDI, Group Channel, Effect (FX) Channel, **VCA Fader**, Marker, Ruler, **Folder** (optional group channel since 15.0.20), Tempo, Signature, Arranger, Transpose, Chord and Video tracks. Instrument Stacks (16) appear as a folder-group type in the Track List and MixConsole. "Track Handling" covers:
  - adding tracks (by double-click, the Add Track dialog, track presets or MediaBay drag)
  - importing from projects or track archives, and exporting tracks or MIDI files
  - channel configurations, and split or merge of multichannel tracks
  - removing empty tracks, reordering, renaming and color assignment
  - track height, selecting and duplicating tracks
  - **disabling tracks** and **freezing multiple tracks**
  - folders and TrackVersions
  — [Tracks and Channels](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/tracks_about/tracks_about_about_tracks_c.html); [Cubase 16 release notes](https://www.steinberg.net/cubase/release-notes/16/)
- **Editing in the arrangement**:
  - Parts and Events.
  - Range Editing (greatly expanded in 14).
  - Fades, crossfades and **Event Volume** curves.
  - Quantize (MIDI starts, lengths and ends; audio starts; **AudioWarp quantize**; multi-track quantize).
  - Arranger Track (chains, Jump Mode, arranging to video).
  - Transpose functions (Project Root Key, Transpose Track).
  - Markers (position and cycle markers, Markers window, import from WAV).
  — [Cubase Pro 16 Help](https://www.steinberg.help/r/cubase-pro/16.0/en)
- **Transport and recording**:
  - Transport: transport panel, menu and bar; locators; pre-roll and post-roll; punch in/out; **metronome click**; chase; On-Screen Keyboard.
  - Recording methods: record enable, cycle recording, Common Record Modes.
  - Monitoring through Cubase, external monitoring or **Direct Monitoring**.
  - Audio and MIDI recording specifics, including recovery of recordings, Lock Record and Remaining Record Time.
  - Retrospective MIDI record and audio pre-record (in every edition).
  - Comping (Pro and Artist).
  — [Recording](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/recording/recording_c.html); [Compare editions](https://www.steinberg.net/cubase/compare-editions/)
- **Mixing** — [MixConsole](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/mixconsole/mixconsole_c.html); [Control Room](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/control_room/control_room_c.html); [Compare editions](https://www.steinberg.net/cubase/compare-editions/)
  - MixConsole, either in the Lower Zone or its own window (up to 4 in Pro): fader section, channel sections (inserts, sends, Channel Strip, EQ, routing), channel reorder, pictures, notes, color, channel latency overview, channel settings.
  - VCA Faders (nested, with automation).
  - Control Room: monitor channels, cue mixes, talkback, Inserts tab.
  - Metering and Loudness.
  - Audio Effects: inserts and sends, the VST Effect Selector, side-chaining, dither, external effects, effect presets.
  - Pro-only extras: MixConsole Snapshots, History, Direct Routing, Link Groups, Spectral Comparison EQ.
- **Audio processing and editing**:
  - **Direct Offline Processing**.
  - Time-stretch and pitch-shift algorithms: élastique, MPEX, **Spectral** (16), Standard.
  - Audio Functions: Detect Silence, Spectrum Analyzer, Statistics, **Stem Separation**.
  - **Sample Editor**, **Hitpoints** (slices, groove quantize, warp markers, MIDI from hits).
  - Tempo Matching (Follow Tempo, Auto Adjust, Free Warp).
  - **VariAudio**: segments, scale, chord-track scale, formant, harmony voices.
  - Audio Part Editor.
  - **Extensions** (ARA): Melodyne, SpectraLayers Go, WaveLab Go, Tonalic.
  — [VariAudio](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/sample_editor_variaudio/sample_editor_variaudio_c.html); [Stem Separation](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/audio_functions/audio_functions_stem_separation_r.html)
- **Instruments and beat-making**:
  - **Sampler Tracks**: Sampler Control, transfer to VSTi.
  - **Pattern Editor**: Drum and Melodic modes; Draw and Step Selection tools; pattern presets; Pattern Events.
  - **Drum Machine**: pads, edit pages, automation, samples kept in the Pool.
  - **VST Instruments**: selector, rack, **Instrument Stacks**, presets, track presets, latency, MIDI loops, side-chain, external instruments.
  - Installing and managing VST plug-ins: collections, hiding, blocklist.
  — [Pattern Editor](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/pattern_editor/pattern_editor_r.html); [Instrument Stacks](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/vst_instruments/vst_instruments_instrument_stacks_c.html); [Sampler Tracks](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/sampler_track/sampler_track_sample_editing_with_the_c.html)
- **Modulation and automation**:
  - **Modulators**, 12 types in total: LFO, Envelope Follower, Step Modulator, Random, Shaper, Attack Decay, Morph LFO, Wavefold LFO, Macro Knob, Crossfader, Sample & Hold, ModScripter. They have a Lower Zone tab and a window, presets, side-chain routing, MIDI-note triggering, and drag-and-drop copying (16).
  - **Automation**: read/write; modes such as Touch, Auto-Latch and Cross-Over; automation tracks; virgin territory versus initial value; the Automation Panel; copying automation to other tracks.
  — [Modulators](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/modulators/modulators_c.html); [Cubase Pro 16 Help](https://www.steinberg.help/r/cubase-pro/16.0/en)
- **MIDI**:
  - Track parameters, MIDI Modifiers, MIDI inserts and sends.
  - MIDI devices: program change and bank select, patch banks, Device Manager, device panels.
  - MIDI Functions: transpose setup, merge, dissolve, bounce, fixed lengths and velocities, sustain to note length, delete overlaps or doubles, thin out controller data, reverse and invert, tempo from MIDI.
  - **MIDI Editors**:
    - **Key Editor**: chord editing section, strum, stretch, lyrics, scale matching.
    - **Drum Editor** with drum maps.
    - **List Editor**, including SysEx.
    - **In-Place Editor**.
    - Controller lanes, including velocity variance and play probability.
    - Global Tracks inside editors (Pro).
  - **Expression Maps** (redesigned in 15) and **Note Expression**, including MIDI 2.0 per-note controllers in 16.
  - The Score Editor has its own manual.
  — [Expression Maps](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/expression_maps/expression_maps_c.html); [Cubase Pro Score Editor Help 16 listing](https://www.steinberg.help/api/khub/maps)
- **Harmony tools**:
  - **Chord Track**: chord events, scale events, voicings, chords to MIDI, chords from MIDI or audio, chords recorded from a keyboard.
  - **Chord Pads**: Chord Assistant, Players and Voicings, remote settings, presets including the 7 scale presets from 15.0.20.
  - **Scale Assistant**.
  — [Chord Functions](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/chord_functions/chord_functions_c.html); [Chord Pads](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/chord_pads/chord_pads_c.html)
- **Batch and logic tools** (high value for an AI assistant): **Logical Editor**, **Project Input Transformer**, **Project Logical Editor** (Pro; with pre- and post-process commands), **Key Commands and Macros**, Workspaces, **Profiles**, Setup Panes and the Safe-Start Mode dialog. — [Logical Editor](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/logical_editor_transformer_and_input_transformer/logical_editor_transformer_and_input_transformer_c.html); [Cubase Pro 16 Help](https://www.steinberg.help/r/cubase-pro/16.0/en)
- **Tempo and time**: project tempo modes, track time base, Tempo Track Editor, tap tempo, Process Tempo and Process Bars dialogs, Time Warp, time signature events, and **Tempo Detection**, which was redesigned in 16. — [Cubase Pro 16 Help](https://www.steinberg.help/r/cubase-pro/16.0/en)
- **Rendering and export**:
  - Render Tracks / Render Selection (Render in Place).
  - **Export Audio Mixdown**: Quick Audio Export, naming schemes, **job queues** for batch export, "Available Channels for Export" for stems, and file formats WAV, AIFF, MP3, FLAC and Ogg Vorbis.
  - Surround export.
  - Export Video dialog.
  — [Export Audio Mixdown](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/export_audio_mixdown/export_audio_mixdown_r.html)
- **Immersive**: surround configurations, VST MultiPanner, MixConvert V6, object audio and **Dolby Atmos** (ADM authoring and Renderer), Ambisonics. — [Cubase Pro 16 Help](https://www.steinberg.help/r/cubase-pro/16.0/en)
- **Sync, collaboration and video**:
  - Synchronization: timecode formats, clock sources, MMC, external sync, **Ableton Link**.
  - **VST System Link**.
  - Video: frame rates, output devices, extracting audio, export.
  - VST Connect SE (Pro).
  — [Cubase Pro 16 Help](https://www.steinberg.help/r/cubase-pro/16.0/en)
- **Remote control**: Track Quick Controls; **MIDI Remote** (Lower Zone tab, supported controllers, Mapping Assistant, script console, API); Remote Devices, VST Quick Controls and the legacy Generic Remote. In 15.0.30 the MIDI Remote API reached version 1.3. — [MIDI Remote](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/midi_remote/midi_remote_c.html); [Cubase 15 release notes](https://www.steinberg.net/cubase/release-notes/15/)
- **Performance**: Audio Buffer Settings, **Audio Performance Monitor** panel (14+), **ASIO-Guard** (with higher levels in 16). — [Optimizing Audio Performance](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/optimizing/optimizing_c.html)

### Inferences
- The task's "Sound Browser" maps to Cubase's **MediaBay and Media Rack** (plus the Instrument Presets browser). "Spectral comparison" means the **Spectral Comparison EQ** (Pro). "Mixer snapshots" means **MixConsole Snapshots** (Pro). "Hub" means the **Cubase Hub**. Use Steinberg's own terms in the catalog so that the assistant's answers match the manual.
- For an action catalog, the most tractable objects are: tracks (create, rename, color, route, freeze, disable), inserts and sends, Channel Strip and EQ parameters, automation, markers and cycle ranges, tempo and signature, export jobs, key commands and macros, and Logical Editor or PLE presets. Large interactive editors such as VariAudio, the Score Editor and the Pattern Editor are harder to drive and lean more on explanation.

### Gaps
- Steinberg Library Manager and Steinberg Download Assistant workflows are documented only in Help Center articles, such as "Installation package for Steinberg Library Manager cannot be found". They were not read in depth.
- Comping (lanes) was not located as a separate chapter in the 16 TOC; it is probably under Recording or Track Handling. Its sub-features were not catalogued.

---

## 3. Stock plug-ins, instruments, Modulators and bundled extensions (Cubase Pro 16)

### Takeaway
The Cubase Pro 16 Plug-in Reference lists **93 audio-effect entries** in 15 categories, with GEQ-10 and GEQ-30 documented together, plus **17 MIDI effects**. Steinberg's compare page gives 92 audio effects for Pro, which roughly matches. The per-edition references list 68 audio effects plus 17 MIDI effects for Artist, 49 for Elements, 29 for AI and 24 for LE. Pro bundles **12 instruments and libraries** plus Omnivocal Basic, **12 Modulator types**, and the ARA extensions SpectraLayers Go and WaveLab Go. Tonalic essential and Waves Illugen arrive as vouchers or integrations.

### Cited Findings

**Instruments and libraries (Pro: 12; Artist: 12; Elements: 7; AI and LE: 3)** — [Compare editions](https://www.steinberg.net/cubase/compare-editions/)
- HALion Sonic, the sample-based workstation, is in all editions. The compare page lists "HALion Sonic 7" as a separate row with no values, and the 15.0.10 notes refer to HALion Sonic 7.1.50. — [Cubase 15 release notes](https://www.steinberg.net/cubase/release-notes/15/)
- HALion Sonic libraries:
  - Flux (wavetable) and Trip: all editions.
  - Iconica Sketch (orchestral): Pro, Artist and Elements.
  - Verve (piano), **Module** (FM Lab, new in 16, more than 200 presets) and **Writing Room Synths** (vintage-synth collection, new in 15): Pro and Artist.
  — [Compare editions](https://www.steinberg.net/cubase/compare-editions/); [Cubase 16 release notes](https://www.steinberg.net/cubase/release-notes/16/)
- Groove Agent SE: all editions. Version 6 came with Cubase 15 (scalable UI, new mixer, improved effects, per search summary). — [Compare editions](https://www.steinberg.net/cubase/compare-editions/); [MusicRadar (snippet)](https://www.musicradar.com/music-tech/daws/steinberg-cubase-15-review)
- Retrologue 2 (virtual-analog synth) and Padshop 2 (granular and spectral synth): Pro and Artist. Both became resizable in 15.0.20. — [Compare editions](https://www.steinberg.net/cubase/compare-editions/); [Cubase 15 release notes](https://www.steinberg.net/cubase/release-notes/15/)
- **Drum Machine** (drum sampler and percussion synth, the core of the Drum Track): Pro and Artist. Cubase 15 added 40 kits, per search summary. In 16 it gained pad copy/paste, pitch detection and phase invert. — [Cubase Pro 16 New Features](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/new_features/new_features.html)
- **Sampler Track 2**: Pro, Artist and Elements. — [Compare editions](https://www.steinberg.net/cubase/compare-editions/)
- **Omnivocal Basic** (Yamaha Omnivocal NX vocal synthesis, 2 voicebanks): all editions in 16. It was a beta in 15. **Omnivocal Pro** (10 voicebanks) is sold separately. — [Cubase 16 release notes](https://www.steinberg.net/cubase/release-notes/16/)
- Content: more than 20 GB of samples and loops in every edition. In 16, new Wavetick packs: Afro House, Beats & Breaks, K-Pop, Latin Vibes, Organic Sessions. — [Compare editions](https://www.steinberg.net/cubase/compare-editions/); [Cubase 16 release notes](https://www.steinberg.net/cubase/release-notes/16/)

**Bundled extensions and partner tools**
- SpectraLayers Go (version 11 since Cubase 14) and **WaveLab Go** (ARA extension since 15.0.20): Pro and Artist. — [Compare editions](https://www.steinberg.net/cubase/compare-editions/); [Cubase Pro 14 New Features](https://www.steinberg.help/r/cubase-pro/14.0/en/cubase_nuendo/topics/new_features/new_features.html)
- Celemony **Tonalic essential**: a free license for Pro and Artist 15 customers from 15.0.30. — [Cubase 15 release notes](https://www.steinberg.net/cubase/release-notes/15/)
- **Waves Illugen** (Right Zone sample generation, two-month voucher): Pro, Artist and Elements. VST Connect SE 5: Pro. — [Cubase 16 release notes](https://www.steinberg.net/cubase/release-notes/16/); [Compare editions](https://www.steinberg.net/cubase/compare-editions/)

**Modulators (Pro only)**
- Cubase 14 introduced six types. Cubase 15 added Random, Attack Decay, Morph LFO, Wavefold LFO, Crossfader and Sample & Hold.
- The Cubase 16 manual lists 12: LFO, Envelope Follower, Step Modulator, Random, Shaper, Attack Decay, Morph LFO, Wavefold LFO, Macro Knob, Crossfader, Sample & Hold and ModScripter. They can modulate plug-in, VST3-instrument and MixConsole parameters, and other modulators.

— [Cubase Pro 14 New Features](https://www.steinberg.help/r/cubase-pro/14.0/en/cubase_nuendo/topics/new_features/new_features.html); [Cubase Pro 15 New Features](https://www.steinberg.help/r/cubase-pro/15.0/en/cubase_nuendo/topics/new_features/new_features.html); [Modulators (16)](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/modulators/modulators_c.html)

**Plug-in additions by version (for "what's new" answers)**
- 12: FX Modulator, Raiser, and Lin One Dither replacing UV22HR. — [Cubase 12 release notes](https://www.steinberg.net/cubase/release-notes/12/)
- 13: VocalChain, VoxComp, Black Valve, EQ-P1A, EQ-M5, and the return of the Vocoder. VocalChain and the Vocoder are confirmed by search snippets. VoxComp, Black Valve and the EQs are attributed to 13 from memory and are unverified. — [MusicRadar news (snippet)](https://musicradar.com/news/steinberg-cubase-13)
- 14: Shimmer, StudioDelay, AutoFilter, Underwater, Volume. — [Cubase Pro 14 New Features](https://www.steinberg.help/r/cubase-pro/14.0/en/cubase_nuendo/topics/new_features/new_features.html)
- 15: UltraShaper, PitchShifter. — [Cubase Pro 15 New Features](https://www.steinberg.help/r/cubase-pro/15.0/en/cubase_nuendo/topics/new_features/new_features.html)
- 16: DrumChain, VocalTouch, Omnivocal Basic; visual and usability refresh of Frequency, Squasher, Imager and Tuner; Frequency gained L/R and M/S copy. — [Cubase 16 release notes](https://www.steinberg.net/cubase/release-notes/16/)

**Complete audio and MIDI effect catalog (Cubase Pro 16)**
- Descriptions are the opening sentence or two of each plug-in's page in the Cubase Pro 16 Plug-in Reference. — [Plug-in Reference index](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/plug_ref/topics/effect_plugins_included_r.html)
- The editions column shows which editions' 16.0 Plug-in References contain the plug-in: [Artist](https://www.steinberg.help/api/khub/maps/4ndLNtXwbUAyYY1OHON8Rw/toc), [Elements](https://www.steinberg.help/api/khub/maps/Ns3WkD2kuYY9bgUonIlWTw/toc), [AI](https://www.steinberg.help/api/khub/maps/krDqRv9~Lc02jisgjLlNEw/toc), [LE](https://www.steinberg.help/api/khub/maps/c0XaCuLgqwkOCJ4oiXAl8Q/toc). Every plug-in listed is in Pro.

| Category | Plug-in | What it does (Plug-in Reference, Cubase Pro 16) | Editions with it in their 16.0 Plug-in Reference | Ref |
|---|---|---|---|---|
| Analyzer | SuperVision | SuperVision is a professional tool suite for monitoring and analyzing your audio. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/supervision/supervision_r.html) |
| Delay | ModMachine | ModMachine combines delay modulation and filter modulation. Frequency and resonance of the filter are modulated by an LFO or can be set manually. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/modmachine_r.html) |
| Delay | MonoDelay | This is a mono delay effect. The delay line uses tempo-based or freely specified delay time settings. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/monodelay_r.html) |
| Delay | MultiTap Delay | MultiTap Delay is a versatile tap effect delay with up to 8 tap repeats that allows you to create and edit taps manually, to create taps by clicking a rhythm, or to create random taps. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/multitap_delay/multitapdelay_r.html) |
| Delay | PingPongDelay | This is a stereo delay effect that alternates each delay repeat between the left and right channels. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/pingpongdelay_r.html) |
| Delay | StereoDelay | StereoDelay has two independent delay lines which either use tempo-based or freely specified delay time settings. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/stereodelay_r.html) |
| Delay | StudioDelay | StudioDelay is a characterful, easy-to-use delay plug-in with quick access to integrated effects, such as modulation, distortion, reverb, and pitch. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/studiodelay_r.html) |
| Distortion | AmpSimulator | AmpSimulator is a distortion effect that emulates the sound of various types of guitar amp and speaker cabinet combinations. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/ampsimulator_r.html) |
| Distortion | BitCrusher | If you are into lo-fi sound, BitCrusher is the effect for you. It offers the possibility of decimating and truncating the input audio signal by bit reduction, to get a noisy, distorted sound. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/bitcrusher_r.html) |
| Distortion | DaTube | DaTube emulates the characteristic warm, lush sound of a tube amplifier. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/datube_r.html) |
| Distortion | Distortion | Distortion adds crunch to your tracks. Boost Increases the distortion amount. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/distortion_r.html) |
| Distortion | Distroyer | Distroyer adds harmonics to the spectrum and allows for distortion effects from smooth overdrive to extreme clipping. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/distroyer_r.html) |
| Distortion | Grungelizer | Grungelizer adds noise and static to your recordings – like listening to a radio with bad reception, or a worn and scratched vinyl record. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/grungelizer_r.html) |
| Distortion | Magneto II | Magneto II simulates the saturation and compression of recording on analog tape machines. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/magneto2_r.html) |
| Distortion | Quadrafuzz v2 | Quadrafuzz v2 is a multi-band distortion and multi-effect plug-in for processing drums and loops but also for treatment of vocals, for example. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/quadrafuzz_v2.html) |
| Distortion | SoftClipper | SoftClipper adds soft overdrive, with independent control over the second and third harmonic. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/softclipper_r.html) |
| Distortion | VST Amp Rack | VST Amp Rack is a powerful guitar amp simulator. It offers a choice of amplifiers and speaker cabinets that can be combined with stomp box effects. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/vstamprack_r.html) |
| Distortion | VST Bass Amp | VST Bass Amp is a bass amp simulator. It offers a choice of amplifiers and speaker cabinets that can be combined with stomp box effects. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/vstbassamp_r.html) |
| Drums | DrumChain | DrumChain is a plug-in dedicated to modern drum processing. It provides several functions that allow you to shape the sound of your drums, including an effect chain with up to 6 effect modules that can be re-arranged. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/drum_chain/drum_chain_r.html) |
| Dynamics | Black Valve | Black Valve is a highly adaptive compressor with a vintage tube sound. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/black_valve_r.html) |
| Dynamics | Brickwall Limiter | Brickwall Limiter ensures that the output level never exceeds a set limit. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/brickwalllimiter_r.html) |
| Dynamics | Compressor | Compressor reduces the dynamic range of the audio, making softer sounds louder or louder sounds softer, or both. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/compressor_r.html) |
| Dynamics | DeEsser | DeEsser is a special type of compressor that reduces excessive sibilance, primarily for vocal recordings. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/deesser_r.html) |
| Dynamics | EnvelopeShaper | EnvelopeShaper can be used to attenuate or boost the gain of the attack and release phase of audio material. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/envelope_shaper_r.html) |
| Dynamics | Expander | Expander reduces the output level in relation to the input level for signals below the set threshold. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/expander_r.html) |
| Dynamics | Gate | Gating, or noise gating, silences audio signals below a set threshold. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/gate_r.html) |
| Dynamics | Limiter | Limiter is designed to ensure that the output level never exceeds a set output level, to avoid clipping in following devices. | Pro, Artist, Elements, AI | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/limiter_r.html) |
| Dynamics | Maximizer | Maximizer raises the loudness of audio material without the risk of clipping. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/maximizer_r.html) |
| Dynamics | MidiGate | This plug-in gates audio signals. The gate is triggered by MIDI notes. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/midi_gate/midigate_r.html) |
| Dynamics | MultibandCompressor | MultibandCompressor allows a signal to be split into four frequency bands. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/multiband_compressor_r.html) |
| Dynamics | MultibandEnvelopeShaper | MultibandEnvelopeShaper allows a signal to be split into four frequency bands. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/multiband_envelope_shaper_r.html) |
| Dynamics | MultibandExpander | MultibandExpander allows a signal to be split into four frequency bands. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/multiband_expander_r.html) |
| Dynamics | Raiser | Raiser is a versatile limiter plug-in that can increase the loudness of the audio material to a high extent. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/raiser_r.html) |
| Dynamics | Squasher | Squasher is a multi-band compressor that combines upward and downward compression, allowing you to squash the audio signal. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/squasher_r.html) |
| Dynamics | Tube Compressor | This versatile compressor with integrated tube-simulation allows you to achieve smooth and warm compression effects. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/tube_compressor_r.html) |
| Dynamics | UltraShaper | UltraShaper is a dynamic range compressor that automatically adjusts the make-up gain to maintain a consistent output level. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/ultra_shaper_r.html) |
| Dynamics | VintageCompressor | VintageCompressor is modeled after vintage compressors. This compressor features separate controls for Input and Output gain, Attack , and Release . | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/vintage_compressor_r.html) |
| Dynamics | VoxComp | VoxComp is a compressor designed for processing vocals. It uses a highly adaptive algorithm, which makes it easy to achieve the desired results. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/vox_comp_r.html) |
| Dynamics | VSTDynamics | VSTDynamics is an advanced dynamics processor. It combines three separate effects: Gate , Compressor , and Limiter , covering a variety of dynamic processing functions. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/vst_dynamics_r.html) |
| EQ | CurveEQ | Voxengo CurveEQ is a spline equalizer for professional music and audio production applications. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/curve_eq_c.html) |
| EQ | DJ-EQ | DJ-EQ is an easy-to-use 3-band parametric equalizer that resembles the EQs found on typical DJ mixers. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/dj-eq_r.html) |
| EQ | EQ-P1A | EQ-P1A is unique sounding vintage tube EQ with a famous low frequency boost and attenuation, based on a classic analog equalizer. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/eq-p1a_r.html) |
| EQ | EQ-M5 | EQ-M5 is a characterful vintage tube EQ, especially suited for mid processing. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/eq-m5_r.html) |
| EQ | Frequency 2 | Frequency 2 is a high-quality equalizer with 8 fully parametric bands. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/frequency/frequency_r.html) |
| EQ | GEQ-10/GEQ-30 | These are graphic equalizers. GEQ-10 and GEQ-30 are identical, except for the number of available frequency bands (10 and 30). | Pro (both); Artist (GEQ-10 only) | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/geq_10_geq_30_r.html) |
| EQ | StudioEQ | Studio EQ is a high-quality 4-band parametric stereo equalizer. All four bands can act as fully parametric peak filters. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/studio_eq/studio_eq_r.html) |
| Filter | AutoFilter | AutoFilter is a characterful filter plug-in, especially designed for modulating its cutoff frequency via the input audio signal or side-chain signal. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/autofilter_r.html) |
| Filter | DualFilter | DualFilter filters out specific frequencies while allowing others to pass through. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/dual_filter_r.html) |
| Filter | MorphFilter | MorphFilter lets you mix low-pass, high-pass, band-pass, and band-reduction filter effects, allowing for creative morphings or mixtures between two filters. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/morphfilter_r.html) |
| Filter | StepFilter | StepFilter is a pattern-controlled multimode filter that can create rhythmic, pulsating filter effects. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/step_filter/stepfilter_r.html) |
| Filter | ToneBooster | ToneBooster is a filter that allows you to raise the gain in a selected frequency range. | Pro, Artist, Elements, AI | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/tonebooster_r.html) |
| Filter | Underwater | Underwater is a low-pass filter plug-in that allows you to create a typical underwater or party next door effect. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/underwater_r.html) |
| Filter | WahWah | WahWah is a variable slope band-pass filter that can be auto-controlled by a side-chain signal or via MIDI modeling the well-known analog pedal effect. | Pro, Artist, Elements, AI | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/wahwah_r.html) |
| Mastering | Lin One Dither | Lin One Dither is a dithering plug-in that uses advanced algorithms and offers additional noise shaping to increase the apparent signal-to-noise ratio by altering the spectrum of the low-level audio signal. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/lin_dither_r.html) |
| Modulation | AutoPan | This auto-pan effect provides several parameters to modulate the left/right stereo position. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/autopan_r.html) |
| Modulation | Chopper | Chopper allows you to create a tremolo with or without an additional panning effect. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/chopper_r.html) |
| Modulation | Chorus | Chorus is a single-stage chorus effect that duplicates the audio processed by the plug-in, resulting in a slightly detuned version of it. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/chorus_r.html) |
| Modulation | Cloner | Cloner adds up to 4 detuned and delayed voices to the signal for rich modulation and chorus effects. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/cloner_r.html) |
| Modulation | Flanger | This is a classic flanger effect with added stereo enhancement. Delay Affects the frequency range of the modulation sweep by adjusting the initial delay time. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/flanger_r.html) |
| Modulation | FX Modulator | This multi-effect modulation plug-in combines several modulation effects that allow for extensive sound shaping, from classic ducking effects to exciting rhythmic patterns. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/fx_modulator/fx_modulator_r.html) |
| Modulation | Metalizer | Metalizer feeds the audio signal through a variable frequency filter, with tempo sync or time modulation and feedback control. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/metalizer_r.html) |
| Modulation | Phaser | Phaser produces the well-known swooshing phasing effect with additional stereo enhancement. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/phaser_r.html) |
| Modulation | RingModulator | RingModulator can produce complex, bell-like enharmonic sounds. Ring modulators work by multiplying two audio signals. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/ringmodulator_r.html) |
| Modulation | Rotary | This modulation effect simulates the classic effect of a rotating speaker. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/rotary_r.html) |
| Modulation | StudioChorus | StudioChorus is a two-stage chorus effect that adds short delays to the signal and modulates the pitch of the delayed signals to produce a doubling effect. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/studio_chorus_r.html) |
| Modulation | Tranceformer | Tranceformer is a ring modulator effect that modulates incoming audio by an internal, variable frequency oscillator, producing new harmonics. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/tranceformer_r.html) |
| Modulation | Tremolo | Tremolo produces amplitude modulation. Rate If Tempo Sync is activated, Rate allows you to specify the base note value for tempo-syncing the effect (1/1 to 1/32, straight, triplet, or dotted). | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/tremolo_r.html) |
| Modulation | Vibrato | Vibrato creates pitch modulation. Depth Sets the intensity of the pitch modulation. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/vibrato_r.html) |
| Other | LoopMash FX | LoopMash FX is a live performance effect offering DJ effects that can be controlled by a MIDI keyboard. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/loopmash_fx/loopmash_fx_r.html) |
| Pitch Shift | Octaver | This plug-in can generate two additional voices that track the pitch of the input signal one octave and two octaves below the original pitch. | Pro, Artist, Elements, AI | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/octaver_r.html) |
| Pitch Shift | Pitch Correct | Pitch Correct automatically detects, adjusts, and fixes slight pitch and intonation inconsistencies in monophonic vocal and instrumental performances in realtime. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/pitch_correct_r.html) |
| Pitch Shift | PitchShifter | PitchShifter is a pitch-shifting effect that allows you to adjust the settings for the left and right channels of a stereo signal separately. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/pitch_shifter_r.html) |
| Pitch Shift | Vocoder | Vocoder can apply sound characteristics taken from one signal to another. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/vocoder/vocoder_r.html) |
| Reverb | REVelation | REVelation produces a high-quality algorithmic reverb with early reflections and reverb tail. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/revelation_r.html) |
| Reverb | REVerence | REVerence is a convolution tool that allows you to apply room characteristics (reverb) to the audio. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/reverence/reverence_r.html) |
| Reverb | RoomWorks | RoomWorks is a highly adjustable reverb plug-in for creating realistic room ambience and reverb effects in stereo and surround formats. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/roomworks_r.html) |
| Reverb | RoomWorks SE | RoomWorks SE is a smaller version of the RoomWorks plug-in. RoomWorks SE delivers high quality reverberation, but has fewer parameters and is less CPU demanding than the full version. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/roomworks_se_r.html) |
| Reverb | Shimmer | This plug-in allows you to create a shimmer effect by using a reverb and pitch shifter in a delay loop. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/shimmer_reverb_r.html) |
| Spatial + Panner | AmbiDecoder | AmbiDecoder allows you to convert Ambisonics audio for playback on headphones or multi-channel speaker setups. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/vst_ambidecoder.html) |
| Spatial + Panner | Imager | Imager allows you to expand or reduce the stereo width of your audio in up to 4 bands. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/imager_r.html) |
| Spatial + Panner | MixConvert V6 | The MixConvert V6 plug-in can be used to quickly convert a multi-channel mix to a format with a different channel configuration, for example, to mix down a 7.1 cinema surround format into a 5.1 home theater format. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/mixconvert_v6_r.html) |
| Spatial + Panner | MonoToStereo | MonoToStereo turns a mono signal into a pseudo-stereo signal. The plug-in can be used on mono audio or on stereo audio with equal channels. | Pro, Artist, Elements, AI | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/mono_to_stereo_r.html) |
| Spatial + Panner | StereoEnhancer | StereoEnhancer expands the stereo width of stereo audio material. It cannot be used with mono audio. | Pro, Artist, Elements | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/stereo_enhancer_r.html) |
| Spatial + Panner | VST MultiPanner | VST MultiPanner is a surround panner that allows you to position a sound source in the surround field or to modify existing premixes. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/vst_multipanner_r.html) |
| Surround | Mix6to2 | Mix6to2 lets you quickly mix down your surround mix format to stereo. You can control the levels of up to six surround channels and decide for each channel up to which level it is included in the resulting mix. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/mix_6to2_r.html) |
| Surround | MixerDelay | MixerDelay allows you to adjust and manipulate each individual channel in a surround track, group, or bus. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/mixerdelay_r.html) |
| Tools | AmbiConverter | AmbiConverter allows you to convert Ambisonics audio between Furse-Malham (FuMa) and AmbiX format. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/vst_ambiconverter_r.html) |
| Tools | SMPTEGenerator | SMPTEGenerator is not a real audio effect. It sends out SMPTE timecode to an audio output, allowing you to synchronize other equipment to your host application (provided that the equipment can synchronize directly to SMPTE timecode). | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/smpte_generator/smptegenerator_r.html) |
| Tools | TestGenerator | TestGenerator is a utility plug-in allowing you to generate an audio signal that can be recorded as an audio file. | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/testgenerator_r.html) |
| Tools | Tuner | This is a guitar tuner. To tune your instrument, connect it to an audio input, select Tuner as an insert effect, and activate Monitor for the corresponding track. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/tuner_r.html) |
| Tools | Volume | This plug-in allows you to control the volume independently from the volume fader of the MixConsole . | Pro | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/volume_r.html) |
| Vocals | VocalTouch | VocalTouch is a plug-in designed for simple and effective vocal processing. | Pro, Artist, Elements, AI, LE | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/vocal_touch_r.html) |
| Vocals | VocalChain | VocalChain is a plug-in dedicated to modern vocal processing, containing various modules for different aspects, such as cleaning, adding more character, and typical vocal effects. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/vocal_chain/vocal_chain_r.html) |
| MIDI effect | Arpache 5 | A typical arpeggiator accepts a chord as input, and plays back each note in the chord separately, with the playback order and speed set by the user. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/arpache_5/arpache_5_overview_r.html) |
| MIDI effect | Arpache SX | This is a versatile and advanced arpeggiator, capable of creating anything from traditional arpeggios to complex, sequencer-like patterns. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/arpache_sx_r.html) |
| MIDI effect | Auto LFO | This effect works like an LFO in a synthesizer, allowing you to send out continuously changing MIDI controller messages. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/auto_lfo_r.html) |
| MIDI effect | Beat Designer | Beat Designer is a MIDI pattern sequencer that allows you to create your own drum parts or patterns for a project. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/beat_designer/beat_designer_overview_r.html) |
| MIDI effect | Chorder | Chorder is a MIDI chord processor, allowing you to assign complete chords to single keys in a multitude of variations. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/chorder/chorder_overview_r.html) |
| MIDI effect | Compressor | This MIDI compressor is used for evening out or expanding differences in velocity. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/midi_compressor_r.html) |
| MIDI effect | Context Gate | Context Gate allows for selective triggering/filtering of MIDI data. This effect features two modes: In Poly Mode , Context Gate recognizes specific chords that are played. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/context_gate/context_gate_r.html) |
| MIDI effect | Density | This generic control panel affects the density of the notes being played from or through the track. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/density_r.html) |
| MIDI effect | MIDI Control | This generic control panel allows you to select up to 8 different MIDI controller types and set values for them. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/midi_control_r.html) |
| MIDI effect | MIDI Echo | This is an advanced MIDI echo, which generates additional echoing notes, based on the MIDI notes it receives. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/midi_echo_r.html) |
| MIDI effect | MIDI Modifiers | This plug-in is essentially a duplicate of the MIDI Modifiers section in the Inspector . | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/midi_modifiers_r.html) |
| MIDI effect | MIDI Monitor | This plug-in allows you to monitor incoming MIDI events. You can choose whether to analyze live or playback events and which types of MIDI data to monitor. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/midi_monitor_r.html) |
| MIDI effect | Micro Tuner | Micro Tuner lets you set up a different microtuning scheme for the instrument, by detuning each key. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/micro_tuner_r.html) |
| MIDI effect | Note to CC | This effect generates a MIDI continuous controller event for each incoming MIDI note. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/note_to_cc_r.html) |
| MIDI effect | Quantizer | This effect allows you to apply quantizing in real time. This makes it easier to try out different settings when creating grooves and rhythms. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/quantizer_r.html) |
| MIDI effect | StepDesigner | StepDesigner is a MIDI pattern sequencer that sends out MIDI notes and additional controller data according to a defined pattern. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/step_designer/stepdesigner_overview_r.html) |
| MIDI effect | Transformer | Transformer is a real-time version of the Logical Editor . With this, you can perform very powerful MIDI processing on the fly, without affecting the actual MIDI events on the track. | Pro, Artist | [ref](https://www.steinberg.help/r/cubase-pro/cubaseplugref/16.0/en/_shared/topics/plug_ref/transformer_r.html) |

Built-in channel processing that is not a separate plug-in: the Channel Strip (Strip section with gate, compressor, EQ, saturation and limiter modules; "Advanced" in Pro and Artist), the Standard Channel EQ, and the VST MultiPanner and Stereo Combined Panner (Pro). The compare page lists "Channel Tape Saturation" and "Channel Tube Saturation" as Pro/Artist/Elements items; these are Channel Strip modules. — [Compare editions](https://www.steinberg.net/cubase/compare-editions/)

### Inferences
- For the assistant's plug-in catalog, categories should follow the Plug-in Reference taxonomy, which is also how the Cubase plug-in selector groups them: Analyzer, Delay, Distortion, Drums, Dynamics, EQ, Filter, Mastering, Modulation, Other, Pitch Shift, Reverb, Spatial + Panner, Surround, Tools, Vocals. MIDI effects are a separate list.
- "Quick-start chain" plug-ins are the most natural targets for natural-language requests: VocalTouch and VocalChain for "make my vocal sound polished"; DrumChain for "punchier drums"; the mastering FX-chain presets in 16 for "master this"; Frequency 2 for surgical EQ; Squasher and Maximizer for loudness. Note that VocalChain and DrumChain are not available in Elements, AI or LE. VocalTouch is the one vocal chain available in every edition.

### Gaps
- No primary source gave one-line descriptions of the instruments (Retrologue, Padshop, HALion Sonic, Groove Agent SE, Drum Machine) or their sound counts per library; the instrument manuals were not read.
- **Backbone**, named in the task, does not appear on the Cubase 16 compare page or in the Cubase manual TOC. It appears to be a separate Steinberg product, not bundled, but this was not confirmed.
- Whether HALion Sonic in 16 is formally "HALion Sonic 7" with the full or SE feature set: the compare page row is empty.

---

## 4. User intent taxonomy (what users ask for and struggle with)

### Takeaway
The highest-volume requests cluster into nine groups:
1. **Setup and "no sound"**: ASIO driver, buffer size and ASIO-Guard, Windows sound sharing.
2. **MIDI device problems**: the Windows MIDI Services start-up hang, ports, timing.
3. **Performance and dropouts**.
4. **Licensing, download and content**.
5. **Routing and mixing chores**: groups and sends, applying one setting to many tracks, inserting plug-ins fast.
6. **Beat and production workflows**: Drum Track, patterns, chords, sampler, stems, tempo detection, Link.
7. **Vocal editing**: VariAudio and pitch fixing.
8. **Export, stems and delivery**.
9. **Remote control and automation of Cubase itself**: MIDI Remote, macros, PLE, scripting.

The forum's yearly top threads are dominated by:
- update announcements and regressions
- Settings and UI complaints
- scripting and AI or automation requests ("Full Scripting API for Cubase" is the most-viewed non-announcement thread of the year)
- ASIO and MIDI start-up problems

### Cited Findings

**Common setup problems (Steinberg Help Center and forum)**
- Setting up an audio interface takes three steps:
  1. Select the ASIO driver in Studio > Studio Setup > Audio System.
  2. Configure the input and output busses.
  3. Choose the track input and output.
  The article still uses the pre-16 menu path. — [Help Center: "VST/Audio Connections: Setting up an audio interface"](https://www.steinberg.help/api/khub/maps/f8wYKwrBRIzeqRiMpBbLKw)
- Steinberg offers a "Steinberg built-in ASIO Driver" for interfaces without native ASIO, typically onboard sound chips, on Windows 10/11 and Windows 11 on Arm. — [Help Center: "Steinberg built-in ASIO Driver"](https://www.steinberg.help/api/khub/maps/uSTSO8uk7qfIl7BDVCbXjw)
- Latency comes mainly from the driver buffer: larger buffers mean more latency, too-small buffers cause crackles, and 20 ms or more is "clearly audible". — [Help Center: "Audio card latency"](https://www.steinberg.help/api/khub/maps/D~Facjk0Hy3JTv1HNA_SyA)
- To hear Windows and Cubase at the same time, Steinberg's guide gives four conditions:
  - the driver must be multi-client;
  - sample rates must match;
  - Windows Exclusive Mode must be disabled;
  - "Release Driver" must be disabled in Cubase.
  The bundled Generic Low Latency ASIO driver is not multi-client. — [Forum: "Audio Setup Guide – for Windows users"](https://forums.steinberg.net/t/audio-setup-guide-for-windows-users/797901)
- A typical 2026 support case: a new PC with Cubase 15 and an RME interface had intermittent silence at a 128-sample buffer that resolved at 512, and the user was confused about ASIO-Guard ("Asio Guard on/off? I never know!"). — [Forum thread 1021227](https://forums.steinberg.net/t/very-annoying-new-pc-cubase-15-asio-driver-cannot-hear-anything-in-project/1021227)
- Cubase could hang at start-up on "Initializing: All MIDI Inputs" because of the Windows MIDI Services (MIDI 2.0) rollout on Windows 11 24H2 and 25H2. A Microsoft fix began rolling out on 30 April 2026. — [Help Center: "Cubase/Nuendo stuck on 'Initializing: All MIDI Inputs'"](https://www.steinberg.help/api/khub/maps/O6bmR09YrRgPp0eWMDUatg)
- Related forum threads include "Loop Midi hidden in Windows 11 25H2 fix" (9.8k views), "Cubase start up freezes on 'Initializing Midi'" and "loopMIDI / loopBE virtual ports replacement". — [Forum top threads (yearly)](https://forums.steinberg.net/c/cubase/6/l/top?period=yearly)
- MIDI on Windows: mixed DirectMusic and emulated ports cause late or early notes, missing notes, stuck notes and doubled recordings. The fix is "Use System Timestamp" and hiding duplicate ports. — [Help Center: "MIDI issues on Windows"](https://www.steinberg.help/api/khub/maps/pXgvBcGpQVac06B6ZOWH7w)
- Steinberg also advises hiding the "Microsoft GS Wavetable Synth" port for stability. — [steinberg.help maps listing](https://www.steinberg.help/api/khub/maps)
- General Windows troubleshooting: initialize the preferences by renaming %appdata%/Steinberg/Cubase xx, update or reinstall, update drivers, check memory, fix plug-in problems and MIDI timing. — [Help Center: "Troubleshooting for Cubase and Nuendo on Windows"](https://www.steinberg.help/api/khub/maps/Oyzls6Mhjghe4yJCIyuKVA)
- Third-party plug-ins can cause ASIO overloads, freezes or crashes. Steinberg's workaround is to disable "Suspend VST3 plug-in processing when no audio signal is received". — [Help Center: "Plug-in related performance issues and crashes"](https://www.steinberg.help/api/khub/maps/pYw7hT2uKtq3mFTmbPMfCw)
- Other recurring Help Center topics reflect frequent support requests:
  - "Windows: Dropouts on Intel hybrid-architecture CPUs", "Hyperthreading/SMT and ASIO Guard"
  - "Why is there feedback when trying to record audio?", "No sound on the MediaBay Preview"
  - "Recording Error: Too many tracks recording"
  - "Slow VST plug-in scanning on Windows", "How to delete old ASIO device entries"
  - "Generic Low Latency ASIO Driver: audio output in mono or on the left only"
  - Steinberg Activation Manager "No license found", "Activation Limit Reached"
  - "Newly purchased content cannot be found in older Cubase/Nuendo versions", "Installing VST Sound and Loop Sets"
  - "Sending metronome click to multiple outputs"
  — [steinberg.help maps listing](https://www.steinberg.help/api/khub/maps)
- The USB-eLicenser service closed on 20 May 2025, which generated licensing questions. — [steinberg.help maps listing ("eLicenser service closed down on May 20, 2025")](https://www.steinberg.help/api/khub/maps)

**Top forum themes, Cubase category, past year** — [Forum top threads (yearly)](https://forums.steinberg.net/c/cubase/6/l/top?period=yearly)
- Updates and regressions:
  - "Cubase 16 out now!" (19.5k views, 890 posts), "Cubase Pro 16 Wishlist" (20.5k views).
  - 15.0.20 and 15.0.30 update threads (7–8k views).
  - "Cubase 15.0.20 Major Bug – Logical Editor Presets" (4.9k views), "Modulator assignments disappear from projects?!".
  - "Cubase 15 crashing again", "Unprecedented problems opening old projects in Cubase 15".
- Scripting and AI:
  - "Full Scripting API for Cubase" (9.2k views, 174 posts).
  - "Integrate AI into Cubase" (6.3k views).
  - "The Future of Automation, AI and Workflow in Cubase" (123 posts).
  - "Any plans for a Cubase MCP Server?" (1.8k views).
  - "Macros and key commands board panel UPDATE: insert plugins in track Inserts".
  - Stream Deck integration threads.
- UI and settings: "The new Settings is terrible for our studio" (152 posts), "Why does Cubase 15 pro look like an old video game", "Pan on Track Controls is Reversed".
- Audio engine: "ASIO meter question" (109 posts), "Utilize my CPU in full in newer version?", "Realtime Peaks and Crackles during Monitoring on modern Intel Systems".
- Workflow: "Can we have a SIMPLE Tempo Detection in Cubase?", "Tempo detection – no adjusting possible (panel gone!)", "Mixing Workflow in Cubase – Looking for a Structured Approach", "Can someone explain Control Room to me?", "How many stock VST Plugins do you actually use".
- Content and installation: "Install Missing VST Sounds in Download Assistant?".
- Partner integrations: "Tonalic ARA Cubase Issues" (65 posts).
- Controllers: FaderPort 8 and 16 MIDI Remote scripts.

**All-time top themes** — [Forum top threads (all time)](https://forums.steinberg.net/c/cubase/6/l/top?period=all)
- "Cubase for Linux" (182k views).
- Controller scripts: "PreSonus FaderPort 2 midi remote script" (69k), "Arturia Keylab MK2 Custom Midi Remote Script", "X-Touch MIDI Remote Script".
- Drum maps: "Get your EZdrummer and SD3 drum maps here!" (79k).
- Mixer handling: "Disable mouse fader movement in the mix console" (30k).
- Engine requests: "Proper audio engine: Gapless Audio!" (29k).
- Workflow requests: "Session View or Clip Launcher" (16k), "Add 'insert plugin' key command" (16.6k), "Freeze multiple tracks [Achieved]".
- Key commands: "List of All Key Commands in Cubase 12" (19.8k), "Key Commands Overview as HTML Page" (29k).
- Expression Maps threads (27k).
- Older-version issues: "Cubase 12 worse performance than C11", "Graphic Glitches in Cubase 13 on Windows".

**Segmented intent taxonomy (synthesised; each bucket is anchored to the sources above)**
- **(a) Electronic music producers**:
  - Build beats with the Drum Track, Drum Machine and Pattern Editor, including the Melodic Mode.
  - Write chords with Chord Pads, the Chord Assistant and the new scale presets.
  - Layer synths, now with Instrument Stacks.
  - Sample and chop with the Sampler Track and hitpoints.
  - Separate stems of a reference or sample (Pro).
  - Detect the tempo of imported audio and make it follow the project tempo ("Follow Tempo").
  - Sidechain or duck with FX Modulator and Modulators.
  - Render in Place or freeze.
  - Sync with other apps through Ableton Link (new in 16).
  - Requests that are not served: a clip launcher and Splice integration.
  — [Cubase 16 release notes](https://www.steinberg.net/cubase/release-notes/16/); [Forum "Cubase VS Other Daws, missing features"](https://forums.steinberg.net/t/cubase-vs-other-daws-missing-features/1019141); [Forum "Cubase 16 out now!" ("Still no clip launcher!")](https://forums.steinberg.net/t/cubase-16-out-now/1044958)
- **(b) Mix and mastering engineers**:
  - Routing: group and bus routing, now with Folder Group tracks; sends (16 per channel in Pro 16); auto-routing of new tracks.
  - Applying one setting across many tracks: Q-Link, copying EQ, copying automation (15.0.20).
  - Channel Strip; MixConsole history and undo, where users report lag.
  - Visibility and configuration of mixer views.
  - Loudness metering and mastering presets.
  - Stem or batch export with job queues and naming schemes.
  - Removing unused plug-ins; a fast insert key command (16).
  - Wishes for the Channel Strip 3.0 and third-party EQ curves in the MixConsole.
  — [Cubase 15 release notes](https://www.steinberg.net/cubase/release-notes/15/); [Cubase 16 release notes](https://www.steinberg.net/cubase/release-notes/16/); [Forum "Cubase 16 out now!"](https://forums.steinberg.net/t/cubase-16-out-now/1044958); [Forum "The Future of Automation, AI and Workflow"](https://forums.steinberg.net/t/the-future-of-automation-ai-and-workflow-in-cubase-where-are-we/1041717)
- **(c) Live sound and backline or playback techs** (Cubase is studio-first; Steinberg's live product is the separate VST Live, which has its own forum category):
  - Multitrack recording of shows with many inputs ("Too many tracks recording").
  - Click and backing tracks routed to in-ear cue mixes through Control Room cue sends (8 in 16, Pro only), or the metronome sent to several outputs.
  - Program changes and patch banks for hardware synths; the MIDI Device Manager.
  - External instruments and effects (redesigned in 16).
  - Synchronisation (MTC/MMC, VST System Link, Ableton Link).
  - Arranger Track Jump Mode for flexible song forms.
  - Lock Record; Safe Start Mode for a quick recovery.
  — [Cubase Pro 16 Help](https://www.steinberg.help/r/cubase-pro/16.0/en); [steinberg.help maps listing](https://www.steinberg.help/api/khub/maps); [Forum categories](https://forums.steinberg.net/categories.json)
- **(d) Hobby musicians and beginners**:
  - "No sound": wrong driver, outputs not connected, Release Driver, a sample-rate mismatch.
  - "MIDI keyboard not working": port, "All MIDI Inputs", track input, the instrument not armed or not monitored, the Windows MIDI Services hang.
  - Latency while playing.
  - Feedback when recording with a laptop mic.
  - Missing content after install (Download Assistant / Library Manager).
  - Activation errors (Steinberg Activation Manager).
  - Recovering a crashed project from the Auto Saves folder (14+).
  - Resetting the preferences.
  - Basic "how do I": record, quantize, add an instrument, export an MP3, change the tempo, loop a section.
  - Cubase 16 adds a Guided Tour and Quick Help specifically for this group.
  — [Help Center troubleshooting (Windows)](https://www.steinberg.help/api/khub/maps/Oyzls6Mhjghe4yJCIyuKVA); [steinberg.help maps listing](https://www.steinberg.help/api/khub/maps); [Cubase 16 release notes](https://www.steinberg.net/cubase/release-notes/16/)

### Inferences
- The most common "how do I" questions, in likely priority order for the assistant (informed by the forum and KB evidence above):
  1. Select and configure the audio driver and buffer, and fix no sound or crackles.
  2. Get a MIDI keyboard playing a VST instrument.
  3. Set up headphone or monitor routing and cue mixes.
  4. Record audio and MIDI with count-in, metronome and punch.
  5. Quantize and fix timing.
  6. Pitch-correct a vocal.
  7. Route tracks to groups and FX sends.
  8. Apply the same plug-in or EQ to many tracks.
  9. Automate a parameter.
  10. Export a mixdown, stems or an MP3.
  11. Detect or match tempo.
  12. Build a drum pattern.
  13. Use chord pads.
  14. Find a lost setting or menu item, which is especially common after the 16 Settings redesign.
  15. Assign key commands and macros.
  16. Map a controller with MIDI Remote.
- Because many tutorials and Help Center articles predate 16, user confusion over moved menus is likely to spike in the 16 cycle. A version-aware "where is X now?" capability is high-value.

### Gaps
- No quantitative ranking of question frequency, such as support-ticket statistics, was available. The prioritisation is inferred from forum view counts and the set of KB articles.
- Help Center FAQ pages on helpcenter.steinberg.de were not crawled, beyond the articles mirrored on steinberg.help.
- No dedicated sources were found for live sound or backline use of Cubase. That segment's needs are inferred from Cubase features and VST Live's existence.

---

## 5. UX pain points where natural-language control would add the most value

### Takeaway
The clearest pain points are repetitive, multi-step "admin" work: routing many tracks, copying settings across channels, renaming and coloring, inserting plug-ins, setting up templates and cue mixes. Others are discoverability, meaning finding settings and commands, now sharpened by the 16 Settings redesign, and opaque performance tuning (buffer, ASIO-Guard, dropouts). Users explicitly ask for AI and agent control. Cubase's only official programmatic surface, the MIDI Remote API (sandboxed ES5 JavaScript over MIDI ports), cannot create tracks, read the full project structure or edit events. A natural-language assistant would therefore have to combine MIDI Remote, key commands and macros, PLE or Logical Editor presets, and UI-level guidance.

### Cited Findings
- Users want to tell Cubase things like "Take these vocals, create the groups, route everything correctly and load my normal vocal setup", "Apply this EQ to these 170 tracks", or to fix obvious pitch problems while keeping the natural vibrato. They cite REAPER's ReaScript MCP servers and Ableton's Live API as competitors. Pushback in the thread argues that templates, Q-Link and control surfaces already cover some of this. — [Forum "The Future of Automation, AI and Workflow in Cubase"](https://forums.steinberg.net/t/the-future-of-automation-ai-and-workflow-in-cubase-where-are-we/1041717)
- A developer abandoned a Cubase AI mixing assistant for REAPER. Their account of the MIDI Remote API: it runs sandboxed ES5 JavaScript and communicates only through MIDI ports. It can drive the transport, mixer volume, pan, mute, solo and sends, Channel Strip parameters, focused plug-in Quick Controls and key commands. It cannot create tracks, busses or sends, insert or remove plug-ins (except via a fragile Direct Access workaround), iterate project structure, read routing, or edit MIDI or audio events, and it has no network or file I/O. — [Forum "Full Scripting API for Cubase"](https://forums.steinberg.net/t/full-scripting-api-for-cubase/1026258)
- Another user in the same thread disputes parts of this. They say every exposed parameter of instrument and FX slots can be read and written, not just 8. They agree that track creation is impossible, but say that loading a different VSTi or FX into a slot is doable in Cubase 15 through Direct Access. — [Forum "Full Scripting API for Cubase"](https://forums.steinberg.net/t/full-scripting-api-for-cubase/1026258)
- MIDI Remote API 1.3 shipped with 15.0.30, and factory MIDI Remote scripts can update independently from 16. — [Cubase 15 release notes](https://www.steinberg.net/cubase/release-notes/15/); [Cubase 16 release notes](https://www.steinberg.net/cubase/release-notes/16/); [MIDI Remote API 1.3 docs](https://steinbergmedia.github.io/midiremote_api_doc/new_in_v1.3/)
- Users ask whether Steinberg plans an official MCP server; there is no Steinberg answer in the thread. One example request: "select all MIDI… 'Give this MIDI a syncopated ragtime feel. Create 3 different versions'". — [Forum "Any plans for a Cubase MCP Server?"](https://forums.steinberg.net/t/any-plans-for-a-cubase-mcp-server/1024598)
- Cubase 16 day-one complaints and wishes:
  - Expression-map management for large orchestral templates (batch import, folders, tags).
  - No touch-screen control pages for composers.
  - Third-party EQ curves in the MixConsole.
  - Recall of mixer views from controllers.
  - The new plug-in shortcut still requires typing the plug-in name ("pressing 'e' to load an EQ" was expected).
  - Laggy MixConsole undo history since 13.
  - Copying and pasting clip-volume automation.
  - Core and thread handling on large CPUs.
  - Omnivocal still "basic"; some users call the 16 release "underwhelming".
  — [Forum "Cubase 16 out now!"](https://forums.steinberg.net/t/cubase-16-out-now/1044958)
- Responsiveness and complexity: users report keyboard-shortcut lag of several seconds, playback stopping when plug-ins load, inconsistent track and event coloring, and MIDI timing struggles with Chord Pads and melodic patterns. A reply notes that the audio engine "flashes the playback buffer", and the effect is worse at higher buffer and ASIO-Guard latency. — [Forum "I want to love Cubase… But OMG its frustrating"](https://forums.steinberg.net/t/i-want-to-love-cubase-but-omg-its-frustrating/1044126)
- Discoverability:
  - Steinberg itself added Quick Help ("not all areas covered yet"), a Guided Tour, key-command assignment from context menus, and searchable Settings.
  - The Settings redesign drew a 152-post complaint thread.
  - Tempo detection was redesigned again in 16 after threads asking for a "SIMPLE Tempo Detection" and complaining that the panel had disappeared.
  — [Cubase 16 release notes](https://www.steinberg.net/cubase/release-notes/16/); [Forum top threads (yearly)](https://forums.steinberg.net/c/cubase/6/l/top?period=yearly)
- Performance tuning is opaque. Cubase 14 added an Audio Performance Monitor that "suggests measures to decrease the processing load", and 16 added higher ASIO-Guard levels. Users still don't know when to use ASIO-Guard ("I never know!"). — [Cubase Pro 14 New Features](https://www.steinberg.help/r/cubase-pro/14.0/en/cubase_nuendo/topics/new_features/new_features.html); [Cubase 16 release notes](https://www.steinberg.net/cubase/release-notes/16/); [Forum thread 1021227](https://forums.steinberg.net/t/very-annoying-new-pc-cubase-15-asio-driver-cannot-hear-anything-in-project/1021227)
- Batch-edit power is buried. Power users point to the Project Logical Editor combined with Macros as the existing way to automate structural tasks. — [Forum "Full Scripting API for Cubase"](https://forums.steinberg.net/t/full-scripting-api-for-cubase/1026258)

### Inferences
Highest-value natural-language targets, ranked by pain × frequency × feasibility:
1. **Setup and troubleshooting copilot**:
   - driver, buffer and ASIO-Guard choice
   - "why is there no sound or MIDI?" as a checklist that walks the signal chain: device, Audio Connections, track routing, monitoring, Release Driver, Windows MIDI Services
   - reading the Audio Performance Monitor
2. **"Where is it now?" navigation** across versions, especially the 16 Settings workspace and renamed features.
3. **Bulk mixer chores**:
   - create groups and sends and route selected tracks
   - copy a Channel Strip or EQ to N tracks
   - insert a named plug-in on the selected tracks
   - rename and color by pattern
   - set up cue mixes
   These can be implemented through MIDI Remote, key commands and macros, and PLE presets where an API is missing.
4. **Export recipes**: stems by group, naming schemes, loudness-targeted master with the mastering presets.
5. **Generative MIDI edits**: humanize, strum, stretch, swing, variations. These map to Key Editor Strum and Stretch, MIDI Modifiers, Logical Editor presets and Pattern Editor variations.
6. **Edition-aware suggestions**, for example "Stem Separation needs Pro; in Artist use SpectraLayers Go", which is a hedge to verify.

Actions an assistant cannot perform via official APIs — creating tracks programmatically, reading the event list, editing VariAudio — need to be either guided step by step or implemented through UI automation, at a reliability cost.

### Gaps
- The capabilities of MIDI Remote API 1.3 were not verified first-hand here; see the steinbergmedia.github.io docs. Another researcher covering control interfaces should confirm what changed in 1.3 (for example, any new track or plug-in access).
- No Steinberg statement on official AI or MCP plans was found.
- No usability study or quantitative data on Cubase UX pain points was found. The evidence is forum-based and self-selected.

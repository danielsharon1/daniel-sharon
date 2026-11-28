# Staying current: an update pipeline for a third-party Cubase AI assistant (Windows first, as of 28 Nov 2026)

Method note: primary Steinberg sources were fetched directly with curl (www.steinberg.net, steinberg.help, forums.steinberg.net, steinbergmedia.github.io, raw.githubusercontent.com). steinberg.net and steinberg.help pages are rendered in the browser by JavaScript, so I read them through the JSON they embed or expose (details below). Hosts that were blocked from this session: helpcenter.steinberg.de (returns a "Just a moment... Enable JavaScript and cookies" challenge), o.steinberg.net (Steinberg's web "Legal Terms" page), download.steinberg.net, archive.steinberg.help and image-line.com. For those I used search-result snippets only, and I mark them as such. Labels used below: **[Documented]** means an official Steinberg source; **[Community]** means a forum post or third-party repo shows it working; **[Unverified]** means a search snippet or my own inference that is not yet checked against a real Windows install.

## 1. Release cadence and publication channels

### Takeaway
Steinberg ships one major Cubase version a year in the first week of November (13: 2 Nov 2023; 15: 5 Nov 2025; 16: 4 Nov 2026). Each major then gets roughly 4–8 maintenance updates and hotfixes over the next 12 months, and some of these add features, new key commands and new MIDI Remote API versions. Four sources can be monitored by machine: the per-major release-notes pages (`/cubase/release-notes/<N>/`, with structured JSON embedded in the page), the forum Announcements RSS and tag RSS feeds (Discourse), the steinberg.help (Fluid Topics) JSON API, which carries per-manual version and revision metadata, and the MIDI Remote API "Releases + Compatibility" page. I found no RSS feed for the steinberg.net release notes, and the sitemap's `lastmod` values are useless for change detection.

### Cited Findings
**Release cadence [Documented]**
- The release-notes index links majors 11–16 at stable URLs `/cubase/release-notes/11/` through `/cubase/release-notes/16/` — [Steinberg Cubase Release Notes](https://www.steinberg.net/cubase/release-notes/). The sitemap also lists `/cubase/release-notes/10-5/` and per-language variants — [steinberg.net sitemap](https://www.steinberg.net/sitemap.xml)
- Cubase 16.0.0 was released on 4 Nov 2026. Its grace period started on 7 Oct 2026, and eligible customers "will automatically receive their Cubase 16 license when the new version becomes available on November 4, 2026" — [Cubase 16 Release Notes](https://www.steinberg.net/cubase/release-notes/16/); the forum post "Cubase 16 available now" is dated 2026-11-04 — [Steinberg Forums](https://forums.steinberg.net/t/cubase-16-available-now/1044959)
- Cubase 15 timeline: 15.0.0 on 5 Nov 2025 (grace period from 8 Oct 2025); the 15.0.6 hotfix on 3 Dec 2025; 15.0.10 on 27 Jan 2026; 15.0.20 on 1 Apr 2026, which "brings a wide range of new features"; 15.0.21 on 17 Apr 2026, which "resolves issues introduced with version 15.0.20"; 15.0.30 on 3 Jun 2026; 15.0.40 dated "October 14, 2026" — [Cubase 15 Release Notes](https://www.steinberg.net/cubase/release-notes/15/)
- **Date conflict:** the forum announcement for 15.0.40 says "October 28, 2026 – The Cubase 15.0.40 maintenance update is now available" — [Forum: Cubase 15.0.40 Maintenance Update](https://forums.steinberg.net/t/cubase-15-0-40-maintenance-update/1044504). The release-notes page says 14 Oct — [Cubase 15 Release Notes](https://www.steinberg.net/cubase/release-notes/15/). The download-page outage (see below) may explain the gap; that is unverified.
- Cubase 14 maintenance: 14.0.10 (4 Dec 2024), 14.0.20 (12 Mar 2025), 14.0.30 (4 Jun 2025), 14.0.32 (20 Jun 2025, urgent fixes plus new Novation MIDI Remote scripts), 14.0.40 (22 Oct 2025), 14.0.41 hotfix (3 Dec 2025, after Cubase 15 had shipped) — [Cubase 14 Release Notes](https://www.steinberg.net/cubase/release-notes/14/)
- Cubase 13: 13.0.0 (2 Nov 2023), 13.0.20 (12 Dec 2023), 13.0.21 (25 Jan 2024, Windows-only), 13.0.30 (20 Mar 2024), 13.0.40 (28 May 2024), 13.0.41 (13 Jun 2024), 13.0.50 (24 Oct 2024), 13.0.51 (4 Dec 2024), 13.0.55 (26 Mar 2025) — [Cubase 13 Release Notes](https://www.steinberg.net/cubase/release-notes/13/)
- Cubase 12 was released on 2 Mar 2022 and received maintenance updates until 28 Jun 2023 (8 dated updates) — [Cubase 12 Release Notes](https://www.steinberg.net/cubase/release-notes/12/)

**Maintenance updates can add features and commands [Documented]**
- The 14.0.20 notes have sections titled "New Key Commands for Transposing", "New Key Commands for Curve Tool Sub-Tools", "New Key Commands for Adding Tempo and Time Signature Events", "New Transport functions", "New MIDI Remote Scripts" and "Windows on Arm" — [Cubase 14 Release Notes](https://www.steinberg.net/cubase/release-notes/14/)
- 15.0.20 added Folder Tracks with Group Channel functionality, WaveLab Go as an ARA extension, a Pattern Editor Step Selection tool, Automation copy/paste and more. Its notes point to the updated manual at steinberg.help/r/cubase-pro/15.0/en — [Cubase 15 Release Notes](https://www.steinberg.net/cubase/release-notes/15/)
- 15.0.30 notes: "Cubase now supports MIDI Remote API 1.3" and "Support for Novation Launch Control Series 3 is now included" — [Cubase 15 Release Notes](https://www.steinberg.net/cubase/release-notes/15/)
- Cubase 16 notes: "Factory MIDI Remote scripts can now be updated independently of Cubase application updates" — [Cubase 16 Release Notes](https://www.steinberg.net/cubase/release-notes/16/)
- Cubase 16 Quick Help "is being introduced gradually, so not all areas of Cubase are covered yet. We will continue to expand the available content with future updates" — [Cubase 16 Release Notes](https://www.steinberg.net/cubase/release-notes/16/)
- Release notes also carry UI-path changes. In Cubase 15, "Key Commands has been moved from the Edit menu to the application menu" on macOS, and "On Windows, these entries are available at the bottom of the Edit menu" — [Cubase 15 Release Notes](https://www.steinberg.net/cubase/release-notes/15/). In Cubase 16, key commands live in the new Settings dialog ("Edit > Settings > Key Commands") — [Cubase Pro 16 manual: Key Commands page](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/settings_dialog/settings_dialog_key_commands_page_r.html)

**Machine-readability of steinberg.net [Documented; structure observed by me]**
- The release-notes pages are client-rendered. The HTML embeds a `window.__INITIAL_STATE__` JSON object, and each version is a content block with an `h2` headline (e.g. "Cubase 15.0.40"), a dated intro line, category headings and item text. The page states available language variants en/de/es and has a server `timestamp` — [Cubase 15 Release Notes](https://www.steinberg.net/cubase/release-notes/15/) (inspected raw HTML)
- In the steinberg.net sitemap, every release-notes URL (13–16) and the trial page carry the same `lastmod` (2026-11-28T02:00:25Z). That looks like a nightly regeneration, not a content-change date — [steinberg.net sitemap](https://www.steinberg.net/sitemap.xml)

**Forum feeds [Documented / observed]**
- The forum's Announcements category (id 5) has an RSS feed. Recent items include "Cubase 16 available now", "Cubase 15.0.40 Maintenance Update", "Nuendo 15.0.40 Maintenance Update", "Steinberg discontinues full support for specific products in January 2027", "Steinberg Download Pages to Remain Offline" and "Security notice regarding Steinberg accounts" — [Announcements RSS](https://forums.steinberg.net/c/announcements/5.rss)
- Announcement topics are tagged (e.g. `announcement`, `cubase-15`) — [Forum search JSON](https://forums.steinberg.net/search.json?q=Cubase%2015.0.40%20maintenance%20update). Tag RSS feeds work, e.g. `/tag/cubase-16.rss` and `/tag/announcement.rss` (HTTP 200) — [Cubase 16 tag RSS](https://forums.steinberg.net/tag/cubase-16.rss)
- Discourse's `/raw/<topic-id>` endpoint returns a thread as markdown. I used it to read announcement threads, e.g. [raw 1044504](https://forums.steinberg.net/raw/1044504)
- The forum also has a Developer category with ASIO, VST 3 SDK and VSTGUI subcategories. There is no MIDI Remote developer subcategory — [Forum categories JSON](https://forums.steinberg.net/categories.json)

**Download channels and lifecycle [Documented]**
- The old TYPO3 download pages were taken down after PHP security vulnerabilities were disclosed. A temporary English-only page at steinberg.net/downloads went live on 30 Oct 2026, and "Most Steinberg software, updates, and content remain available through the Steinberg Download Assistant" — [Forum: Download Pages to Remain Offline](https://forums.steinberg.net/t/steinberg-download-pages-to-remain-offline-update-en-de/1044445)
- Support lifecycle example: full technical support for Nuendo 13 and SpectraLayers 11 ends on 1 Jan 2027. After that, support is limited to licensing questions and startup troubleshooting — [Forum announcement](https://forums.steinberg.net/t/steinberg-discontinues-full-support-for-specific-products-in-january-2027/1045613)
- Steinberg announced optional diagnostic and usage data collection on 11 Aug 2026 ("This change will be introduced in a future update") — [Forum](https://forums.steinberg.net/t/upcoming-optional-diagnostic-and-usage-data-collection/1038846); details in [Diagnostic and Usage Data in Steinberg Products](https://www.steinberg.net/usage-data/)
- The Steinberg Help Center's Windows troubleshooting article tells users to "Look out for 'Release Notes' and 'Version History' documents" when updating via the Download Assistant — [Troubleshooting for Cubase and Nuendo on Windows](https://www.steinberg.help/r/troubleshooting-for-cubase-and-nuendo-on-windows)

**Manual and API version signals [Documented]**
- In the steinberg.help API, the "Cubase Pro Help" map for 15.0 carries `version` 15.0.30 and `lastEdition` 2026-07-10. The 16.0 map carries `version` 16.0.0 and `ft:lastPublication` 2026-11-04T12:56 — [steinberg.help maps API](https://www.steinberg.help/api/khub/maps)
- The manual's "New Features" topic is split by version. The 15.0 manual has "New Features in Version 15.0.20" and "New Features in Version 15.0.0"; the 16.0 manual has "New Features in Version 16.0.0" with links to each feature topic — [Cubase Pro 16 New Features](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/new_features/new_features.html)
- The MIDI Remote API release index lists v1.3 for Cubase/Nuendo 15 ("April 2026 (15.0.20)"), v1.2 for Cubase/Nuendo 13 ("November 2024 (13.0.50)"), v1.1 for Cubase/Nuendo 13 ("November 2023 (13.0.0)") and v1.0 for Cubase/Nuendo 12 ("March 2022 (12.0.0)"). It adds: "Dates indicate the best-known first public release window ... not ... a legal release record" — [MIDI Remote API: Releases + Compatibility](https://steinbergmedia.github.io/midiremote_api_doc/versions/)
- **Conflict:** the API page dates v1.3 to 15.0.20 (April 2026), but the Cubase release notes first state "Cubase now supports MIDI Remote API 1.3" under 15.0.30 (3 Jun 2026) — [Cubase 15 Release Notes](https://www.steinberg.net/cubase/release-notes/15/). Similarly, 13.0.50 shipped on 24 Oct 2024 per the release notes — [Cubase 13 Release Notes](https://www.steinberg.net/cubase/release-notes/13/) — while the API page says "November 2024".
- As of this research, the official versions page lists no API newer than v1.3, even after Cubase 16 — [MIDI Remote API versions](https://steinbergmedia.github.io/midiremote_api_doc/versions/). A community project claims "Cubase 16 sigue usando la MIDI Remote API 1.3" ("Cubase 16 still uses MIDI Remote API 1.3") [Community] — [NeoCP README](https://github.com/neox69/NeoCP)

**Pre-release access [Documented]**
- Cubase beta program: testers apply, are selected by Steinberg, and sign an NDA ("Respect the confidentiality of the beta program (NDA required)"). The 2025 application link was beta.steinberg.net/apply/cubase-15-beta-… — [Forum: Join the Cubase Beta Program](https://forums.steinberg.net/t/join-the-cubase-beta-program-help-shape-the-future-of-cubase/981945)

### Inferences
- The cadence is predictable. A major ships in the first week of November and its grace period opens about 4 weeks earlier (8 Oct 2025, 7 Oct 2026), which gives an early-warning window. Feature-bearing maintenance updates typically arrive in Jan, Mar/Apr and Jun, with a final one in Oct. Hotfixes (.x1, .x6) follow within 2–3 weeks of a feature update.
- The previous major keeps getting hotfixes for a month or so after the new major ships (14.0.41 came out on 3 Dec 2025). The assistant must therefore track at least two concurrent majors.
- Publication dates disagree across Steinberg's own channels (15.0.40: 14 vs 28 Oct; API 1.3: 15.0.20 vs 15.0.30). The pipeline should store the version string as the key and the date from each source separately. It should treat "available on the user's machine" (local detection, section 2) as the ground truth.
- Maintenance updates add commands and API surface, so "current" means current down to the maintenance level (e.g. 15.0.30), not just the major.
- Recommended polling set: (1) release-notes JSON for the current and previous major, hashed per version block; (2) forum Announcements RSS plus tag RSS (`cubase-16` etc.); (3) steinberg.help maps metadata (`version`, `ft:lastPublication`); (4) the MIDI Remote versions page (static Docusaurus HTML), diffed. Change detection needs content hashing, not the sitemap's `lastmod`.

### Gaps
- I found no official RSS/Atom feed or API for steinberg.net release notes. The JSON embedded in the page is an undocumented implementation detail that could change without notice.
- I couldn't fetch the current PDF "Version History" documents because download.steinberg.net was blocked, so their current format and availability are unverified.
- The Cubase 14.0.0 launch date is not on the Cubase 14 release-notes page (it starts at 14.0.10). The docs metadata shows Cubase 14.0.0 plug-in references revised on 2024-11-04 — [steinberg.help maps API](https://www.steinberg.help/api/khub/maps)
- I found no public feed or API for the Steinberg Download Assistant or the Steinberg Activation Manager that would announce updates programmatically.
- No official statement says which MIDI Remote API version Cubase 16 ships with. Only the community claim of API 1.3 exists.

## 2. Local detection on Windows (installed versions, editions, user data)

### Takeaway
Steinberg documents the program-folder layout (`C:\Program Files\Steinberg\<Cubase version>\`) and the per-version preferences folder (`%APPDATA%\Steinberg\<program>`, observed as `Cubase 15_64`), and publishes a table mapping each setting to its file (`Key Commands.xml`, `Defaults.xml`, `VstPlugInfo.xml`, `RAMPresets.xml`, and so on). The executable is named per major (`Cubase15.exe`, `Cubase14.exe`; community-observed in crash dumps). I found no official registry documentation. At runtime, the MIDI Remote API (1.2+) exposes the host version string, which is the most reliable "what is running" signal. The MIDI Remote scripts folder is shared across versions, not per major.

### Cited Findings
**Program folder and executable**
- [Documented] Internal plug-in locations on Windows are `C:\Program Files\Steinberg\your Cubase or Nuendo version\VST3` and `...\VstPlugins`, plus legacy 32-bit paths under `Program Files (x86)` — [Locations of internal VST plug-ins in Cubase and Nuendo](https://www.steinberg.help/r/locations-of-internal-vst-plug-ins-in-cubase-and-nuendo)
- [Documented] The application folder contains factory XML presets. The Cubase 15 notes tell users to "Copy the file /presets/RAMPreset.xml from the application folder/bundle to your current Preferences folder" to get the new Track Control presets — [Cubase 15 Release Notes](https://www.steinberg.net/cubase/release-notes/15/)
- [Community] Crash reports name `Cubase15.exe` (e.g. `HEAP_CORRUPTION_c0000005_Cubase15.exe!Unknown`) — [Forum: Cubase 15.0.30 crashes with FabFilter](https://forums.steinberg.net/t/cubase-15-0-30-constant-crashes-with-fabfilter-vst3-plugins/1033992). Both `Cubase14.exe` and `Cubase15.exe` appear in [Forum: Null Pointer crash Cubase Pro 14 & 15](https://forums.steinberg.net/t/null-pointer-crash-cubase-pro-14-15-same-crash/1036822)
- [Documented] The Cubase trial "can [be installed] alongside an existing Cubase version", so several majors can coexist on one machine — [Cubase trial page](https://www.steinberg.net/cubase/trial/)
- [Documented] Windows on Arm is a separate platform target. 14.0.20 has a "Windows on Arm" section, and Cubase 15 Stem Separation was "not yet available on Windows on Arm systems" at launch — [Cubase 14 Release Notes](https://www.steinberg.net/cubase/release-notes/14/); [Cubase 15 Release Notes](https://www.steinberg.net/cubase/release-notes/15/)
- [Unverified] One third-party site lists the registry key `HKEY_LOCAL_MACHINE\SOFTWARE\Steinberg\SteinbergCubase` and an HKCU counterpart; I couldn't verify value names — [Solvusoft](https://www.solvusoft.com/en/file-extensions/software/steinberg/steinberg-cubase/). Older Cubase versions registered under the Windows `...\CurrentVersion\Uninstall\{GUID}` key with MSI product codes, and the default folder was `C:\Program Files\Steinberg\Cubase 9.5` — [Advanced Uninstaller: Cubase 9.5](https://www.advanceduninstaller.com/Steinberg-Cubase-9_5-e568f360b88bb77e6c437b81c9dd5c23-application.htm)

**Preferences folder and its files**
- [Documented] Windows preferences: enter `%appdata%/Steinberg` in the Run dialog and "Locate the folder that is named the same as your Cubase/Nuendo version" — [Preferences of Cubase and Nuendo](https://www.steinberg.help/r/preferences-of-cubase-and-nuendo) (Help Center article 115000245510, last edited 2026-02-27 per its API metadata, [topics API](https://www.steinberg.help/api/khub/maps/hDVqGHUpQuGgbSdoCHxTJw/topics))
- [Community] The concrete folder names are `C:\Users\Name\AppData\Roaming\Steinberg\Cubase xy_64` — [Forum: Moving your preferences…](https://forums.steinberg.net/t/moving-your-preferences-templates-favorites-and-other-setups-to-upgraded-versions/998736) — and "Cubase 15_64" — [Forum: Cubase 15 Pro Crash Dumps](https://forums.steinberg.net/t/cubase-15-pro-crash-dumps/1025754). Profiles live in `%APPDATA%\Steinberg\Application Files\Cubase 14_64\Profiles` (`.srf`) — [Forum: How to Save Profiles, Key Commands…](https://forums.steinberg.net/t/how-to-save-profiles-key-commands-preferences-inputs-outputs-cr-presets-plugin-collections/979439)
- [Documented] Steinberg's settings-to-file table includes the following. The article itself says it "is generally valid for all program variants. However, some settings listed here may be missing in older and smaller versions" — [Preferences of Cubase and Nuendo](https://www.steinberg.help/r/preferences-of-cubase-and-nuendo):
  - Preferences (current), and the default color setup: `Defaults.xml`
  - Preferences configuration: `Configuration.xml`; presets in `\Presets\Configurations\`
  - Key commands (current): `Key Commands.xml`; key command presets in `\Presets\KeyCommands\<preset name>.xml`
  - Edit modifier keys: `Edit Modifiers.xml`
  - Port setup: `Port Setup.xml`; installed MIDI devices: `Midi Devices.bin`; device panels: `\Panels\`
  - External FX/instruments: `External Plugins.xml`
  - VST3 plug-ins: `VstPlugInfo.xml`; VST2: `Vst2xPlugins.xml`; VST2 blocklist: `Vst2xBlacklist.xml`
  - Global workspaces: `Window Layouts.xml`
  - Crossfade, quantize, toolbar, track control, transport panel, VST Connections and zoom presets: `\Presets\RAMPresets.xml`
  - Logical Editor presets: `\Presets\Logical Edit\`; MIDI insert presets: `\Presets\MidiInsertsPresets\`; EQ presets: `\Presets\VstEqPresets.xml`
  - MediaBay: `mediabay3.bin`, `MediaDefaults.xml`, `FileSysObserver.xml`; usage profile: `Usage Profile.xml` ("only if enabled")
  - Track presets: shipped in the program folder under `\Track Presets`; user track presets in `AppData\Roaming\Steinberg\Track Presets`
- The same table's row for public VST3 presets repeats the Track Presets path, which looks like an editing error in the article (my observation) — [Preferences of Cubase and Nuendo](https://www.steinberg.help/r/preferences-of-cubase-and-nuendo)
- [Community] Plug-in Manager collections are stored in `...\Cubase [version]_64\PluginManager.xml` — [Forum: Preference folder list for xml's?](https://forums.steinberg.net/t/preference-folder-list-for-xmls/1038586)
- [Community] `Key Commands.xml` is only rewritten when Cubase closes ("if you assign new key commands in Cubase you need to close the program for the xml file to be updated") — [Forum: Key commands html search](https://forums.steinberg.net/t/key-commands-html-search/1033380)
- [Community] Other user-data locations: `Documents\Steinberg` (MIDI Remote, Strip Presets, FX Chain Presets, Drum Maps, Logical Editor, Project Logical Editor), `Documents\VST3 Presets`, `Documents\VST XMLs` (Generic Remote), `AppData\Local\Steinberg\Steinberg Media Bay Server`, `C:\Program Files\Common Files\VST3` — [Forum: Moving your preferences…](https://forums.steinberg.net/t/moving-your-preferences-templates-favorites-and-other-setups-to-upgraded-versions/998736)

**How settings carry over between versions**
- [Documented] When resetting preferences, users must "hide or remove preferences folders of all installations of your Steinberg program. Otherwise the program would try to comply with them when creating fresh preferences." In other words, a new version seeds its preferences from older versions' folders — [Troubleshooting for Cubase and Nuendo on Windows](https://www.steinberg.help/r/troubleshooting-for-cubase-and-nuendo-on-windows)
- [Community] "every update copied the settings from the previous version", reportedly "up two 2 or three versions" back — [Forum: Moving your preferences…](https://forums.steinberg.net/t/moving-your-preferences-templates-favorites-and-other-setups-to-upgraded-versions/998736)
- [Documented] Cubase 15 auto-migrated existing Track Control settings from earlier versions instead of applying the new defaults — [Cubase 15 Release Notes](https://www.steinberg.net/cubase/release-notes/15/)

**MIDI Remote folders and runtime version**
- [Documented] The scripts folder is `C:\Users\<Username>\Documents\Steinberg\<Cubase or Nuendo>\MIDI Remote\Driver Scripts`, and scripts go in `Local/<vendor>/<device>/<vendor>_<device>.js`. The host creates the folder structure on first launch with the MIDI Remote panel open — [MIDI Remote API: Getting Started](https://steinbergmedia.github.io/midiremote_api_doc/getting-started)
- [Documented] API 1.2 added `midiremote_api.mDefaults.mAppVersion.getVersionString()`. The documented pattern guards it with existence checks — [MIDI Remote API: New in v1.2](https://steinbergmedia.github.io/midiremote_api_doc/new_in_v1.2)
- [Documented] In Settings > External Devices > MIDI Remote Scripts, Cubase 16 shows each script's vendor, model, creator, folder, script file and path, and offers Import/Export/Reload — [Cubase Pro 16 manual](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/settings_dialog/settings_dialog_external_devices_midi_remote_scripts_tab_r.html)
- [Community] A shipping community MCP server installs its MIDI Remote script into `Documentos/Steinberg/Cubase/MIDI Remote/Driver Scripts/Local/NeoCP/Bridge/` and needs loopMIDI virtual ports on Windows — [NeoCP README](https://github.com/neox69/NeoCP)

### Inferences
- Recommended Windows detection order:
  1. Enumerate `C:\Program Files\Steinberg\Cubase *` folders and read the file-version resource of `Cubase<NN>.exe` (installed builds).
  2. Cross-check against Uninstall registry entries (DisplayName/DisplayVersion are standard Windows fields, unverified for Cubase).
  3. Enumerate `%APPDATA%\Steinberg\Cubase *_64` (versions that have been launched, with user customizations).
  4. At runtime, read `getVersionString()` from the assistant's own MIDI Remote script (the version actually running).
- The MIDI Remote `Driver Scripts` folder is shared by every Cubase version on the machine. One installed script will therefore be loaded by 12, 13, 14, 15 and 16, so it must feature-detect rather than assume a version.
- Preference files are written on exit and migrated forward from older majors. A parser should (a) read only when Cubase is not running, or treat the data as stale, (b) never assume a field is absent just because the version is new, and (c) tolerate unknown elements.
- Detecting the edition (Pro/Artist/Elements/AI/LE) is unresolved (see Gaps). It matters because features differ by edition (e.g. "WaveLab Go (Pro and Artist only)", "Automation (Pro only)" in [Cubase 15 Release Notes](https://www.steinberg.net/cubase/release-notes/15/)).

### Gaps
- I found no official documentation of Cubase registry keys, their value names, or whether `Cubase<NN>.exe` exposes the full maintenance build (e.g. 15.0.40.xxx) in its FileVersion. These need checking on a real Windows install.
- I found no documented way to detect the edition locally; whether `getVersionString()` includes the edition name is also unknown. Under Steinberg Licensing the edition may depend on the license rather than the binary (unverified).
- The Cubase 16 preferences-folder name (presumably `Cubase 16_64`) is unverified, as is whether the Cubase 16 Settings redesign changed any preference file names or formats.
- I couldn't fetch the Help Center article on preset paths (`Location/file paths of presets…`) through helpcenter.steinberg.de; a mirror exists in steinberg.help (map id `09adXj_h_2Y8YM1PkjzXJg`) but I did not read it.

## 3. Extracting an up-to-date command catalog

### Takeaway
There are four practical routes to an up-to-date command catalog:
- **In-app HTML export.** Cubase 15 and 16 can export an HTML file of key command assignments (File > Export > Key Command Assignments).
- **Program-folder XML.** The default key-command XML shipped in the program folder can be diffed between versions. This is community-demonstrated for 14 to 15 on Windows.
- **MIDI Remote command list.** Steinberg's MIDI Remote site publishes a command list, but only for Cubase/Nuendo 13, with "New" and "Removed after 12" views.
- **Manual chapter.** The manual has a "Default Key Commands" chapter.

Community catalogs include a wiki of all key commands for 11.0.41 and a 1,454-command catalog compiled into an MCP server. Commands are addressed by category and name strings in `makeCommandBinding`, and API 1.3 adds `canPerform()`, which partly allows runtime validation.

### Cited Findings
- [Documented] "You can export a file that lists all key command assignments… Select File > Export > Key Command Assignments… The key command assignments are exported as an .html file." — [Cubase Pro 16: Exporting Key Command Assignments](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/key_commands/key_commands_exporting_assignments_t.html). The same topic exists in the 15.0 manual — [Cubase Pro 15: Exporting Key Command Assignments](https://www.steinberg.help/r/cubase-pro/15.0/en/cubase_nuendo/topics/key_commands/key_commands_exporting_assignments_t.html)
- [Documented] The Cubase 16 Key Commands page has Show All / Show Assigned / Show Customized / Show Unassigned filters, categories ("The key commands are arranged in category folders"), presets and macros — [Cubase Pro 16: Key Commands page](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/settings_dialog/settings_dialog_key_commands_page_r.html). "The settings are saved in an XML file on the hard disk" — [Cubase Pro 16: Key Commands](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/key_commands/key_commands_c.html)
- [Documented] The manual has a "Default Key Commands" chapter, "arranged in categories" — [Cubase Pro 16: Default Key Commands](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/key_commands/key_commands_default_c.html)
- [Documented] Cubase 16: "Key commands can now be assigned directly from the context menus of supported interface elements", and there is "A new key command allows you to add an insert effect directly" — [Cubase 16 Release Notes](https://www.steinberg.net/cubase/release-notes/16/)
- [Documented] MIDI Remote binds commands by strings: `page.makeCommandBinding(button1.mSurfaceValue, 'Edit', 'Undo')`. The examples page has a "List of Commands in Cubase / Nuendo 13" with All / New / "Removed after Cubase / Nuendo 12" views and copyable snippets. It notes that 12 to 13 saw new commands and "several commands have been retired due to a major redesign in the context of the left-side inspector view" — [MIDI Remote API: Command Bindings](https://steinbergmedia.github.io/midiremote_api_doc/examples/commandbindings). As of this research the page still shows the Cubase 13 list, with no 14/15/16 list.
- [Documented] API 1.3 added `canPerform(activeMapping)` on command bindings ("Command Binding Capability Check") — [MIDI Remote API: New in v1.3](https://steinbergmedia.github.io/midiremote_api_doc/new_in_v1.3)
- [Community] A user "compared the Key Commands XML files of Cubase 14 and Cubase 15 install files (Windows)" and listed 23 new commands (e.g. "Stem Separation > Separate Stems", "Windows > User Interface Scaling: Increase", "Project > Create Project Preview") and 2 removed ("Preferences > General - Show News in Hub", "Preferences > MIDI - MIDI Latency Mode") — [Forum: Cubase 15 Key Commands Changes](https://forums.steinberg.net/t/cubase-15-key-commands-changes/1013730)
- [Community] A forum wiki documents "All Key Commands in Cubase 11.0.41" by category, with descriptions (about 378 KB of markdown) — [Forum wiki](https://forums.steinberg.net/t/wiki-all-key-commands-in-cubase-11-0-41/751219)
- [Community/Unverified] `Key Commands.xml` stores only assigned keys, so tools built on it cannot list unassigned commands. On macOS a default command file reportedly sits inside the app bundle — per search snippets of [Forum: Key Commands Overview as HTML Page](https://forums.steinberg.net/t/key-commands-overview-as-html-page/108583)
- [Community] HTML/JS viewers parse `Key Commands.xml` to find free key combinations — [Forum: Key commands html search](https://forums.steinberg.net/t/key-commands-html-search/1033380). "Studio Launcher" (macOS, Cubase 15) "reads your key commands and plug-in cache" and drives Cubase through a MIDI Remote script — [Forum: Command palette for Cubase 15](https://forums.steinberg.net/t/command-palette-for-cubase-15-macos-only-built-on-midi-remote/1044256)
- [Community] NeoCP's `search_commands`, `list_command_categories` and `execute_command` give "acceso a los 1454 comandos de Cubase". The catalog is compiled into the MIDI Remote JS by `scripts/build_midi_remote.py`. For Cubase 16 commands, users first find the exact name in Key Commands, then run `bind_new_command("<categoría>", "<comando>")` or `neocp-install --add-command`, then press Reload Scripts — [NeoCP README](https://github.com/neox69/NeoCP)
- [Documented, legal context] Steinberg's EULA says: "You may not decompile, disassemble, carry out reverse engineering or try in another manner to determine the source code of the software, unless this is permitted by law" — [Steinberg EULA](https://www.steinberg.net/legal/eula/)

### Inferences
- Recommended catalog build per new version (run on a trial or test install):
  1. Diff the program folder's shipped key-command XML and preset files against the previous version.
  2. Export Key Command Assignments to HTML from a fresh-preferences profile, giving the factory defaults.
  3. Parse the manual's Default Key Commands chapter and the "New Features in Version x" topics.
  4. Reconcile names into a `(category, command)` table with `added_in` / `removed_in` fields.
- MIDI Remote command bindings must be declared when the script loads. Every catalog update therefore means regenerating the script and having the user (or the installer) press "Reload Scripts", which is exactly NeoCP's workflow. A user-extensible escape hatch ("bind a command by exact name") reduces the dependency on vendor releases.
- Use `canPerform()` (on API 1.3+) to check whether a command can be performed in the current context, and log failures as a signal that the catalog has drifted. Note that `canPerform` checks current performability, not existence. Whether it distinguishes "unknown command" from "not currently possible" is unverified.
- Parsing shipped XML/HTML data files is far less legally exposed than binary analysis, but whether automated extraction of data files counts as "determining the source code" is a question for a lawyer.

### Gaps
- I did not verify on Windows the exact file name and path of the default key-commands XML in `C:\Program Files\Steinberg\Cubase 16\`.
- Whether the HTML export includes unassigned commands is unclear; the manual says "all key command assignments", which is ambiguous.
- It is unverified whether MIDI Remote command category/name strings are English-only (language-independent) or localized with the UI language. This is critical for a multilingual user base.
- I found no official Steinberg machine-readable command list for Cubase 14, 15 or 16.

## 4. Documentation sources for retrieval (RAG), legal/branding limits and developer programs

### Takeaway
steinberg.help is a Fluid Topics portal. It holds per-edition, per-version manuals (Help / Score Editor / Plug-in Reference for Pro, Artist, Elements, AI and LE). For 14 and 15 they come in 6 languages; Cubase 16 was English-only on 28 Nov 2026. The portal has a public JSON API with version and revision metadata and topic-level HTML, and Help Center articles are mirrored into it. On the legal side: Steinberg's EULA treats documentation as part of the licensed, copyrighted "Software"; historic manual imprints forbid reproduction without written permission; steinberg.help's robots.txt disallows everything except specific paths; and steinberg.net's robots.txt singles out AI crawlers (including ClaudeBot) for its forums and product pages. I found no Cubase trademark guidelines; only the VST trademark guidelines exist. A commercial product should assume it needs permission to index or embed the manuals, and should get a lawyer's confirmation.

### Cited Findings
**Structure and access [Documented / observed]**
- Manual URL pattern: `https://www.steinberg.help/r/<edition>/<major.minor>/<lang>`, e.g. `cubase-pro/16.0/en`, `cubase-pro/cubaseplugref/16.0/en`, `cubase-pro/cubasescore/16.0/en`. The same pattern exists for cubase-artist, cubase-elements, cubase-ai and cubase-le, for versions 14.0, 15.0 and 16.0 — [steinberg.help maps API](https://www.steinberg.help/api/khub/maps)
- Topic URL pattern: `/r/cubase-pro/16.0/en/cubase_nuendo/topics/<chapter>/<topic>.html`. The Cubase Pro 16 Help table of contents has 2,251 topics — [TOC API for Cubase Pro 16 Help](https://www.steinberg.help/api/khub/maps/FIBFjEGB5Vg5iWCRSEMhxw/topics)
- Cubase Pro 16 Help: en-US only, 390,369 words, last published 2026-11-04. Cubase Pro 15 Help: version 15.0.30, 379,909 words, last edition 2026-07-10, published in de-DE, en-US, es-ES, fr-FR, it-IT and ja-JP. Cubase 14.0 manuals are also in those 6 languages — [steinberg.help maps API](https://www.steinberg.help/api/khub/maps)
- The portal holds 875 maps (publications). Content locale counts: en-US 918, de-DE 395, fr-FR 387, ja-JP 380, it-IT 316, es-ES 298, ru-RU 90, pt-BR 30, zh-CN 29, ko-KR 25, zh-TW 12 — [steinberg.help locales API](https://www.steinberg.help/api/khub/locales)
- Map metadata includes `version`, `vrm_version/release/modification`, `revised_modified`, `ft:lastEdition`, `ft:lastPublication`, `ft:wordCount`, `ft:prettyUrl` and `ft:sourceName` (DITA for manuals, zendesk for Help Center articles). Zendesk-sourced maps carry the `originUrl` of the helpcenter.steinberg.de article — [steinberg.help maps API](https://www.steinberg.help/api/khub/maps); e.g. [map hDVqGHUpQuGgbSdoCHxTJw](https://www.steinberg.help/api/khub/maps/hDVqGHUpQuGgbSdoCHxTJw)
- Topic HTML is served at `/api/khub/maps/<mapId>/topics/<topicId>/content` (I used it to read the topics cited here) — e.g. [preferences article topics](https://www.steinberg.help/api/khub/maps/hDVqGHUpQuGgbSdoCHxTJw/topics)
- The documentation set comprises the Operation Manual, Score Editor, Plug-in Reference, Remote Control Devices, MIDI Devices, Groove Agent SE, HALion Sonic, Retrologue and Padshop. "You can read them online or download them from steinberg.help", and Help > Cubase Help opens steinberg.help from inside Cubase — [Cubase Pro 16: PDF Documents and Online Documentation](https://www.steinberg.help/r/cubase-pro/16.0/en)
- The MIDI Remote API Programmer's Guide is opened from inside Cubase (MIDI Remote tab > Scripting Tools > "Open MIDI Remote API - Programmer's Guide") — [Cubase Pro 16: MIDI Remote API](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/midi_remote/midi_remote_api_c.html). The guide itself is published at [steinbergmedia.github.io/midiremote_api_doc](https://steinbergmedia.github.io/midiremote_api_doc/) with "Copyright © 2026 Steinberg Media Technologies GmbH" in the footer.
- helpcenter.steinberg.de served a JS/cookie challenge page to non-browser clients in my fetches — [Help Center article](https://helpcenter.steinberg.de/hc/en-us/articles/115000245510)

**Crawling signals [Documented]**
- steinberg.help robots.txt: `User-agent: * Disallow: /`, with `Allow:` for `/r/*`, `/reader/*`, `/viewer/document/*`, `/p/*`, `/api/khub/documents/*/content` and the sitemaps. The `/api/khub/maps` endpoints are not on the allow list — [steinberg.help robots.txt](https://www.steinberg.help/robots.txt)
- steinberg.net robots.txt names GPTBot, ChatGPT-User, OAI-SearchBot, ClaudeBot, CCBot and PerplexityBot with `Disallow: /forums/` and `Disallow: */products/`; all other agents are allowed — [steinberg.net robots.txt](https://www.steinberg.net/robots.txt)

**Copyright and licensing [Documented, with legacy imprint text via third-party mirrors]**
- EULA: "'Software' includes … (iii) written and electronic documentation (manual) belonging thereto". The software and copies "are the intellectual property of Steinberg Media Technologies GmbH … legally protected in particular by the copyright law of the Federal Republic of Germany" — [Steinberg EULA](https://www.steinberg.net/legal/eula/) (the forum's `/tos` redirects here)
- Legacy Cubase manual imprint: "No part of this publication may be copied, reproduced, or otherwise transmitted or recorded, for any purpose, without prior written permission by Steinberg Media Technologies GmbH. Registered licensees of the product described herein may print one copy of this document for their personal use." — Cubase 7 manual via [manualmachine.com](https://manualmachine.com/steinberg/cubase70/2833333-user-manual) and Cubase 8.5 via [zzounds PDF](https://c3.zzounds.com/media/dga-7557efae91dbe4dd915ba692c1a19a01.pdf) (third-party mirrors; current wording not verified)
- The developer portal footer links "Legal Terms" at o.steinberg.net/en/extras/terms_conditions.html. It was blocked from this session, so its content is unknown — [VST usage guidelines page](https://steinbergmedia.github.io/vst3_dev_portal/pages/VST+3+Licensing/Usage+guidelines.html)

**Trademarks [Documented for VST; Community for Cubase]**
- VST guidelines: "Trademark usage (e.g. 'VST' name or logo) is optional under MIT license, but if used, must comply with Steinberg's official trademark rules." They also say:
  - Product names may refer to compatibility in plain text, e.g. "MyCoolEngine for VST", with the logo nearby and without merging it into the core brand.
  - "Use of the term 'VST' in a company name is strictly prohibited."
  - Derivatives like "VSTi" are not permitted.
  - Required attribution: "VST is a registered trademark of Steinberg Media Technologies GmbH."
  - Contact: reception@steinberg.de
  — [Steinberg VST usage guidelines](https://steinbergmedia.github.io/vst3_dev_portal/pages/VST+3+Licensing/Usage+guidelines.html)
- The CUBASE mark is listed as live and owned by Steinberg (USPTO-derived listings) — [Markinton](https://markinton.com/trademark/cubase-76592287); [Justia](https://trademarks.justia.com/owners/steinberg-media-technologies-gmbh-2468366)
- When users asked on the forum about using the Cubase logo, they got no authoritative Steinberg answer — [Forum: Can I Use The Cubase Logo…](https://forums.steinberg.net/t/can-i-use-the-cubase-logo-on-a-website-blog-post/1031130)

**Developer programs [Documented]**
- Steinberg's Developer Portal offers the VST SDK (MIT), ASIO (open-source GPL variant, plus a proprietary SDK), a third-party developers forum at sdk.steinberg.net, and under "Other APIs" the MIDI Remote API Programmer's Guide — [Steinberg Developer Portal](https://www.steinberg.net/developers/)
- Hardware vendors' factory MIDI Remote scripts ship with Cubase (e.g. Novation Launch Control Series 3 in 15.0.30) — [Cubase 15 Release Notes](https://www.steinberg.net/cubase/release-notes/15/); in Cubase 16 they can update independently of Cubase — [Cubase 16 Release Notes](https://www.steinberg.net/cubase/release-notes/16/)
- Users are asking for an official Cubase MCP server or scripting API, and there has been no Steinberg staff response in the thread — [Forum: Any plans for a Cubase MCP Server?](https://forums.steinberg.net/t/any-plans-for-a-cubase-mcp-server/1024598)

### Inferences (not legal advice; every point needs a lawyer's confirmation)
- Pre-embedding the full manuals into a commercial vector store is reproduction of copyrighted documentation, so it most likely needs Steinberg's written permission. Lower-risk patterns, in order:
  1. Link out to steinberg.help topic URLs, with short attributed quotes.
  2. Use self-authored, fact-based summaries plus the command and feature catalog the assistant builds.
  3. Fetch topics live, per user query, for transient use.

  Option 3 still touches robots.txt (the `/api/khub/maps` endpoints are disallowed) and the website terms, which I could not read.
- Ask Steinberg directly (the developer contact, or reception@steinberg.de as listed on the VST guidelines) for a documentation-licensing or partner arrangement. The facts that Steinberg runs a factory-script vendor channel and publishes the MIDI Remote guide openly make an approach plausible.
- For naming, the VST guidelines' "X for VST" pattern suggests that Steinberg tolerates descriptive "for <mark>" use in plain text but not in company names or logos. By analogy, "<Product> for Cubase" in plain text, no Cubase logo, and an explicit "not affiliated with or endorsed by Steinberg" plus trademark attribution is the conservative default. Whether that analogy holds for Cubase, and in which jurisdictions, is for a lawyer.
- The steinberg.net robots.txt signals that Steinberg does not want AI bots on its forums and product pages, so automated monitoring of forum announcements should use the official RSS at low frequency and identify itself honestly. A lawyer should also review this.

### Gaps
- I found no terms-of-use page for steinberg.help; its pages sitemap lists only `/p/accessibility`.
- The Steinberg website "Legal Terms" page (o.steinberg.net) was blocked, and I found no steinberg.net trademarks page (`/trademarks/` returned 404).
- I found no public Steinberg partner program for software assistants or tools (as distinct from the VST/ASIO SDK licensing).
- The current Cubase 16 manual has no copyright or imprint topic in its TOC, so the current imprint wording is unverified.

## 5. Patterns from comparable products

### Takeaway
Third-party DAW assistants keep up with host changes in three ways: (a) a compatibility matrix keyed to the host's scripting-API version, with feature guards and fallbacks (NeoCP); (b) a version handshake between the assistant and its in-DAW script, degrading gracefully on mismatch (ableton-mcp); and (c) a static command catalog plus a user-driven escape hatch for new commands, with a self-test. First-party assistants (FL Studio Gopher) avoid the problem by shipping with the DAW and grounding on the vendor's own manual and knowledge base. I found little public detail on how MetaGrid, SoundFlow or Melosurf handle version updates.

### Cited Findings
- [Community] NeoCP (MIT) states its compatibility by API version:
  - "Cubase / Nuendo 12 (API 1.0): mezclador, transporte y comandos. No hay callbacks de inactividad; se usa un modo alternativo" (mixer, transport and commands; no idle callbacks, so a fallback mode is used).
  - "13.0+ (API 1.1): todo salvo DirectAccess" (everything except DirectAccess).
  - "13.0.50+ (API 1.2): DirectAccess".
  - "15.0.20+ (API 1.3): carga de plug-ins, tipos de parámetro y `canPerform`" (plug-in loading, parameter types and `canPerform`).

  It also provides `run_selftest`, which "comprueba cada función en tu Cubase y deshace los cambios que hace" (checks every function in your Cubase and undoes its changes). For Cubase 16 Pro's 16 sends, "el script detecta cuántos tiene el host" (the script detects how many the host has), and it adds new Cubase 16 commands via `bind_new_command` "sin esperar a una release" (without waiting for a release) — [NeoCP README](https://github.com/neox69/NeoCP)
- [Community] hedidjs/cubase-mcp controls Cubase through virtual MIDI and the Generic Remote on macOS. Its listing says manual work is still needed for importing MIDI files, adding VST instruments and detailed clip editing — [LobeHub listing](https://lobehub.com/mcp/hedidjs-cubase-mcp); repo [github.com/hedidjs/cubase-mcp](https://github.com/hedidjs/cubase-mcp)
- [Community] ableton-mcp: "The MCP server and Remote Script share a version handshake (`get_remote_script_info`). If they diverge, newer tools degrade gracefully until Live is restarted". The installer reads Live's `Library.cfg` to find the User Library, and the server "logs a warning when the loaded script version doesn't match what it expects" — [ableton-mcp README](https://github.com/ahujasid/ableton-mcp)
- [Press] FL Studio's Gopher (2025) was described as trained on the FL Studio manual and knowledge base, pulling only from public sources such as the FL Studio Manual and Knowledge Base — [AlternativeTo](https://alternativeto.net/news/2025/7/fl-studio-2025-introduces-gopher-an-ai-powered-assistant-for-answering-all-your-questions); [MusicRadar](https://www.musicradar.com/music-tech/fl-studio-2025-introduces-chatgpt-style-ai-assistant-that-offers-music-production-advice-and-helps-you-use-the-daw). In FL Studio 2026 (8 July 2026) it became agentic and can change projects — [MusicRadar](https://www.musicradar.com/music-tech/you-can-now-control-fl-studio-with-an-ai-chatbot-from-inside-the-daw); [RouteNote](https://routenote.com/blog/fl-studio-2026-gopher-ai-production-assistant/)
- [Research] DAWZY (REAPER) maps natural language to "precise, context-aware, reversible ReaScript actions", queries live session state and emits auditable edits. Fine-tuning an open model for ReaScript is described as future work — [arXiv 2512.03289](https://arxiv.org/abs/2512.03289v1)
- [Community] Studio Launcher (Cubase 15, macOS) reads key commands and the plug-in cache and executes through a MIDI Remote script — [Forum](https://forums.steinberg.net/t/command-palette-for-cubase-15-macos-only-built-on-midi-remote/1044256)
- [Community] MetaGrid Pro implemented a Cubase 12 MIDI Remote integration as a beta in early 2023 — [Forum: Metagrid now implementing Cubase Midi Remote](https://forums.steinberg.net/t/metagrid-now-implementing-cubase-midi-remote/829965). Metasystems' 2023 update notes urge users to back up before updating — [The Beat Community](https://thebeatcommunity.com/2023/02/20/metasystems-update-metagrid-pro-with-new-features-improvements/)
- [Unverified, search snippet only] A September 2024 SoundFlow forum thread reports that SoundFlow 5.7.8 labels its Cubase & Nuendo package "highly experimental", with stability problems under recent Cubase versions — [SoundFlow forum](https://forum.soundflow.org/-13537)

### Inferences
- The proven Cubase-specific pattern is: one MIDI Remote script that feature-detects (API version and method presence) and reports a capabilities object to the assistant at connect time, plus a self-test command run after every Cubase update.
- A first-party assistant's main edge is version lock-step. A third-party assistant approximates it by (a) reading the running host version at connect time and (b) loading the knowledge pack for that exact version.

### Gaps
- MetaGrid Pro, SoundFlow and Melosurf: I found no current public documentation of their update or compatibility process for Cubase 15/16. The SoundFlow and MetaGrid sites were not reachable or not found, and Melosurf returned no relevant results.

## 6. Design recommendations (synthesis)

### Takeaway
Build the pipeline around runtime truth plus versioned knowledge packs:
- **Runtime truth.** At connect time the MIDI Remote script reports host version, API features (method-presence checks) and available commands (`canPerform`). Local scanners read installed builds and preference files.
- **Versioned knowledge packs.** A capability manifest is keyed by `cubase_major.minor.patch` and edition, and a per-version command catalog and docs index point to steinberg.help topic URLs.
- **Automated monitoring.** A watcher polls the release-notes JSON, forum RSS, the steinberg.help metadata and the MIDI Remote versions page. An LLM drafts diffs and a human approves them, then tests run on a 30-day trial or beta install before release.

### Cited Findings (facts the recommendations rest on)
- Steinberg's own compatibility guidance: "always check for the availability of specific features… Use conditional statements or feature detection mechanisms", and "Implement fallback mechanisms". All 1.3 features "should be guarded when your script must run on Cubase/Nuendo versions that only provide API 1.2 or older" — [MIDI Remote API versions](https://steinbergmedia.github.io/midiremote_api_doc/versions/); [New in v1.3](https://steinbergmedia.github.io/midiremote_api_doc/new_in_v1.3)
- Runtime signals available: `mDefaults.mAppVersion.getVersionString()` (1.2+) — [New in v1.2](https://steinbergmedia.github.io/midiremote_api_doc/new_in_v1.2); `canPerform`, `getObjectTypeName`, `mPluginManager` and platform filters (1.3) — [New in v1.3](https://steinbergmedia.github.io/midiremote_api_doc/new_in_v1.3)
- Test installs: "Try Cubase 16 free for 30 Days… Explore all music production features", no credit card required, installable alongside an existing version, delivered through the Steinberg Download Assistant — [Cubase trial](https://www.steinberg.net/cubase/trial/). There is also a separate AI/LE trial page — [steinberg.net sitemap](https://www.steinberg.net/sitemap.xml)
- Pre-release access through the NDA-bound Cubase Beta Program — [Forum](https://forums.steinberg.net/t/join-the-cubase-beta-program-help-shape-the-future-of-cubase/981945)
- Manuals are revised ahead of launch and republished for maintenance releases. Cubase 16 maps carry revision dates of 2026-05-27 (Help) and 2026-09-17 (Plug-in Reference) and were published on 2026-11-04; the 15.0 Help moved to version 15.0.30 (revised 2026-07-10) — [steinberg.help maps API](https://www.steinberg.help/api/khub/maps)
- Regressions are common right after feature updates (15.0.21 fixed issues introduced by 15.0.20) — [Cubase 15 Release Notes](https://www.steinberg.net/cubase/release-notes/15/)
- UI paths change between majors (Key Commands moved into Settings in 16; menu placement differs between Windows and macOS in 15) — [Cubase 15 Release Notes](https://www.steinberg.net/cubase/release-notes/15/); [Cubase Pro 16 Key Commands page](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/settings_dialog/settings_dialog_key_commands_page_r.html)
- Cubase 16 itself now has context-sensitive Quick Help that "will be expanded to additional areas of the user interface in future program versions". This is both a first-party overlap risk and a sign of how fast UI help content changes — [Cubase Pro 16: Quick Help](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/project_window/project_window_quick_help_r.html)

### Inferences (recommendations)
1. **Connect-time capability handshake.** The bundled MIDI Remote script sends a JSON capabilities report to the assistant:
   - `getVersionString()` if present, otherwise "≤13.0.4x";
   - an API level inferred from method presence (`mTouchState` means 1.1, `makeDirectAccess` 1.2, `canPerform` or `mPluginManager` 1.3);
   - the platform;
   - the number of sends and other probed limits;
   - a `canPerform` sweep over the command catalog.

   The assistant answers only with features in the intersection of this report and the knowledge pack (a NeoCP/ableton-mcp style handshake).
2. **Versioned capability manifest.** Store a record per `(product, major, minor, patch, edition, platform)` with:
   - `features[]` (with `introduced_in`, `edition_scope`, `doc_url`);
   - `commands[]` (category, name, `added_in`, `removed_in`, default key);
   - `ui_paths{}` (e.g. Key Commands: "Edit > Key Commands" up to 15 on Windows, "Edit > Settings > Key Commands" in 16);
   - `api_level`;
   - `pref_files{}` (file name, schema version).

   Version the manifest and ship it separately from the app binary, as Steinberg now does for factory scripts.
3. **Monitoring jobs (daily):**
   - (a) fetch `/cubase/release-notes/<current>/` and `/<previous>/`, extract `__INITIAL_STATE__`, split by `h2`, hash each version block, and alert on any new or changed block;
   - (b) forum Announcements RSS plus `/tag/cubase-<N>.rss`;
   - (c) the steinberg.help `version` / `lastPublication` fields for the Cubase Pro, Artist and Elements maps. This means checking robots.txt and terms first, or asking Steinberg for permission;
   - (d) diff the MIDI Remote `versions`, `new_in_v1.x` and `commandbindings` pages;
   - (e) an annual calendar alert from 1 October for the grace-period announcement and major launch.
4. **LLM-assisted diffing with human review:**
   - the LLM turns each new release-notes block into proposed manifest deltas (feature added or changed, new key command, UI path change, edition scope, known issue), each citing the source sentence;
   - a human reviewer approves the deltas;
   - every delta carries the source URL and an "evidence" quote;
   - conflicting dates are flagged, not auto-resolved.
5. **Regression testing:**
   - keep a Windows test rig (and ideally Windows on Arm) with the previous and current major side by side;
   - on each release, install the trial or update through the Download Assistant;
   - run the script self-test (every binding, `canPerform` sweep, DirectAccess probes);
   - re-export Key Command Assignments and diff the shipped XML;
   - verify the preference-file parsers against a fresh profile and a migrated one;
   - apply to the Cubase Beta Program for pre-release builds, keeping in mind that NDA terms may limit how beta findings can be used before launch.
6. **Local scanners are read-only and exit-aware.** Parse `Key Commands.xml`, `Defaults.xml`, `VstPlugInfo.xml`, `PluginManager.xml` and `RAMPresets.xml` only when Cubase is not running, or label the results "as of last Cubase exit". Never write to the preferences folder while Cubase is running.
7. **Documentation strategy pending legal review.** Index self-authored summaries and the catalog, and deep-link to `steinberg.help/r/<edition>/<ver>/<lang>/...` topic URLs. Resolve the user's edition, version and language to the right manual URL. Fall back to English for Cubase 16, which was English-only as of 28 Nov 2026.

### Gaps
- No Steinberg-provided compatibility or test program for third-party software assistants was found. Beyond the trial (30 days) and the NDA beta, I found nothing on NFR licenses for developers.
- No information on whether Steinberg's upcoming usage-data collection or the Cubase 16 Settings redesign changes any local files an assistant might read.

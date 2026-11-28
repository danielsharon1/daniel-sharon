# Steinberg Cubase MIDI Remote API (v1.0 to v1.3, Cubase 12 to 16): what a bridge script can and cannot do

Legend used throughout: **[A]** documented by Steinberg (docs site, API reference, bundled typings, staff posts). **[B]** shown in working community code (public GitHub repos with live-validation notes). **[C]** forum claim or unverified report. Version tags such as "(API ≥1.2)" give the minimum API version. Research date: 2026-11-28. Every plugin name, track name and forum text below is quoted as data only.

## 1. Full object model (mHostAccess, mixer, channel values, inserts/sends, plugin banks, DirectAccess, PluginManager, detection)

### Takeaway
The API has two layers. The first is a high-level binding layer (API 1.0+): surface values bound to fixed host values. It covers transport, selected track, mixer bank windows, Control Room, quick controls, channel EQ/pre/strip, sends, insert viewers and the value under the mouse. The second is DirectAccess (API ≥1.2). This is an object/parameter tree that can be enumerated and written by `objectID` plus `parameterTag`. It can reach every mixer channel and its parameters, and from API 1.3 it can load plugins into slots through `mPluginManager.trySetSlotPlugin`. Host values cannot be written directly. A write goes through a bound surface value (`setProcessValue`) or a DirectAccess parameter setter.

### Cited Findings
**Entry points and script skeleton [A]**
- `var midiremote_api = require('midiremote_api_v1')`, then `midiremote_api.makeDeviceDriver(vendorName, deviceName, createdBy)` returns a `DeviceDriver`. `midiremote_api.mDefaults` is a `HostDefaults` — [API Reference](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference)
- `HostDefaults` methods: `getAppName()`, `getNumberOfInsertEffectSlots()`, `getNumberOfStripEffectSlots()`, `getNumberOfSendSlots()`, `getNumberOfQuickControls()`, `getMaxControlRoomTalkbackChannels()`, `getMaxControlRoomExternalInputChannels()`, `getMaxControlRoomCueChannels()`, `getMaxControlRoomPhonesChannels()`, `getMaxControlRoomMonitorChannels()`, `getMaxGainFactor()`. Property `mAppVersion.getVersionString()` (API ≥1.2) — [API Reference](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference); [New in v1.2](https://steinbergmedia.github.io/midiremote_api_doc/new_in_v1.2)
- `DeviceDriver` has `mPorts`, `mSurface`, `mMapping` (FactoryMapping), `mAction` (`mPrevPage`/`mNextPage`/`mResetPage`), `mOnActivate(activeDevice)`, `mOnDeactivate(activeDevice)` and `mOnIdle(activeDevice)` (API ≥1.1). Its methods are `makeDetectionUnit()`, `setInitialSysexFile(fileName, delayMs)` and `setUserGuide(fileName)` — [API Reference](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference)
- Scripts are built from three blocks: Driver Setup (ports and detection), Surface Layout (surface elements bound to MIDI) and Host Mapping (pages) — [Introduction](https://steinbergmedia.github.io/midiremote_api_doc/)
- Local modules are supported. The official Real World Device example uses `var helper = require('./helper')` — [Real World Device example](https://steinbergmedia.github.io/midiremote_api_doc/examples/realworlddevice)

**Surface layer [A]**
- `mSurface.makeKnob/makeFader/makeButton/makePushEncoder/makeModWheel/makePitchBend/makeTriggerPad/makePadXY/makeJoyStickXY/makeLamp/makeBlindPanel(x,y,w,h)`, `makePianoKeys(x,y,w,h,firstKey,lastKey)`, `makeLabelField(...)`, `makeControlLayerZone(name)` and `makeCustomValueVariable(name)`. A custom value variable is an invisible `SurfaceValue`, and it is the usual building block for a software bridge — [API Reference](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference)
- `SurfaceElementValue` / `SurfaceCustomValueVariable` members:
  - Callbacks: `mOnProcessValueChange(activeDevice, value, diff)`, `mOnDisplayValueChange(activeDevice, value, units)`, `mOnTitleChange(activeDevice, objectTitle, valueTitle)`, `mOnColorChange(activeDevice, r,g,b,a,isActive)`.
  - `mTouchState` (API ≥1.1).
  - Methods: `setProcessValue(activeDevice, value)`, `getProcessValue(activeDevice)`, and `setDisplayValue` / `getDisplayValue` (API 1.3).
  - Source: [API Reference](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference); [New in v1.3](https://steinbergmedia.github.io/midiremote_api_doc/new_in_v1.3)
- MIDI binding: `mMidiBinding.setInputPort(p).setOutputPort(p).setIsConsuming(bool)`, then one of `bindToNote(ch,pitch)`, `bindToControlChange(ch,cc)` (`setTypeAbsolute/RelativeSignedBit/RelativeBinaryOffset/RelativeTwosComplement`, `setValueRange(min,max)`), `bindToControlChange14Bit`, `bindToControlChange14BitNRPN`, `bindToPitchBend(ch)` or `bindToChannelPressure(ch)` — [API Reference](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference)

**Mapping pages and bindings [A]**
- `mMapping.makePage(name)` returns a `FactoryMappingPage` with:
  - Properties: `mHostAccess`, `mOnActivate/mOnDeactivate(activeDevice, activeMapping)`, `mOnIdle(activeDevice, activeMapping)` (API ≥1.1), `mCustom` (HostObjectUndefined, whose `makeHostValueVariable(name)` gives custom host values) and `mAction.mActivate`.
  - Binding methods: `makeValueBinding(surfaceValue, hostValue)`, `makeCommandBinding(surfaceValue, commandCategory, commandName)`, `makeActionBinding(surfaceValue, hostAction)`.
  - Other methods: `makeSubPageArea(name)`, `setLabelFieldText/HostObject/SubPageArea`.
  - Source: [API Reference](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference)
- `ValueBinding` has `setTypeDefault()`, `setTypeToggle()`, `setValueTakeOverModeJump()`, `setValueTakeOverModePickup()`, `setValueTakeOverModeScaled()`, `setSubPage(subPage)`, `filterByValue(v)`, `filterByValueRange(a,b)`, `mapToValue(v)`, `mapToValueRange(a,b)` and `mOnValueChange(activeDevice, activeMapping, currValue, valueDiff)`.
- `CommandBinding` and `ActionBinding` also have `makeRepeating(delaySeconds, rateHz)`. `CommandBinding.canPerform(activeMapping)` is API 1.3.
- `SubPageArea.makeSubPage(name)` returns a `SubPage`, which has `mOnActivate/mOnDeactivate` and `mAction.mActivate`. `SubPageArea.mAction` has `mPrev/mNext/mReset`.
- Source for the three items above: [API Reference](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference)
- `HostAction` subclasses (bank, viewer, track-selection, subpage and page actions) expose `trigger(activeMapping)`. A script can fire them directly without a binding — [API Reference](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference)

**HostAccess tree (`page.mHostAccess`) [A]** — source for every item in this group: [API Reference](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference)
- Properties: `mTransport`, `mMixConsole`, `mControlRoom`, `mTrackSelection`, `mMouseCursor`, `mFocusedQuickControls`. Method: `makeDirectAccess(hostObject)` (API ≥1.2). Every `HostObject` has `getRuntimeID(activeMapping)`, `mOnTitleChange(activeDevice, activeMapping, title)` and `mOnColorChange(...)`.
- `mTransport.mValue` (TransportValues): `mStart`, `mStop`, `mRecord`, `mRewind`, `mForward`, `mCycleActive`, `mMetronomeActive`, `mMetronomeClickLevel`.
- `mTransport.mTimeDisplay`: `mPrimary` / `mSecondary`, each with `mTransportLocator`, `mCycleLocatorLeft` and `mCycleLocatorRight` (TransportTime). TransportTime has `mOnChange(activeDevice, activeMapping, time, format)` and `setTime(activeMapping, timeString)`. TimeDisplay also has `mOnChangeTempoBPM(activeDevice, activeMapping, tempoBPM)` and `setTempoBPM(activeMapping, tempoBPM)`.
- `mMixConsole.makeMixerBankZone(name)` returns a `MixerBankZone`, which has:
  - Include filters: `includeAudioChannels/InstrumentChannels/SamplerChannels/MIDIChannels/FXChannels/GroupChannels/VCAChannels/InputChannels/OutputChannels/WindowZoneMainChannels/WindowZoneLeftChannels/WindowZoneRightChannels()`, plus the matching `exclude...()` methods.
  - `setFollowVisibility(bool)` and `makeMixerBankChannel()`.
  - `mAction`: `mPrevBank`, `mNextBank`, `mShiftLeft`, `mShiftRight`, `mResetBank`.
- `MixerBankChannel` and `SelectedTrackChannel` (`mTrackSelection.mMixerChannel`) share `mValue`, `mPreFilter`, `mChannelEQ`, `mInsertAndStripEffects`, `mSends`, `mCueSends`, `mQuickControls` and `mInstrumentPluginSlot`, plus `getUniqueIDString(activeMapping)`. `mTrackSelection.mAction` has `mPrevTrack` and `mNextTrack`.
- `MixerChannelValues`: `mVolume`, `mPan`, `mMute`, `mSolo`, `mMonitorEnable`, `mRecordEnable`, `mEditorOpen`, `mInstrumentOpen`, `mSelected`, `mVUMeter`, `mVUMeterMax`, `mVUMeterClip`, `mVUMeterPeak`, `getVUChannelMeterByChannelIndex(i)`, `getVUMeterMaxByChannelIndex(i)`.
- `PreFilter`: `mBypass`, `mGain`, `mPhaseSwitch`, `mHighCutOn/Freq/Slope`, `mLowCutOn/Freq/Slope`. `ChannelEQ`: `mBand1..mBand4`, each with `mGain`, `mFreq`, `mQ`, `mOn`, `mFilterType`.
- Sends: `mSends.getByIndex(i)` returns a `SendSlot` with `mOn`, `mPrePost` and `mLevel`. There is no destination member. Cue sends: `mCueSends` gives `ControlRoomCueSendSlot` with `mOn`, `mPrePost`, `mLevel` and `mPan`, plus `mBypass` on the folder.
- `mInsertAndStripEffects.makeInsertEffectViewer(name)` returns a `HostInsertEffectViewer`. It has filters `includeEmptySlotsOnly()`, `excludeEmptySlots()`, `followPluginWindowInFocus()` and `accessSlotAtIndex(i)`, and `mAction` with `mPrev/mNext/mReset`. It also has `mOn`, `mBypass`, `mEdit`, `mAutomationRead`, `mAutomationWrite`, `mParameterBankZone` and `mOnChangePluginIdentity(activeDevice, activeMapping, pluginName, pluginVendor, pluginVersion, formatVersion)`.
- Strip effects: `mInsertAndStripEffects.mStripEffects` has `mGate`, `mCompressor`, `mLimiter`, `mSaturator` and `mTools`, each with the same plugin members. `mInstrumentPluginSlot` has the same members too.
- `HostPluginParameterBankZone` has `makeParameterValue()`, `setWrapAround(bool)` and `mAction.mPrevBank/mNextBank/mResetBank`.
- `mQuickControls` and `mFocusedQuickControls` both have `getByIndex(i)` and `getSize()`. `mFocusedQuickControls` adds `mFocusLockedValue`.
- `mMouseCursor` has `mValueUnderMouse` and `mValueLocked`.
- `mControlRoom`: `mMainChannel` with `mLevelValue`, `mMuteValue`, `mDimActiveValue`, `mMetronomeClickActiveValue/LevelValue/PanValue`, `mReferenceLevelEnabledValue`, `mListen*`, `mSelectSource*` and `getSelectSourceCueValueByIndex(i)`. Also `mTalkbackActiveValue`, `mReferenceLevelValue`, `mSelectNextDownmixPresetValue`, the `get{Cue,Phones,ExternalInput,Talkback,Monitor}ChannelByIndex(i)` methods and `getMax*Channels()`.
- **Every `HostValue` exposes only `increment(activeMapping)`, `decrement(activeMapping)` and the callbacks `mOnProcessValueChange(activeDevice, activeMapping, value)`, `mOnDisplayValueChange(..., value, units)` and `mOnTitleChange(..., objectTitle, valueTitle)`.** There is no `setProcessValue` on host values. Writes go through a bound surface value or through DirectAccess — [API Reference](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference); [typings midiremote_api_v1.d.ts](https://github.com/steinbergmedia/midiremote_api_doc/blob/main/generated-ide-assets/v1/midiremote_api_v1.d.ts)
- `ActiveDevice.setState(key, val)` and `getState(key)` are string key/value storage per active device — [API Reference](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference)

**DirectAccess (API ≥1.2, extended in 1.3) [A]**
- Create it with `page.mHostAccess.makeDirectAccess(hostObject)`. Lifecycle: call `da.activate(activeMapping)` in `page.mOnActivate` and `da.deactivate(activeMapping)` in `page.mOnDeactivate`. `da.update(activeMapping)` also exists — [DirectAccess](https://steinbergmedia.github.io/midiremote_api_doc/advanced-topics/direct-access); [API Reference](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference)
- Traversal: `getBaseObjectID(am)`, `getNumberOfChildObjects(am, parentID)`, `getChildObjectID(am, parentID, i)`.
- Metadata: `getObjectUniqueName`, `getObjectTypeName` (API 1.3), `getObjectUniqueIDString`, `getObjectTitle`, `getObjectColor`.
- Parameters: `getNumberOfParameters(am, objID)`, `getParameterTagByIndex(am, objID, i)`, `getParameterTitle(am, objID, tag, maxLength)`, `get/setParameterProcessValue`, `getParameterDefaultProcessValue`, `get/setParameterDisplayValue`, `getParameterDefaultDisplayValue`, `getParameterDisplayUnits`, `get/setParameterEditLockState`. API 1.3 adds `getParameterProcessValueType`, `isParameterAutomatable`, `convertParameterProcessValueToPlain` and `convertParameterPlainToProcessValue`.
- Mixer helpers (API 1.2): `isMixerChannelVisible`, `getMixerChannelIndex`, `getMixerChannelZone`.
- Callbacks: `mOnObjectChange(activeDevice, activeMapping, objectID)`, `mOnObjectWillBeRemoved(...)`, `mOnParameterChange(..., objectID, parameterTag)`.
- Source for the four items above: [API Reference](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference); [DirectAccess](https://steinbergmedia.github.io/midiremote_api_doc/advanced-topics/direct-access)
- **PluginManager (API 1.3)**, at `da.mPluginManager`:
  - `getNumberOfPluginCollections(am, pluginSlotObjectID)`
  - `getPluginCollectionByIndex(am, slotID, index)` returns `{mName, mEntries[]}`
  - `getIndexOfDefaultPluginCollection(am, slotID)`
  - `getIndexOfActivePluginCollection(am, slotID)`
  - **`trySetSlotPlugin(activeMapping, pluginSlotObjectID:number, pluginTypeUID:string, dontAskDiscard:boolean): boolean`**
  - `resetSlotPlugin(activeMapping, pluginSlotObjectID)`
  - Entry fields: `mPluginName`, `mPluginVendor`, `mPluginVersion`, `mFormatVersion`, `mSubCategories`, `mPluginUID`, `mCollectionPath`.
  - Source: [typings](https://github.com/steinbergmedia/midiremote_api_doc/blob/main/generated-ide-assets/v1/midiremote_api_v1.d.ts); [New in v1.3](https://steinbergmedia.github.io/midiremote_api_doc/new_in_v1.3)

**Device detection [A]**
- `driver.makeDetectionUnit()` provides two methods:
  - `.detectPortPair(in, out)` takes `expectInputNameEquals/Contains/StartsWith/EndsWith`, the matching `expectOutputName...` methods and `expectSysexIdentityResponse(manufacturerID, deviceFamily, modelNumber)`.
  - `.detectSingleInput(in)` takes the input-name matchers.
  - API 1.3 adds `detectionUnit.mPlatformFilter.expectPlatformMacOS()`, `expectPlatformNotMacOS()`, `expectPlatformWindows()` and `expectPlatformNotWindows()`.
  - Source: [Device Detection](https://steinbergmedia.github.io/midiremote_api_doc/api-details/detection-unit); [API Reference](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference)

**What DirectAccess reaches in practice [B]/[C]**
- `makeDirectAccess(mixerBankZone)` gives a base object titled "VST Mixer". Its children are the current mixer channels in mixer order, capped at 256 by that bridge's design. A loaded plugin appears as the slot's child object with unique name `<class UID>-<instance>`. The child with unique name `Inserts` holds one child per insert slot. Live-validated on Cubase 15.0.10 and 15.0.30 [B] — [cubase-complete-mcp architecture.md](https://github.com/muhwagwa0112/cubase-complete-mcp/blob/main/docs/architecture.md); [MidiRemoteDriverGenerator.cs](https://github.com/muhwagwa0112/cubase-complete-mcp/blob/main/src/CubaseCompleteMcp.Core/MidiRemoteDriverGenerator.cs)
- DirectAccess parameter tags observed on Cubase 16.0.5 mixer channels:
  - name 1024 (text), volume 1025, pan 1026 (audio pan is on the `Panner` child, tag 4201), mute 1027, solo 1028.
  - selected 4000, monitor 4001, recordEnable 4002, automationWrite 4013, automationRead 4014.
  - midiChannel 4006 and freeze 4113.
  - input/output: tags 4101/4102 on one class of channel and 4007/4008 on the other. Per the source notes, audio-type and MIDI channels use different tags here.
  - midiChannel, input, output and freeze are read-only in that bridge.
  - Folder, marker, chord, video and ruler tracks do not appear, and Cubase can list the last channel twice [B] — [Asakitan/CubaseMCP remote/controller.js](https://github.com/Asakitan/CubaseMCP/blob/main/remote/controller.js); [song-tools-30.md](https://github.com/Asakitan/CubaseMCP/blob/main/docs/song-tools-30.md)
- Transport DirectAccess object on Cubase 16.0.5. The tag titles are non-localized identifiers:
  - start 4015, stop 4016, record 4019, punchIn 4020, punchOut 4021, cycle 4022.
  - time 4023, timeFormat 4025, signature 4027, cycleLeft 4030, cycleRight 4031.
  - metronomeOn 4099, precountOn 4100.
  - Actions: returnToZero 1, gotoEnd 2, next/prev marker 3/4, stepBar/stepBackBar 5/6.
  - Source [B]: [controller.js](https://github.com/Asakitan/CubaseMCP/blob/main/remote/controller.js)
- Example write: `da.setParameterProcessValue(activeMapping, channelObjID, 1025, normalizedVolume)`. Invalid objectIDs, tags or values are silently ignored, with no error returned [C, m.c] — [Scrub and Shuttle thread](https://forums.steinberg.net/t/scrub-and-shuttle-using-midi-remote/1038226)
- Undocumented structure reported by m.c: the insert-slots container sits at child index 3 and the instrument slot at index 9 of a channel. m.c also advises calling `getObjectTypeName` before touching a node [C] — [trySetSlotPlugin thread](https://forums.steinberg.net/t/trysetslotplugin-how-to-load-a-plugin-into-an-insert-slot-via-midi-remote-api-1-3/1034211)
- `makeDirectAccess(page.mHostAccess.mControlRoom)` "connects to VST Mixer instead". `mControlRoom.mMainChannel` works but exposes only 11 parameters. Control Room level and phones level were not found in DirectAccess as of Sept 2026 [C] — [Control Room DA thread](https://forums.steinberg.net/t/control-room-direct-access-midi-remote-parameters-missing/1040598)
- Drum Machine layer parameters (for example `CLAP.L2.Amp.Level`) are only enumerated after automation has been created for them [C, Cubase 16 Pro] — [DirectAccess Drum Machine thread](https://forums.steinberg.net/t/directaccess-api-dynamic-pad-layer-mapping-possible/1047164)
- A full-graph traversal on Cubase 15 hit repeated edges ("cycle_detected"). The DirectAccess graph is not a strict tree, so traversals need visited-sets [B] — [ieee0824 track-api-host-spike.md](https://github.com/ieee0824/cubase_mcp/blob/main/docs/track-api-host-spike.md)

### Inferences
- For an AI bridge, DirectAccess on a `MixerBankZone` (all channel types included) is the practical way to get a full, enumerable mixer model: names, volume, pan, mute, solo, rec, monitor and automation flags by tag. High-level bindings are better for low-latency push feedback on a fixed set (selected track, transport).
- Tag numbers are observations on specific builds, not a documented contract. A bridge should rediscover tags by `getParameterTitle` at activation and refuse to write when the title does not match, as Asakitan does.

### Gaps
- Steinberg publishes no schema of DirectAccess object types, child ordering or parameter tags. Everything structural is community-observed.
- The docs do not say whether `ActiveDevice.setState` persists across sessions or projects.

## 2. Commands: makeCommandBinding / makeActionBinding / makeValueBinding, pages and subpages; macros, Logical Editor, PLE and track presets

### Takeaway
`makeCommandBinding(surfaceValue, category, name)` uses the internal Key Commands identifiers from `Key Commands.xml`, not the display names. Steinberg's official list on the Command Bindings page has 1,454 commands in 66 categories, last titled for Cubase/Nuendo 13. User-defined entries also bind with the same call [B/C]:
- `'Macro', '<macro name>'`
- `'Process Project Logical Editor', '<PLE preset>'`
- `'Process Logical Preset', '<LE preset>'`
- `'Process Plug-in', '<plug-in>'`

Track presets can only be opened or browsed (`'AddTrack','From Track Presets'`, `'Preset','Track Preset: ...'`). Commands give no return value. API 1.3 adds `canPerform`.

### Cited Findings
- Official call pattern: `page.makeCommandBinding(button1.mSurfaceValue, 'Edit', 'Undo')`. The doc page lists "Commands in Cubase / Nuendo 13" in three tabs: All, New, and Removed after Cubase/Nuendo 12. Clicking an entry copies the snippet. [A] — [Command Bindings](https://steinbergmedia.github.io/midiremote_api_doc/examples/commandbindings)
- Parsing that page's HTML gives 1,454 snippet pairs in 66 categories on the "All" tab and 73 entries on the "New" tab. Snippets use internal IDs that differ from the labels: label "Add Track..." gives `'AddTrack', 'OpenDialog'`, and label "Using Track Preset..." gives `'AddTrack', 'From Track Presets'`. Relevant entries:
  - `'Edit','Apply Project Logical Preset'` (label "Apply Preset...") and `'Edit','Project Logical Editor'` ("Setup...").
  - `'MIDI','Apply Logical Preset'` and `'MIDI','Logical Editor'`.
  - `'Preset','Track Preset: Next/Previous/Open Browser'`.
  - `'Devices','Plug-in Manager'` and `'Direct Offline Processing','Add Plug-in'`.
  - No per-macro or per-preset entries are listed.
  - Source [A, parsed]: [Command Bindings](https://steinbergmedia.github.io/midiremote_api_doc/examples/commandbindings)
- A Steinberg employee (Jochen Trappe) in 2023 pointed developers to the snippet list in the programmer's guide, after m.c found `'Transport','Return to Zero'` works where the Key Commands display name "Go to Project Start" fails [A/C] — [Command names thread](https://forums.steinberg.net/t/command-names-in-midi-remote-scripts/826737)
- A systematic test on API 1.3 in Sept 2026 first claimed 594 of 1,454 commands fail. After switching to `Key Commands.xml` names, the final count was 1,337 assignable commands across 60 categories, of which only 15 fail to bind. Score Editor commands are the largest gap. Macros, PLE presets and LE presets "bind reliably at 100%". `'Add Track','Instrument'` fails and `'AddTrack','Instrument'` works [C, detailed] — [594/1454 thread](https://forums.steinberg.net/t/midi-remote-1-3-594-1454-native-commands-dont-bind-via-makecommandbinding/1040698)
- Generated production bindings (Cubase 15, generated from the user's `Key Commands.xml`, 1,559 commands) use these categories [B]:
  - `'Macro', '<name>'`
  - `'Process Project Logical Editor', '<preset>'` (119 entries)
  - `'Process Logical Preset', '<preset>'` (113)
  - `'Process Plug-in', ...` (305)
  - `'Preferences', '<toggle>'` (140)
  - `'Score Editor'`, `'AddTrack','Drum'`, `'Stem Separation'`
  - Source: [yoka-cubase-mcp ki_studio_command_remote.js](https://github.com/yokadeeds-dev/yoka-cubase-mcp/blob/main/runtime/midi_remote/ki_studio_command_remote.js)
- PLE binding example: `page.makeCommandBinding(b1.mSurfaceValue, 'Process Project Logical Editor', 'PresetA')`. One custom CC variable can fan out to thousands of commands. Its `mOnProcessValueChange` calls `buttonN.mSurfaceValue.setProcessValue(activeDevice, 1)` on surface values that have no MIDI binding and are bound to commands. With 14-bit, more than 16,000 commands are addressable [C, m.c code] — [How many MIDI messages thread](https://forums.steinberg.net/t/how-many-possible-midi-message-in-the-custom-api-remote-script/1033710)
- Commands are triggered as a press then a release on the next idle tick: the bridge sets value 1, then sets 0 inside `page.mOnIdle` [B] — [cubase-complete-mcp generator](https://github.com/muhwagwa0112/cubase-complete-mcp/blob/main/src/CubaseCompleteMcp.Core/MidiRemoteDriverGenerator.cs); [Asakitan binding-root-cause-30.md](https://github.com/Asakitan/CubaseMCP/blob/main/docs/binding-root-cause-30.md)
- `canPerform(activeMapping)` (API 1.3) reports whether a command is currently performable, for example `commandBinding.canPerform(activeMapping)` for `'Transport','Start'` [A] — [New in v1.3](https://steinbergmedia.github.io/midiremote_api_doc/new_in_v1.3)
- There is no API to enumerate or trigger arbitrary Key Commands at runtime ("No.", m.c). Every command must be pre-bound in the script. "Commander" UIs ship the list baked into JS [C] — [Key Commands sub-categories thread](https://forums.steinberg.net/t/accessing-key-commands-sub-categories-in-midi-remote-api-1-3/1035376)
- A bound command or macro reports no title. `objectTitle` is blank, so names must be hard-coded. Cubase stores user mappings in JSON under `...\MIDI Remote\User Settings` (globalMappings), and scripts cannot import JSON [C] — [Macro name thread](https://forums.steinberg.net/t/can-i-get-the-name-of-a-macro-from-midi-remote/873444)
- One report (Nuendo 12, 2023) says a Project Logical Editor preset with pre-process commands worked from a keystroke but not from a MIDI Remote button [C] — [PLE pre-process thread](https://forums.steinberg.net/t/project-logical-editor-pre-process-commands-midi-remote-controller/867928)
- Value bindings need care when driven from software. Several AI bridges call `.setValueTakeOverModeJump()` on value bindings that a custom variable drives (for example takezou621's ClaudeCode_MCP_Bridge.js and Asakitan's diagnostic controllers) [B] — [Asakitan control-binding-25.md](https://github.com/Asakitan/CubaseMCP/blob/main/docs/control-binding-25.md)
- Official subpage pattern: `page.makeSubPageArea('Knobs')` with `makeValueBinding(knob, channel.mValue.mVolume).setSubPage(subPageVolume)` [A] — [Real World Device](https://steinbergmedia.github.io/midiremote_api_doc/examples/realworlddevice)

### Inferences
- The command catalog for an AI assistant should be generated from the user's own `Key Commands.xml` (internal names plus user macros and presets), not from the docs page. Generating it from the docs page caused the "40% fail" error.
- "Create track with parameters" can be approximated in two ways: a fixed PLE or macro library created in advance, or command, dialog and UI automation (see section 5).

### Gaps
- Steinberg publishes no current (Cubase 15/16) machine-readable command list, and no documentation of the `Macro`, `Process Project Logical Editor` and `Process Logical Preset` categories. These are community-verified only.

## 3. Reading state back: callbacks, names, plugin names, values; enumeration beyond bank windows

### Takeaway
High-level bindings push state through callbacks only on bound values:
- `mOnTitleChange` gives track or plugin titles.
- `mOnDisplayValueChange` gives formatted values.
- `mOnProcessValueChange` gives normalized values.
- `mOnColorChange` gives track colors.
- `mOnChangePluginIdentity` gives plugin name, vendor and version.

Before DirectAccess, enumeration was limited to bank-zone windows plus the selected track. With DirectAccess (API ≥1.2, from Cubase 13.0.50 or later) a script can enumerate all mixer channels and read any exposed parameter on demand. Parts, events, markers by name, expression maps and the Key Command state of many toggles are not readable.

### Cited Findings
- Selected track name: `page.mHostAccess.mTrackSelection.mOnTitleChange = function(activeDevice, activeMapping, title){...}` [C, m.c] — [Selected track name thread](https://forums.steinberg.net/t/expose-the-selected-track-name-somewhere/1032866)
- Display text pattern from the official example: `fader.mSurfaceValue.mOnDisplayValueChange = function(ctx, value, units){ midiOutput.sendMidi(ctx, ...) }` and `mOnTitleChange(ctx, objectTitle, valueTitle)` [A] — [Real World Device](https://steinbergmedia.github.io/midiremote_api_doc/examples/realworlddevice)
- Plugin identity callback: `mOnChangePluginIdentity(activeDevice, activeMapping, pluginName, pluginVendor, pluginVersion, formatVersion)` on instrument, strip and insert-viewer objects [A] — [API Reference](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference)
- Tempo is read by `mTimeDisplay.mOnChangeTempoBPM` and written by `setTempoBPM`. Position and locators are read through `TransportTime.mOnChange(..., time, format)` and written through `setTime(activeMapping, timeString)` [A] — [API Reference](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference). The position string follows the display format, so m.c suggests pinning `mSecondary` to bars+beats [C] — [Song position thread](https://forums.steinberg.net/t/midi-remote-api-get-set-song-position-and-get-feetback-for-recording-modes/1031813)
- With the high-level API, the bank is a sliding window of N `makeMixerBankChannel()` slots with no total-count, offset or end getter. The Cubase 13.0.30 (API 1.1) typings lack `getUniqueIDString` and `makeDirectAccess`; the Cubase 15.0.30 typings have both [B, static check of installed typings] — [ieee0824 track-api-host-spike.md](https://github.com/ieee0824/cubase_mcp/blob/main/docs/track-api-host-spike.md)
- With DirectAccess, the track list comes from the children of "VST Mixer", each with a unique ID string and object ID. The selected track is matched from a separate `selected_track` DirectAccess root. Unique IDs are session-scoped only, and the same string reappears after a restart. Cubase re-activates the driver when the active project changes [B, live 15.0.10/15.0.30] — [cubase-complete-mcp architecture.md](https://github.com/muhwagwa0112/cubase-complete-mcp/blob/main/docs/architecture.md); [handoff-20260928.md](https://github.com/muhwagwa0112/cubase-complete-mcp/blob/main/docs/handoff-20260928.md)
- Plugin catalog read (API 1.3): `getPluginCollectionByIndex` for a slot lists installed plugins with class UID, name, vendor, version and subcategories [B, live 15.0.30] — [capability-matrix.md](https://github.com/muhwagwa0112/cubase-complete-mcp/blob/main/docs/capability-matrix.md). New plugins appear in the "Default" collection automatically [C, m.c] — [HTML demo thread](https://forums.steinberg.net/t/an-html-based-midi-remote-demonstrating-additions-in-mr-api-1-3/1029450)
- MIDI Remote "cannot read parts or events". The cubase-complete-mcp bridge verifies MIDI import by running "File > Write MIDI File to Project Folder" and comparing the SMF [B] — [architecture.md](https://github.com/muhwagwa0112/cubase-complete-mcp/blob/main/docs/architecture.md)
- No expression-map access exists ("It does not.") [C, m.c] — [Selected track name thread](https://forums.steinberg.net/t/expose-the-selected-track-name-somewhere/1032866). Marker names are not readable, although markers can be located by count [C] — [Song position thread](https://forums.steinberg.net/t/midi-remote-api-get-set-song-position-and-get-feetback-for-recording-modes/1031813)
- There is no host value for the Auto Punch In state, the global solo state or the active plugin parameter page number. Input/output buses and send buses are not exposed through the high-level API [B, readme, Sept 2025] — [bjoluc/cubase-mcu-midiremote readme](https://github.com/bjoluc/cubase-mcu-midiremote/blob/main/readme.md). DirectAccess now covers some of these: punch, cycle and locators are on transport tags [C/B] — [Song position thread](https://forums.steinberg.net/t/midi-remote-api-get-set-song-position-and-get-feetback-for-recording-modes/1031813); [controller.js](https://github.com/Asakitan/CubaseMCP/blob/main/remote/controller.js)
- `setFollowVisibility(true)` has worked since Cubase 13.0.50 but does not refresh immediately on hide/unhide, and a workaround exists. `excludeWindowZoneLeft/RightChannels()` were reported as not implemented in 13.0.50 [C] — [setFollowVisibility thread](https://forums.steinberg.net/t/cubase-15-midi-remote-api-setfollowvisibility-true/1013473); [API bugs thread](https://forums.steinberg.net/t/midi-remote-api-bugs/946100)
- MIDI-track volume and pan are 7-bit, so they verify only to within half a step [B] — [handoff-20260928.md](https://github.com/muhwagwa0112/cubase-complete-mcp/blob/main/docs/handoff-20260928.md)

### Inferences
- Full project awareness of tracks is achievable from Cubase 13.0.50 or later through DirectAccess. Timeline and content awareness (parts, notes, audio events, markers) is not available through MIDI Remote and needs other channels such as exported files, SMF round trips or UI reading.

### Gaps
- The docs do not say whether the "VST Mixer" child list includes hidden tracks or follows visibility. ieee0824's runtime runs were still pending.

## 4. I/O, runtime and installation: MIDI and SysEx only, ES5/Duktape, timers, idle, folders, activation and ports

### Takeaway
The only I/O is MIDI on the driver's declared ports:
- Inbound SysEx arrives raw through `midiInput.mOnSysex(activeDevice, message:number[])`. Other inbound MIDI is seen only through surface-value bindings.
- Outbound goes through `midiOutput.sendMidi(activeDevice, bytes[])` and `sendSysexFile`.

There is no network, file or JSON-import access and no `setTimeout`. Use `mOnIdle` (API ≥1.1) for timed work. Scripts are ES5, run on Duktape, and live under `Documents\Steinberg\<Cubase|Nuendo>\MIDI Remote\Driver Scripts\Local\<vendor>\<device>\<vendor>_<device>.js`. An external Windows app therefore needs a pair of virtual MIDI ports (loopMIDI or Windows MIDI Services loopback endpoints) and a SysEx protocol of its own.

### Cited Findings
- I/O surface: `DeviceMidiInput` exposes only `mOnSysex(activeDevice, message: MidiMessage)`. `DeviceMidiOutput` exposes `sendMidi(activeDevice, message)` and `sendSysexFile(activeDevice, fileName, delayMs)`. `MidiMessage` is `Array.<number>` [A] — [API Reference](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference); [typings](https://github.com/steinbergmedia/midiremote_api_doc/blob/main/generated-ide-assets/v1/midiremote_api_v1.d.ts). Steinberg staff (Martin Jirsak) say to use `sendMidi()` for dynamic SysEx [A, staff] — [Sending SysEx thread](https://forums.steinberg.net/t/sending-sysex-in-midi-remote-api/786465)
- Language: "MIDI Remote API Scripts are written in the ES5 version of JavaScript" [A] — [Introduction](https://steinbergmedia.github.io/midiremote_api_doc/). Asked about script size limits, Jochen Trappe (Steinberg) answered "Most credits go to https://duktape.org/", which points to the Duktape engine. Scripts of about 1.4 MB and 15k lines work, with reloads of about 4–8 s, and "upon reload all scripts are actually reloaded". Staff agree "the MIDI protocol speed might be the bottleneck" [A staff + C] — [Script size thread](https://forums.steinberg.net/t/is-there-a-limit-to-how-large-a-midi-remote-script-can-be/895527)
- Timers: `setInterval` is reported unavailable [C, search snippet] — [Map a set of commands thread](https://forums.steinberg.net/t/midi-remote-api-map-a-set-of-commands-to-a-physical-midi-button/771834). The official replacement is `page.mOnIdle = function(activeDevice, activeMapping){}` and `driver.mOnIdle(activeDevice)`. These are API 1.1 (Cubase 13). They exist but are never called in Cubase 12. The driver-level callback cannot touch the mapping [A] — [New in v1.1](https://steinbergmedia.github.io/midiremote_api_doc/new_in_v1.1); [v1.1 announcement](https://forums.steinberg.net/t/midi-remote-v1-1-for-cubase-nuendo-13/879678)
- No external process communication beyond MIDI. A developer lists "external process communication (HTTP/IPC beyond MIDI)" as a remaining blocker for AI integration in the API 1.3 thread [C] — [API 1.3 thread](https://forums.steinberg.net/t/midi-remote-api-1-3-updated-docs/1028346). Scripts cannot import JSON [C] — [Macro name thread](https://forums.steinberg.net/t/can-i-get-the-name-of-a-macro-from-midi-remote/873444)
- SysEx size: Steinberg documents no limit. Working bridges chunk their payloads:
  - cubase-complete-mcp: `F0 7D 43 42 <7-bit-packed payload> F7`, 2048-byte chunks, a 28-byte header with CRC32, and up to 64 pending requests. It runs on WinMM and loopMIDI ports `CubaseMCP To Cubase` / `CubaseMCP From Cubase` [B] — [MidiRemoteDriverGenerator.cs](https://github.com/muhwagwa0112/cubase-complete-mcp/blob/main/src/CubaseCompleteMcp.Core/MidiRemoteDriverGenerator.cs); [README](https://github.com/muhwagwa0112/cubase-complete-mcp/blob/main/README.md)
  - cubaseECS: `F0 7D <JSON> F7` [B] — [cubaseECS](https://github.com/wholetonemusic/cubaseECS)
- Callback cost is a hard constraint. On Cubase 16.0.5, a page whose activation burst took 4.41 s, caused by O(N) bookkeeping in about 2,000 host callbacks, had the rest of its activation abandoned by Cubase. Its bindings then silently did nothing. The fix was O(1) handlers and splitting pages, which brought activation to about 106 ms [B, live] — [binding-root-cause-30.md](https://github.com/Asakitan/CubaseMCP/blob/main/docs/binding-root-cause-30.md)
- Calling `getUniqueIDString` or `getRuntimeID` on a HostObject from a MIDI callback destabilized Cubase 15.0.10. That bridge takes identities from DirectAccess only [B/C] — [handoff-20260928.md](https://github.com/muhwagwa0112/cubase-complete-mcp/blob/main/docs/handoff-20260928.md)
- Script location on Windows: `C:\Users\<Username>\Documents\Steinberg\<Cubase or Nuendo>\MIDI Remote\Driver Scripts`, with the file at `<Driver Scripts>/Local/<vendor>/<device>/<vendor>_<device>.js`. After editing, press "Reload Scripts" in the Script Console. VS Code autocomplete comes from bundled JSDoc typings (`Driver Scripts/.api/v1`) [A] — [Getting Started](https://steinbergmedia.github.io/midiremote_api_doc/getting-started). The `Public` folder is overwritten by the host, so development belongs in `Local` [A, search snippet] — [Importing scripts (Steinberg help)](https://steinberg.help/nuendo/v12/en/cubase_nuendo/topics/midi_remote/midi_remote_scripts_importing_t.html). Factory scripts live in `C:\Program Files\Steinberg\Cubase 13\midiremote_factory_scripts\Public` [C] — [Script size thread](https://forums.steinberg.net/t/is-there-a-limit-to-how-large-a-midi-remote-script-can-be/895527)
- Installation and activation, by Cubase version:
  - Cubase 12–15: Studio > MIDI Remote Manager > "Import Script" imports `.midiremote` packages. The Steinberg help page recommends Import/Export over copying `.js` [A, search snippet] — [Importing scripts](https://steinberg.help/nuendo/v12/en/cubase_nuendo/topics/midi_remote/midi_remote_scripts_importing_t.html)
  - Cubase 16: "it has moved under Edit→Settings→External Devices→Tab MIDI Remote Scripts", with an "Import Script" icon at the bottom right. Install the loopback ports first so the script auto-starts [C, m.c, 2026-11-21] — [HTML demo thread](https://forums.steinberg.net/t/an-html-based-midi-remote-demonstrating-additions-in-mr-api-1-3/1029450)
- Auto-detection by port names: the driver loads when ports matching `expectInputNameEquals`/`Contains` appear. A command-only driver can use `detectSingleInput(midiInput).expectInputNameContains('AI_CMD')` [B] — [ki_studio_command_remote.js](https://github.com/yokadeeds-dev/yoka-cubase-mcp/blob/main/runtime/midi_remote/ki_studio_command_remote.js). If loopMIDI starts after Cubase, Cubase must be restarted to see the ports [B] — [cubase-complete-mcp USAGE.md](https://github.com/muhwagwa0112/cubase-complete-mcp/blob/main/docs/USAGE.md). Changing port definitions over time confuses Cubase; disabling and re-enabling the script in the MIDI Remote Manager resets it [B] — [bjoluc readme](https://github.com/bjoluc/cubase-mcu-midiremote/blob/main/readme.md)
- Windows MIDI stack, 2026:
  - Microsoft (Pete Brown, on the forum): "Windows MIDI Services has been the back-end for all MIDI in Windows since January. Steinberg has just adopted the new API" in Cubase 16 [C, MS staff] — [Cubase 16 ports thread](https://forums.steinberg.net/t/cubase-16-does-not-allow-assigning-midiports-for-midi-remote-devices/1045108)
  - Users report a "MIDI Technology" choice between Windows MME and Windows MIDI Services in Cubase 16 [C] — [MIDI Remote does not start thread](https://forums.steinberg.net/t/midi-remote-does-not-start-no-scripts-no-lower-zone-tab-mapping-assistant-wont-open/1045107)
  - April 2026 reports said teVirtualMIDI/loopMIDI was "broken" under the new stack, with a fix pending. Windows MIDI 1.0 loopback endpoints ("WM to/from <name>") can replace loopMIDI ports, but one user saw SysEx not arriving through them [C] — [HTML demo thread](https://forums.steinberg.net/t/an-html-based-midi-remote-demonstrating-additions-in-mr-api-1-3/1029450)
- Throughput: m.c's HTML surface sends "100s of messages" at init and roughly 1,300 messages per 10 s were observed (cursor updates use SysEx). Directly binding `SendSlot.mLevel` lagged on Cubase 15.0.30, though the reporter later marked it solved [C] — [HTML demo thread](https://forums.steinberg.net/t/an-html-based-midi-remote-demonstrating-additions-in-mr-api-1-3/1029450); [SendSlot lag thread](https://forums.steinberg.net/t/midi-remote-direct-sendslot-mlevel-control-causes-noticeable-lag/1041303)

### Inferences
- Bridge design: two virtual ports, a binary protocol with 7-bit packing inside a non-commercial SysEx ID (0x7D) and chunking of about 2 KB. Keep callbacks O(1), and keep the large mixer binding set on its own page. Defer command release and non-urgent work to `mOnIdle`. Use DirectAccess on demand for bulk reads instead of thousands of push bindings.
- Because Cubase 16 changed the Windows MIDI backend, the bridge should test both loopMIDI and Windows MIDI Services loopback endpoints for SysEx integrity.

### Gaps
- No official maximum SysEx length or rate. No documented `mOnIdle` rate. These need measuring on the target machine.

## 5. Known limitations, bugs, and what is officially impossible (track creation, routing, Studio Setup)

### Takeaway
Through MIDI Remote alone, a script cannot:
- create tracks with parameters (the AddTrack commands open the modal Add Track dialog);
- edit parts or notes;
- change Studio Setup;
- render or export with settings;
- enumerate sidechain targets;
- reach Score Editor commands.

DirectAccess (1.2+) and PluginManager (1.3) moved a lot into scope: track rename, send destination by bus name, plugin load or unload, and any exposed parameter. AI-oriented community bridges fill the gaps with UI automation (Add Track dialog, Export dialog) or native code injection, both outside the API.

### Cited Findings
- Add Track: the command opens the standard Add Track dialog. A macro wrapping "Add Track - Audio" opens it pre-filled, but the user must still confirm [C] — [594/1454 thread](https://forums.steinberg.net/t/midi-remote-1-3-594-1454-native-commands-dont-bind-via-makecommandbinding/1040698). cubase-complete-mcp creates tracks with a Key Command, then types into the Add Track dialog as the verified foreground window. "Cubase's own Add Track dialog exposes no controls" (no Win32 or UIA controls). The Export Audio Mixdown dialog also "has no addressable controls", so that bridge uses OCR read-back [B] — [architecture.md](https://github.com/muhwagwa0112/cubase-complete-mcp/blob/main/docs/architecture.md); [capability-matrix.md](https://github.com/muhwagwa0112/cubase-complete-mcp/blob/main/docs/capability-matrix.md)
- The PIXELHIZE bridge classifies these as needing more than MIDI Remote:
  - project create/open/save-as;
  - "fully parameterized track creation, routing, rename, reorder, and folder moves";
  - MIDI part and note editing, audio event editing, automation point editing;
  - export settings;
  - plugin presets, buses, sidechain and multi-output.
  - Source [B]: [unsupported-headless-features.md](https://github.com/PIXELHIZE/CubaseMCP/blob/main/docs/unsupported-headless-features.md)
- The Asakitan bridge (Cubase AI 16.0.5) went beyond the API by injecting native DLLs to create tracks, set routing, edit automation and export audio, with documented access-violation crashes along the way. This shows the API ceiling. It is not a recommended route [B] — [Asakitan STATUS.md](https://github.com/Asakitan/CubaseMCP/blob/main/STATUS.md)
- Track rename through DirectAccess: `setParameterDisplayValue(am, channelObjID, 1024, 'Name')` was live-verified on Cubase AI 16.0.5 [B] — [song-tools-30.md](https://github.com/Asakitan/CubaseMCP/blob/main/docs/song-tools-30.md); [controller.js](https://github.com/Asakitan/CubaseMCP/blob/main/remote/controller.js)
- Send destination: "It's the 'out' tag (4099) of the send slot. You can set the bus by its name (i.e. use setParameterDisplayValue)", but side-chain destinations cannot be listed [C, m.c] — [Send destination thread](https://forums.steinberg.net/t/is-it-possible-to-change-send-destination-for-selected-track/1036316)
- trySetSlotPlugin problems and their resolution:
  - June 2026 reports said `mPluginManager` methods "return undefined regardless of the signature", and DirectAccess traversal below channel level "hung" silently.
  - Both were resolved by navigating to the correct slot object: insert container at child index 3, instrument slot at index 9, checked with `getObjectTypeName`. Afterwards `trySetSlotPlugin` worked "on the very first try" (Sept 2026).
  - m.c's demo needs at least one instrument track in the project.
  - Source [C]: [trySetSlotPlugin thread](https://forums.steinberg.net/t/trysetslotplugin-how-to-load-a-plugin-into-an-insert-slot-via-midi-remote-api-1-3/1034211); [HTML demo thread](https://forums.steinberg.net/t/an-html-based-midi-remote-demonstrating-additions-in-mr-api-1-3/1029450)
  - cubase-complete-mcp accepts only the slot child's unique name `<class UID>-<instance>` as proof of a load, "title changes are never proof" [B] — [capability-matrix.md](https://github.com/muhwagwa0112/cubase-complete-mcp/blob/main/docs/capability-matrix.md)
- `followPluginWindowInFocus()` on Cubase 15.0.21 follows the focused plugin only within the selected track. Cubase 14 followed across tracks. The workaround is to auto-select the plugin's track [C] — [followPluginWindowInFocus thread](https://forums.steinberg.net/t/midi-remote-api-remote-control-editor-not-following-active-plugin-across-tracks/1033616). Mapping Assistant plugin mappings are slot-bound, for example "Control (plugin | 1 | Inserts | Selected Track)" [C] — [First insert slot thread](https://forums.steinberg.net/t/midi-remote-control-of-plugins-only-works-on-1st-insert-slot/1023144)
- Cubase 16 launch issues (Nov 2026):
  - MIDI Remote did not start at all in 16.0.5 for some users, fixed by reinstalling Steinberg Activation Manager, which reportedly now delivers MIDI Remote scripts.
  - Controllers needed "Reload Scripts" after every startup.
  - Devices had to be removed and re-added after switching MIDI Technology.
  - Source [C]: [MIDI Remote does not start thread](https://forums.steinberg.net/t/midi-remote-does-not-start-no-scripts-no-lower-zone-tab-mapping-assistant-wont-open/1045107); [Reload Scripts thread](https://forums.steinberg.net/t/midi-remote-controllers-require-reloading-scripts-to-function/1045861)
- The users' wishlist in the API 1.3 thread still asks for track creation, audio rendering, external IPC, channel visibility in the bank (answered: it exists, but the refresh lags), and separate L/R master meters (answered: `getVUChannelMeterByChannelIndex` now exists) [C] — [API 1.3 thread](https://forums.steinberg.net/t/midi-remote-api-1-3-updated-docs/1028346)

### Inferences
- For an AI assistant, plan four tiers:
  1. Direct API: transport, mixer values, rename, sends, plugins, parameters.
  2. Bound commands, macros and PLE presets.
  3. UI automation for modal dialogs (Add Track, Export, Save As).
  4. Unsupported: note and part editing in place.
- Never treat a command as "done" without a host read-back, because commands return nothing.

### Gaps
- Steinberg has published no "out of scope" list. Track creation and routing are not documented as impossible; they are simply absent from the API.

## 6. API version history and runtime feature detection

### Takeaway

| API | Host | Date | Adds |
|---|---|---|---|
| 1.0 | Cubase 12.0.0 | Mar 2022 | Initial release |
| 1.1 | Cubase 13.0.0 | Nov 2023 | Touch state, `mOnIdle` |
| 1.2 | Cubase 13.0.50 | Nov 2024 | DirectAccess core, `mAppVersion`, mixer helpers, runtime IDs |
| 1.3 | Cubase 15.0.20 | Apr 2026 | Platform filters, parameter introspection, PluginManager, `getObjectTypeName`, `get/setDisplayValue`, `canPerform` |

Cubase 16 shipped on 4 Nov 2026. No API 1.4 is documented, and the docs site still tops out at 1.3. There is no API-version getter: detect features by testing for methods, and read the host build with `mAppVersion.getVersionString()` (1.2+).

### Cited Findings
- Release index with the dates and feature lists above, and the instruction to guard features with `if (fader.mSurfaceValue.mTouchState)`-style checks [A] — [Version History](https://steinbergmedia.github.io/midiremote_api_doc/versions); [New in v1.2](https://steinbergmedia.github.io/midiremote_api_doc/new_in_v1.2); [New in v1.3](https://steinbergmedia.github.io/midiremote_api_doc/new_in_v1.3)
- Official guards [A] — [New in v1.2](https://steinbergmedia.github.io/midiremote_api_doc/new_in_v1.2); [New in v1.3](https://steinbergmedia.github.io/midiremote_api_doc/new_in_v1.3):
  - `if (page.mHostAccess.makeDirectAccess)` (1.2)
  - `if (midiremote_api.mDefaults && midiremote_api.mDefaults.mAppVersion && midiremote_api.mDefaults.mAppVersion.getVersionString)` (1.2)
  - `if (da.getParameterProcessValueType)` and `if (da.mPluginManager && da.mPluginManager.getNumberOfPluginCollections)` (1.3)
  - `if (detectionUnit.mPlatformFilter && detectionUnit.mPlatformFilter.expectPlatformMacOS)` (1.3)
  - `if (commandBinding.canPerform && ...)` (1.3)
  - `if (knob.mSurfaceValue.setDisplayValue)` (1.3)
- Jochen Trappe's announcement (2026-04-01): "With Cubase 15.0.20, we are shipping the latest MIDI Remote API version 1.3". It also introduced a browser-based Playground (alpha) in the docs [A, staff] — [API 1.3 thread](https://forums.steinberg.net/t/midi-remote-api-1-3-updated-docs/1028346)
- Observed in the field: Cubase 15.0.10 reports API 1.2 (1.3 features absent "without failing driver load"), and 15.0.30 reports 1.3 [B] — [capability-matrix.md](https://github.com/muhwagwa0112/cubase-complete-mcp/blob/main/docs/capability-matrix.md). Cubase 13.0.30 = API 1.1, without `mAppVersion` [B] — [track-api-host-spike.md](https://github.com/ieee0824/cubase_mcp/blob/main/docs/track-api-host-spike.md)
- Cubase 16 was released on 4 Nov 2026, with Pro, Artist and Elements editions [news, search snippets] — [Sonicstate](https://sonicstate.com/news/2026/11/05/steinberg-releases-cubase-16/); [MusicTech](https://musictech.com/news/gear/steinberg-cubase-16/). A forum user says "Version 1.3 came with Cubase 15.0.20 and works with Cubase 16 too" [C, search blurb] — [forum post](https://forums.steinberg.net/t/touchscreen-monitor/815176). DirectAccess is in live use on Cubase AI 16.0.5 (build 16.0.5.174) [B] — [Asakitan/CubaseMCP](https://github.com/Asakitan/CubaseMCP/blob/main/STATUS.md)
- The docs repo's last commit is 2026-04-01 ("[cleanup] api docs 1.3 playground"). The docs site still showed "MIDI Remote API v1.3" on 2026-11-28 [A, observed] — [midiremote_api_doc repo](https://github.com/steinbergmedia/midiremote_api_doc); [Introduction](https://steinbergmedia.github.io/midiremote_api_doc/)
- The only module name is still `require('midiremote_api_v1')`. Per-version modules such as `midiremote_api_v1_3` do not exist; the one typings file grows instead [A] — [typings](https://github.com/steinbergmedia/midiremote_api_doc/blob/main/generated-ide-assets/v1/midiremote_api_v1.d.ts)

### Inferences
- The bridge should send a "hello" listing feature flags such as `makeDirectAccess`, `mPluginManager.trySetSlotPlugin`, `canPerform`, `getObjectTypeName`, `mOnIdle` and the host version string. The external app then picks capability tiers, the way cubase-complete-mcp does.

### Gaps
- No official Cubase 16 MIDI Remote changelog was found. Whether Cubase 16 silently added members needs a diff of the installed `Driver Scripts/.api/v1/midiremote_api_v1.d.ts` against the 1.3 docs typings.
- Mid-cycle changes in 12.0.x and 14.0.x are not itemized by Steinberg.

## 7. Notable community/open-source and commercial users of the API

### Takeaway
The most advanced public work in 2026 is AI/MCP bridges that use a MIDI Remote script as the in-Cubase agent (Windows, loopMIDI, SysEx JSON or binary). Among controller scripts, bjoluc's MCU scripts and m.c's HTML/WebMIDI surface show what is possible. Commercial tools (MetaGrid Pro, Bome, Stream Deck bridges) use the same pattern: virtual MIDI ports plus a script.

### Cited Findings
- Each bridge below is [B]:
  - **muhwagwa0112/cubase-complete-mcp** (Windows, Cubase 15, .NET broker, WinMM SysEx, ES5 generated driver). Live-validated on 15.0.10 and 15.0.30: transport, tempo, locators, DirectAccess track list, volume/pan, plugin catalog and `trySetSlotPlugin`, track create/rename and project open/save through dialogs, WAV export through OCR — [repo](https://github.com/muhwagwa0112/cubase-complete-mcp); [capability-matrix.md](https://github.com/muhwagwa0112/cubase-complete-mcp/blob/main/docs/capability-matrix.md)
  - **Asakitan/CubaseMCP** (Cubase AI 16, 53 MCP tools, MIDI Remote plus native injection). Notable for the activation-burst root-cause analysis and the DirectAccess tag tables — [repo](https://github.com/Asakitan/CubaseMCP)
  - **PIXELHIZE/CubaseMCP** (TypeScript, DirectAccess request protocol `DA_DISCOVER_OBJECT_TREE`, `DA_SET_SLOT_PLUGIN`, and so on) — [unsupported-headless-features.md](https://github.com/PIXELHIZE/CubaseMCP/blob/main/docs/unsupported-headless-features.md)
  - **yokadeeds-dev/yoka-cubase-mcp** (Mackie Control plus a 1,559-command MIDI Remote command remote, AHK hotkeys) — [script](https://github.com/yokadeeds-dev/yoka-cubase-mcp/blob/main/runtime/midi_remote/ki_studio_command_remote.js)
  - **ieee0824/cubase_mcp** (Rust, read-only probes, strict evidence classes) — [repo](https://github.com/ieee0824/cubase_mcp)
  - **wholetonemusic/cubaseECS** (JSON-RPC, Rust, SysEx JSON) — [repo](https://github.com/wholetonemusic/cubaseECS)
  - **jehandy/cubase-mix-bot** (Cubase 13, macOS IAC, CC/SysEx; "Limited read-back") — [repo](https://github.com/jehandy/cubase-mix-bot)
- **bjoluc/cubase-mcu-midiremote**: TypeScript bundled to ES5 for MCU devices (X-Touch, Platform M+, SSL UF1). Its readme has a precise "Current limitations of the MIDI Remote API" list [B] — [readme](https://github.com/bjoluc/cubase-mcu-midiremote/blob/main/readme.md)
- **m.c's HTML-based surface** (forum, Apr 2026): a Chromium WebMIDI page connected to a script over loopMIDI or IAC ports. It does 8-track banking, plugin browsing and loading by UID across 16 insert slots, instrument slot swap, strip and EQ control, generic 8-knob plus bank parameter control, and a "Commander" key-command finder. Plugin IDs on its wire protocol are script-local indexes, not stable Cubase IDs [C, downloadable script] — [HTML demo thread](https://forums.steinberg.net/t/an-html-based-midi-remote-demonstrating-additions-in-mr-api-1-3/1029450)
- **Studio Launcher** (macOS command palette for Cubase 15): triggers any key command, PLE presets and macros, and drops a plugin into the next free insert slot through a small MIDI Remote script [C] — [Command palette thread](https://forums.steinberg.net/t/command-palette-for-cubase-15-macos-only-built-on-midi-remote/1044256)
- **Sherlock 2** (WPF/C# touchscreen controller, about 4,800 assignable slots) is the source of the command-binding census [C] — [594/1454 thread](https://forums.steinberg.net/t/midi-remote-1-3-594-1454-native-commands-dont-bind-via-makecommandbinding/1040698)
- **MetaGrid Pro** on Windows: MetaServer does not create ports, so users create virtual cables in pairs: "Metasystem Cubase Sync" (selected-channel control), "Metasystem Cubase" (commands) and "Metasystem MIDI" (grid objects) [C, vendor help, search snippet; page not fetchable] — [MetaGrid help](https://metagrid.zendesk.com/hc/en-us/articles/32636026834193-MIDI-Port-Configuration-for-Cubase-MIDI-Remote-Integration-on-Windows). A MetaGrid user sent m.c's SysEx (`F0 00 00 00 04 02 01 00 65 F7`) to load a plugin, and m.c warned the index is not stable [C] — [HTML demo thread](https://forums.steinberg.net/t/an-html-based-midi-remote-demonstrating-additions-in-mr-api-1-3/1029450)
- **Bome MIDI Translator Pro**: commonly used as a MIDI translator in front of Cubase. Its virtual ports are one-way and have fixed names [C, search snippets] — [Bome forum](https://forum.bome.com/t/bome-to-recognise-more-than-1-8-track-selection-from-cubase/2882)
- **steinbergmedia/midiremote-userscripts**: the official repo for user scripts (fork it into `Driver Scripts/Local`, then open PRs). Last commit Apr 2022 [A] — [repo](https://github.com/steinbergmedia/midiremote-userscripts)

### Inferences
- Several independent teams reached the same architecture: an ES5 driver, virtual MIDI pairs, a SysEx RPC with chunking and request IDs, DirectAccess for identity and reads, and command bindings for actions. That supports this design for the planned Windows assistant. cubase-complete-mcp, which is MIT-licensed, is the closest prior art to study.

### Gaps
- MetaGrid and Bome internals could not be fetched (hosts blocked). The vendor claims above come from search snippets only.

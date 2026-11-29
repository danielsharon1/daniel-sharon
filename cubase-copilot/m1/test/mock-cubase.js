// Fake Cubase for tests: a minimal midiremote_api_v1 implementation plus a fake Web MIDI,
// so the real bridge script and the real app talk to each other inside one browser page.
// Only the API surface the bridge uses is modelled. Behaviour of real Cubase may differ.
(function () {
  var state = { playing: false, nextId: 100, log: [] };
  function mkChannel(title, vol, plugins) {
    var ch = { id: state.nextId++, title: title, type: 'MixerChannel', params: {}, children: [] };
    ch.params[1024] = { title: 'Name', get v() { return 0; }, disp: function () { return ch.title; }, setDisp: function (s) { ch.title = s; } };
    ch.params[1025] = { title: 'Volume', v: 0, db: vol, disp: function () { return this.db.toFixed(2); }, setDisp: function (s) { this.db = parseFloat(s); } };
    ch.params[1026] = { title: 'Pan', v: 0.5, disp: function () { var p = Math.round((this.v - 0.5) * 200); return p === 0 ? 'C' : (p < 0 ? 'L' + -p : 'R' + p); } };
    ch.params[1027] = { title: 'Mute', v: 0, disp: function () { return this.v > 0.5 ? 'On' : 'Off'; } };
    ch.params[1028] = { title: 'Solo', v: 0, disp: function () { return this.v > 0.5 ? 'On' : 'Off'; } };
    var inserts = { id: state.nextId++, title: 'Inserts', type: 'InsertSlots', params: {}, children: [] };
    for (var i = 0; i < 4; i++) {
      var slot = { id: state.nextId++, title: 'Slot ' + (i + 1), type: 'PluginSlot', params: {}, children: [], isSlot: true };
      inserts.children.push(slot);
    }
    (plugins || []).forEach(function (p, i) { inserts.children[i].children.push({ id: state.nextId++, title: p, type: 'Plugin', params: {}, children: [] }); });
    ch.children.push(inserts);
    return ch;
  }
  var root = { id: 1, title: 'VST Mixer', type: 'Mixer', params: {}, children: [] };
  [['Kick', -6, ['Frequency 2']], ['Bass', -8, ['Magneto II']], ['Lead Synth', -10, []], ['Pad Synth', -14, []], ['Vocal Chop', -9, []]]
    .forEach(function (c) { root.children.push(mkChannel(c[0], c[1], c[2])); });
  state.root = root; state.selected = root.children[1];

  function find(id, node) {
    node = node || root; if (node.id === id) return node;
    for (var i = 0; i < node.children.length; i++) { var r = find(id, node.children[i]); if (r) return r; }
    return null;
  }
  var CATALOG = [
    { mPluginName: 'RoomWorks', mPluginVendor: 'Steinberg Media Technologies', mPluginVersion: '16', mFormatVersion: 'VST 3', mSubCategories: 'Fx|Reverb', mPluginUID: 'UID-ROOMWORKS', mCollectionPath: '' },
    { mPluginName: 'StereoDelay', mPluginVendor: 'Steinberg Media Technologies', mPluginVersion: '16', mFormatVersion: 'VST 3', mSubCategories: 'Fx|Delay', mPluginUID: 'UID-STEREODELAY', mCollectionPath: '' },
    { mPluginName: 'Compressor', mPluginVendor: 'Steinberg Media Technologies', mPluginVersion: '16', mFormatVersion: 'VST 3', mSubCategories: 'Fx|Dynamics', mPluginUID: 'UID-COMP', mCollectionPath: '' },
    { mPluginName: 'Frequency 2', mPluginVendor: 'Steinberg Media Technologies', mPluginVersion: '16', mFormatVersion: 'VST 3', mSubCategories: 'Fx|EQ', mPluginUID: 'UID-FREQ2', mCollectionPath: '' },
    { mPluginName: 'Aether-9', mPluginVendor: 'Morrow Labs', mPluginVersion: '1', mFormatVersion: 'VST 3', mSubCategories: 'Fx', mPluginUID: 'UID-AETHER', mCollectionPath: '' }
  ];
  function makeDA(rootGetter) {
    var DA = {
      activate: function () {}, deactivate: function () {}, update: function () {},
      getBaseObjectID: function () { return rootGetter().id; },
      getNumberOfChildObjects: function (am, id) { var n = find(id); return n ? n.children.length : 0; },
      getChildObjectID: function (am, id, i) { return find(id).children[i].id; },
      getObjectTitle: function (am, id) { var n = find(id); return n ? n.title : ''; },
      getObjectTypeName: function (am, id) { var n = find(id); return n ? n.type : ''; },
      getObjectUniqueName: function (am, id) { return 'obj-' + id; },
      getNumberOfParameters: function (am, id) { return Object.keys(find(id).params).length; },
      getParameterTagByIndex: function (am, id, i) { return +Object.keys(find(id).params)[i]; },
      getParameterTitle: function (am, id, tag) { return find(id).params[tag].title; },
      getParameterProcessValue: function (am, id, tag) { return find(id).params[tag].v; },
      setParameterProcessValue: function (am, id, tag, v) { find(id).params[tag].v = v; state.log.push(['setP', id, tag, v]); },
      getParameterDisplayValue: function (am, id, tag) { return find(id).params[tag].disp(); },
      setParameterDisplayValue: function (am, id, tag, s) { var p = find(id).params[tag]; if (!p.setDisp) throw new Error('read-only'); p.setDisp(s); state.log.push(['setD', id, tag, s]); },
      getParameterDisplayUnits: function (am, id, tag) { return tag === 1025 ? 'dB' : ''; },
      getMixerChannelIndex: function (am, id) { return root.children.indexOf(find(id)); },
      mPluginManager: {
        getNumberOfPluginCollections: function (am, id) { var n = find(id); return n && n.isSlot ? 1 : 0; },
        getIndexOfActivePluginCollection: function () { return 0; },
        getIndexOfDefaultPluginCollection: function () { return 0; },
        getPluginCollectionByIndex: function () { return { mName: 'Default', mEntries: CATALOG }; },
        trySetSlotPlugin: function (am, slotId, uid) {
          var slot = find(slotId); var e = CATALOG.filter(function (x) { return x.mPluginUID === uid; })[0];
          if (!slot || !e) return false; slot.children = [{ id: state.nextId++, title: e.mPluginName, type: 'Plugin', params: {}, children: [] }]; return true;
        },
        resetSlotPlugin: function (am, slotId) { find(slotId).children = []; }
      }
    };
    return DA;
  }

  // ---- midiremote_api_v1 ----
  var script = { input: null, output: null, page: null, buttons: [] };
  var api = {
    mDefaults: { mAppVersion: { getVersionString: function () { return '16.0.5'; } } },
    makeDeviceDriver: function () {
      var driver = {
        mPorts: {
          makeMidiInput: function (name) { script.input = { name: name }; return script.input; },
          makeMidiOutput: function (name) { script.output = { name: name, sendMidi: function (dev, bytes) { toApp(bytes); } }; return script.output; }
        },
        makeDetectionUnit: function () { var u = { detectPortPair: function () { return u; }, expectInputNameEquals: function () { return u; }, expectOutputNameEquals: function () { return u; } }; return u; },
        mSurface: {
          makeButton: function () {
            var btn = { cc: null, setTypePush: function () { return btn; }, mSurfaceValue: { mMidiBinding: { setInputPort: function () { return { bindToControlChange: function (ch, cc) { btn.ch = ch; btn.cc = cc; } }; } } } };
            script.buttons.push(btn); return btn;
          }
        },
        mMapping: {
          makePage: function () {
            script.page = {
              mHostAccess: {
                mMixConsole: { makeMixerBankZone: function () { var z = {}; ['includeAudioChannels', 'includeInstrumentChannels', 'includeMIDIChannels', 'includeGroupChannels', 'includeFXChannels', 'includeSamplerChannels'].forEach(function (k) { z[k] = function () { return z; }; }); return z; } },
                mTrackSelection: { mMixerChannel: { kind: 'selected' } },
                makeDirectAccess: function (obj) { return makeDA(obj && obj.kind === 'selected' ? function () { return state.selected; } : function () { return root; }); }
              },
              makeCommandBinding: function (sv, cat, name) {
                var btn = script.buttons.filter(function (b) { return b.mSurfaceValue === sv; })[0];
                btn.command = cat + '/' + name; return { canPerform: function () { return true; } };
              }
            };
            return script.page;
          }
        }
      };
      script.driver = driver; return driver;
    }
  };
  var DEV = { dev: true }, AM = { am: true };
  function runCommand(command) {
    state.log.push(['cmd', command]);
    if (command === 'Transport/Start') state.playing = true;
    if (command === 'Transport/Stop') state.playing = false;
    if (command === 'AddTrack/Audio') { var ch = mkChannel('Audio 01', 0, []); root.children.push(ch); state.selected = ch; state.lastAdded = ch; }
    if (command === 'Edit/Undo' && state.lastAdded) { root.children.splice(root.children.indexOf(state.lastAdded), 1); state.lastAdded = null; }
  }
  // ---- fake Web MIDI ----
  var appInput = { name: 'Copilot From Cubase', onmidimessage: null };
  var appOutput = { name: 'Copilot To Cubase', send: function (bytes) { setTimeout(function () { toScript(bytes); }, 1); } };
  function toApp(bytes) { setTimeout(function () { if (appInput.onmidimessage) appInput.onmidimessage({ data: new Uint8Array(bytes) }); }, 1); }
  function toScript(bytes) {
    if (!script.input) return;   // script not loaded yet: like real MIDI with nobody listening, the message is lost
    if (bytes[0] === 0xF0) { script.input.mOnSysex(DEV, Array.prototype.slice.call(bytes)); return; }
    if ((bytes[0] & 0xF0) === 0xB0 && bytes[2] > 0) {
      var btn = script.buttons.filter(function (b) { return b.ch === (bytes[0] & 0x0F) && b.cc === bytes[1]; })[0];
      if (btn) runCommand(btn.command);
    }
  }
  navigator.requestMIDIAccess = function () {
    return Promise.resolve({ inputs: new Map([['in', appInput]]), outputs: new Map([['out', appOutput]]), onstatechange: null });
  };
  window.__mockCubase = {
    state: state, api: api, script: script,
    boot: function (src) {
      var fn = new Function('require', src); fn(function () { return api; });
      script.page.mOnActivate(DEV, AM);
    },
    find: find
  };
})();

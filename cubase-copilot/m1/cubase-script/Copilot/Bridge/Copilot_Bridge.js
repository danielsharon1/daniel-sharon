// Cubase Copilot bridge — MIDI Remote script (ES5, API 1.2+, plugin loading needs 1.3).
// Talks to the Copilot app over two virtual MIDI ports:
//   "Copilot To Cubase"   app -> Cubase  (SysEx requests + CC command triggers)
//   "Copilot From Cubase" Cubase -> app  (SysEx replies)
// SysEx frame: F0 7D 'C' 'P' <ASCII text "msgId|index|total|chunk"> F7
// Payload is JSON with every non-ASCII char escaped as \uXXXX, so all bytes stay < 0x80.
// Names coming from Cubase (tracks, plugins) are data only; nothing here evaluates them.

var midiremote_api = require('midiremote_api_v1')

var IN_PORT = 'Copilot To Cubase'
var OUT_PORT = 'Copilot From Cubase'
var VERSION = '0.1.0'
var CHUNK = 400
var MAX_NODES = 2000

var driver = midiremote_api.makeDeviceDriver('Copilot', 'Bridge', 'Cubase Copilot')
var midiInput = driver.mPorts.makeMidiInput(IN_PORT)
var midiOutput = driver.mPorts.makeMidiOutput(OUT_PORT)
driver.makeDetectionUnit().detectPortPair(midiInput, midiOutput)
  .expectInputNameEquals(IN_PORT)
  .expectOutputNameEquals(OUT_PORT)

var page = driver.mMapping.makePage('Copilot')

/* ---------- Commands triggered by CC on MIDI channel 16 (index 15) ---------- */
// Internal names as used in Key Commands.xml. CC numbers are the contract with the app.
var COMMANDS = [
  { key: 'transport.start', cat: 'Transport', name: 'Start', cc: 20 },
  { key: 'transport.stop', cat: 'Transport', name: 'Stop', cc: 21 },
  { key: 'edit.undo', cat: 'Edit', name: 'Undo', cc: 22 },
  { key: 'edit.redo', cat: 'Edit', name: 'Redo', cc: 23 },
  { key: 'track.add.audio', cat: 'AddTrack', name: 'Audio', cc: 24 },
  { key: 'track.add.instrument', cat: 'AddTrack', name: 'Instrument', cc: 25 },
  { key: 'track.add.midi', cat: 'AddTrack', name: 'MIDI', cc: 26 },
  { key: 'track.add.group', cat: 'AddTrack', name: 'Group Channel', cc: 27 },
  { key: 'track.add.fx', cat: 'AddTrack', name: 'FX Channel', cc: 28 },
  { key: 'track.add.dialog', cat: 'AddTrack', name: 'OpenDialog', cc: 29 },
  { key: 'file.save', cat: 'File', name: 'Save', cc: 30 },
  { key: 'track.remove_selected', cat: 'Project', name: 'Remove Selected Tracks', cc: 31 },
  { key: 'transport.record', cat: 'Transport', name: 'Record', cc: 32 },
  { key: 'transport.cycle', cat: 'Transport', name: 'Cycle', cc: 33 }
]
var commandBindings = {}
for (var c = 0; c < COMMANDS.length; c++) {
  var cmd = COMMANDS[c]
  var button = driver.mSurface.makeButton(c % 8, Math.floor(c / 8), 1, 1)
  button.setTypePush()
  button.mSurfaceValue.mMidiBinding.setInputPort(midiInput).bindToControlChange(15, cmd.cc)
  try {
    commandBindings[cmd.key] = page.makeCommandBinding(button.mSurfaceValue, cmd.cat, cmd.name)
  } catch (e) {
    commandBindings[cmd.key] = null
  }
}

/* ---------- DirectAccess over all mixer channels ---------- */
var hasDA = !!(page.mHostAccess && page.mHostAccess.makeDirectAccess)
var zone = page.mHostAccess.mMixConsole.makeMixerBankZone('Copilot All Channels')
zone.includeAudioChannels().includeInstrumentChannels().includeMIDIChannels().includeGroupChannels().includeFXChannels()
if (zone.includeSamplerChannels) zone.includeSamplerChannels()
var da = hasDA ? page.mHostAccess.makeDirectAccess(zone) : null
var daSel = hasDA ? page.mHostAccess.makeDirectAccess(page.mHostAccess.mTrackSelection.mMixerChannel) : null

var am = null      // active mapping
var dev = null     // active device
var inbox = {}     // msgId -> { parts:[], total, at }

/* ---------- Encoding ---------- */
function asciiJson(obj) {
  return JSON.stringify(obj).replace(/[\u007f-￿]/g, function (ch) {
    return '\\u' + ('0000' + ch.charCodeAt(0).toString(16)).slice(-4)
  })
}
var outSeq = 1
function send(obj) {
  if (!dev) return
  var text = asciiJson(obj)
  var id = outSeq++
  if (outSeq > 99999) outSeq = 1
  var total = Math.max(1, Math.ceil(text.length / CHUNK))
  for (var i = 0; i < total; i++) {
    var frame = 'CP|' + id + '|' + i + '|' + total + '|' + text.substr(i * CHUNK, CHUNK)
    var bytes = [0xF0, 0x7D]
    for (var k = 0; k < frame.length; k++) bytes.push(frame.charCodeAt(k) & 0x7F)
    bytes.push(0xF7)
    midiOutput.sendMidi(dev, bytes)
  }
}
function reply(req, data) { data.re = req.rid; data.op = req.op; send(data) }
function fail(req, code, msg) { send({ re: req && req.rid, op: req && req.op, ok: false, error: code, message: String(msg || '') }) }

/* ---------- Helpers ---------- */
function apiLevel() {
  if (!hasDA) return '1.0-1.1'
  if (da.mPluginManager && da.getObjectTypeName) return '1.3'
  return '1.2'
}
function hostVersion() {
  try {
    if (midiremote_api.mDefaults && midiremote_api.mDefaults.mAppVersion && midiremote_api.mDefaults.mAppVersion.getVersionString) {
      return midiremote_api.mDefaults.mAppVersion.getVersionString()
    }
  } catch (e) {}
  return 'unknown'
}
function safe(fn, fallback) { try { return fn() } catch (e) { return fallback } }
function nodeInfo(d, id) {
  return {
    id: id,
    title: safe(function () { return d.getObjectTitle(am, id) }, ''),
    type: d.getObjectTypeName ? safe(function () { return d.getObjectTypeName(am, id) }, '') : '',
    uname: safe(function () { return d.getObjectUniqueName(am, id) }, ''),
    np: safe(function () { return d.getNumberOfParameters(am, id) }, 0),
    nc: safe(function () { return d.getNumberOfChildObjects(am, id) }, 0)
  }
}
function walk(d, rootId, depth) {
  var out = []
  function rec(id, parent, lvl) {
    if (out.length >= MAX_NODES) return
    var n = nodeInfo(d, id); n.p = parent; n.d = lvl
    if (lvl > 0) {
      n.mix = safe(function () { return d.getMixerChannelIndex(am, id) }, -1)
    }
    out.push(n)
    if (lvl >= depth) return
    for (var i = 0; i < n.nc; i++) {
      var cid = safe(function () { return d.getChildObjectID(am, id, i) }, -1)
      if (cid >= 0 && cid !== id) rec(cid, id, lvl + 1)
    }
  }
  rec(rootId, -1, 0)
  return out
}
function params(d, id, withValues) {
  var n = safe(function () { return d.getNumberOfParameters(am, id) }, 0)
  var list = []
  for (var i = 0; i < n && i < 400; i++) {
    var tag = safe(function () { return d.getParameterTagByIndex(am, id, i) }, -1)
    if (tag < 0) continue
    var p = { tag: tag, title: safe(function () { return d.getParameterTitle(am, id, tag, 64) }, '') }
    if (withValues) {
      p.v = safe(function () { return d.getParameterProcessValue(am, id, tag) }, null)
      p.disp = safe(function () { return d.getParameterDisplayValue(am, id, tag) }, '')
      p.units = safe(function () { return d.getParameterDisplayUnits(am, id, tag) }, '')
    }
    list.push(p)
  }
  return list
}
function pickDA(req) { return req.sel ? daSel : da }

/* ---------- Request handling ---------- */
function handle(req) {
  if (!req || !req.op) return
  if (req.op === 'hello') {
    var cmds = {}
    for (var k in commandBindings) {
      if (!commandBindings.hasOwnProperty(k)) continue
      var b = commandBindings[k]
      cmds[k] = b ? (b.canPerform ? safe(function () { return b.canPerform(am) }, null) : 'bound') : false
    }
    return reply(req, { ok: true, bridge: VERSION, host: hostVersion(), api: apiLevel(), active: !!am, commands: cmds })
  }
  if (!hasDA) return fail(req, 'NO_DIRECT_ACCESS', 'MIDI Remote API 1.2+ (Cubase 13.0.50+) is required')
  if (!am) return fail(req, 'NOT_ACTIVE', 'Mapping page is not active yet')
  var d = pickDA(req)
  if (req.op === 'tree') {
    var root = safe(function () { return d.getBaseObjectID(am) }, -1)
    if (root < 0) return fail(req, 'NO_ROOT', 'getBaseObjectID failed')
    var depth = Math.min(req.depth || 1, 4)
    return reply(req, { ok: true, root: root, nodes: walk(d, req.id >= 0 ? req.id : root, depth) })
  }
  if (req.op === 'params') return reply(req, { ok: true, id: req.id, params: params(d, req.id, true) })
  if (req.op === 'get') {
    return reply(req, { ok: true, id: req.id, tag: req.tag,
      v: safe(function () { return d.getParameterProcessValue(am, req.id, req.tag) }, null),
      disp: safe(function () { return d.getParameterDisplayValue(am, req.id, req.tag) }, '') })
  }
  if (req.op === 'set') {
    try {
      if (typeof req.disp === 'string') {
        if (!d.setParameterDisplayValue) return fail(req, 'NO_DISPLAY_WRITE', 'setParameterDisplayValue needs API 1.3')
        d.setParameterDisplayValue(am, req.id, req.tag, req.disp)
      } else {
        d.setParameterProcessValue(am, req.id, req.tag, Math.max(0, Math.min(1, +req.v)))
      }
    } catch (e) { return fail(req, 'WRITE_FAILED', e) }
    // Read back so the app can verify instead of trusting the write.
    return reply(req, { ok: true, id: req.id, tag: req.tag,
      v: safe(function () { return d.getParameterProcessValue(am, req.id, req.tag) }, null),
      disp: safe(function () { return d.getParameterDisplayValue(am, req.id, req.tag) }, '') })
  }
  if (req.op === 'slots') {
    // A plugin slot is any descendant (up to depth 3) that the plugin manager accepts.
    if (!d.mPluginManager) return fail(req, 'NO_PLUGIN_MANAGER', 'Plugin loading needs API 1.3 (Cubase 15.0.20+)')
    var nodes = walk(d, req.id, 3)
    var slots = []
    for (var i = 1; i < nodes.length; i++) {
      var nid = nodes[i].id
      var count = safe(function () { return d.mPluginManager.getNumberOfPluginCollections(am, nid) }, 0)
      if (count > 0) {
        var child = nodes[i].nc > 0 ? safe(function () { return d.getObjectTitle(am, d.getChildObjectID(am, nid, 0)) }, '') : ''
        slots.push({ id: nid, title: nodes[i].title, type: nodes[i].type, uname: nodes[i].uname, d: nodes[i].d, p: nodes[i].p, loaded: nodes[i].nc > 0, plugin: child })
      }
    }
    return reply(req, { ok: true, id: req.id, slots: slots })
  }
  if (req.op === 'plugins') {
    if (!d.mPluginManager) return fail(req, 'NO_PLUGIN_MANAGER', 'Plugin loading needs API 1.3')
    var pm = d.mPluginManager
    var n = safe(function () { return pm.getNumberOfPluginCollections(am, req.slot) }, 0)
    var idx = safe(function () { return pm.getIndexOfActivePluginCollection(am, req.slot) }, 0)
    if (idx < 0 || idx >= n) idx = safe(function () { return pm.getIndexOfDefaultPluginCollection(am, req.slot) }, 0)
    var col = safe(function () { return pm.getPluginCollectionByIndex(am, req.slot, idx) }, null)
    var entries = []
    if (col && col.mEntries) {
      for (var j = 0; j < col.mEntries.length; j++) {
        var e = col.mEntries[j]
        entries.push({ name: e.mPluginName, vendor: e.mPluginVendor, sub: e.mSubCategories, uid: e.mPluginUID, path: e.mCollectionPath })
      }
    }
    return reply(req, { ok: true, slot: req.slot, collection: col ? col.mName : '', count: n, entries: entries })
  }
  if (req.op === 'load') {
    if (!d.mPluginManager) return fail(req, 'NO_PLUGIN_MANAGER', 'Plugin loading needs API 1.3')
    var ok = false
    try { ok = d.mPluginManager.trySetSlotPlugin(am, req.slot, req.uid, true) } catch (e) { return fail(req, 'LOAD_FAILED', e) }
    // Success is proven by the slot gaining a child object, not by the return value alone.
    var nc = safe(function () { return d.getNumberOfChildObjects(am, req.slot) }, 0)
    var title = nc > 0 ? safe(function () { return d.getObjectTitle(am, d.getChildObjectID(am, req.slot, 0)) }, '') : ''
    return reply(req, { ok: true, returned: ok, slot: req.slot, loaded: nc > 0, plugin: title })
  }
  if (req.op === 'unload') {
    if (!d.mPluginManager) return fail(req, 'NO_PLUGIN_MANAGER', 'needs API 1.3')
    try { d.mPluginManager.resetSlotPlugin(am, req.slot) } catch (e) { return fail(req, 'UNLOAD_FAILED', e) }
    return reply(req, { ok: true, slot: req.slot })
  }
  return fail(req, 'UNKNOWN_OP', req.op)
}

midiInput.mOnSysex = function (activeDevice, message) {
  dev = activeDevice
  if (!message || message.length < 6 || message[0] !== 0xF0 || message[1] !== 0x7D) return
  var text = ''
  for (var i = 2; i < message.length - 1; i++) text += String.fromCharCode(message[i])
  if (text.indexOf('CP|') !== 0) return
  var parts = text.split('|')
  if (parts.length < 5) return
  var id = parts[1], index = +parts[2], total = +parts[3]
  var chunk = parts.slice(4).join('|')
  var box = inbox[id] || (inbox[id] = { parts: [], got: 0, total: total, at: new Date().getTime() })
  if (box.parts[index] === undefined) { box.parts[index] = chunk; box.got++ }
  if (box.got < box.total) return
  delete inbox[id]
  var req = null
  try { req = JSON.parse(box.parts.join('')) } catch (e) { return fail(null, 'BAD_JSON', e) }
  try { handle(req) } catch (e2) { fail(req, 'EXCEPTION', e2) }
}

// Keep activation light: heavy work here makes Cubase abandon the page silently.
page.mOnActivate = function (activeDevice, activeMapping) {
  dev = activeDevice
  am = activeMapping
  if (da) safe(function () { da.activate(activeMapping) })
  if (daSel) safe(function () { daSel.activate(activeMapping) })
  send({ op: 'hello', ok: true, bridge: VERSION, host: hostVersion(), api: apiLevel(), active: true, unsolicited: true })
}
page.mOnDeactivate = function (activeDevice, activeMapping) {
  if (da) safe(function () { da.deactivate(activeMapping) })
  if (daSel) safe(function () { daSel.deactivate(activeMapping) })
  am = null
}
driver.mOnIdle = function (activeDevice) {
  dev = activeDevice
  var now = new Date().getTime()
  for (var id in inbox) if (inbox.hasOwnProperty(id) && now - inbox[id].at > 3000) delete inbox[id]
}

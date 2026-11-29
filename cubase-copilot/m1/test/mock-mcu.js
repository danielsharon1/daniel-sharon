// Fake Cubase acting as a Mackie Control host, for tests only.
// It models the behaviour the app assumes: track names in the upper LCD row (6 chars per strip),
// pan values in the lower row, button LEDs, fader positions sent on bank changes (not echoed after
// the device moves a fader), banks clamped at the end, F1/F6/F8 user commands, Undo.
// Real Cubase 11 may differ; the diagnostics tab exists to find out where.
(function () {
  var names = ["Kick", "Bass", "Lead Synth", "Pad Synth", "Hats", "Vocal Chop", "FX Riser", "HN2_kick_sharpie", "TB-303 01", "Snare", "Clap", "Perc Loop"];
  var S = { tracks: [], offset: 0, mode: "pan", playing: false, undo: [], log: [], mixerOpened: false, saved: false,
    shift: false, page: 1, plSlot: 0, rackSlot: 0, rack: [], loads: 0 };
  // Effect and instrument lists as Cubase might step through them with V-Pot 3: empty entry first, then alphabetical.
  var EFFECTS = ["No Effect"].concat(["AutoPan", "Brickwall Limiter", "Chorus", "Compressor", "DeEsser", "Distortion", "EnvelopeShaper", "Expander",
    "FabFilter Pro-Q 3", "Frequency", "Gate", "Limiter", "Magneto II", "Maximizer", "MonoDelay", "Multiband Compressor", "PingPongDelay", "Quadrafuzz v2",
    "REVerence", "RoomWorks", "RoomWorks SE", "Serum FX", "StereoDelay", "StudioChorus", "Tube Compressor", "Valhalla Room", "Valhalla VintageVerb",
    "Vintage Compressor", "VORTEX Trip"].sort(function (a, b) { return a.toLowerCase() < b.toLowerCase() ? -1 : 1; }));
  var INSTRUMENTS = ["No VST Instrument", "DSynth", "Groove Agent SE", "HALion Sonic SE", "Padshop", "Retrologue"];
  names.forEach(function (n) { S.tracks.push({ name: n, fader: Math.round(0.7 * 16383), mute: false, solo: false, rec: false, sel: false, pan: 0, inserts: [] }); });
  var PN = window.__MCU_PORT_NAMES || { in: "Copilot MCU From Cubase", out: "Copilot MCU To Cubase" };
  var appIn = { name: PN.in, onmidimessage: null };
  var appOut = { name: PN.out, send: function (bytes) { var a = Array.prototype.slice.call(bytes); setTimeout(function () { host(a); }, 1); } };
  function emit(bytes) { setTimeout(function () { if (appIn.onmidimessage) appIn.onmidimessage({ data: new Uint8Array(bytes) }); }, 1); }
  function maxOff() { return Math.max(0, S.tracks.length - 8); }
  function strip(i) { return S.tracks[S.offset + i]; }
  function pad(s) { return (s + "       ").slice(0, 7); }
  function lcd() {
    var up = "", low = "";
    for (var i = 0; i < 8; i++) {
      var t = strip(i), u = "", l = "";
      if (t || S.mode === "plugin" || S.mode === "inst") {
        if (S.mode === "plugin") { var sel = S.tracks.filter(function (x) { return x.sel; })[0]; u = ["Slot", "On", "Effect"][i] || ""; l = !sel ? "" : [ "Ins " + (S.plSlot + 1), "On", (sel.inserts[S.plSlot] || "No Effect").slice(0, 7) ][i] || ""; if (S.page !== 1) { u = "P" + S.page; l = ""; } }
        else if (S.mode === "inst") { u = ["Slot", "", "Instr"][i] || ""; l = ["Slot " + (S.rackSlot + 1), "", (S.rack[S.rackSlot] || "No VST Instrument").slice(0, 7)][i] || ""; }
        else if (S.mode === "pan") { u = t.name.slice(0, 6); l = t.pan === 0 ? "<C>" : (t.pan < 0 ? "L" + -t.pan : "R" + t.pan); }
        else { u = t.name.slice(0, 6); l = "---"; }
      }
      up += pad(u); low += pad(l);
    }
    var text = up + low, bytes = [0xF0, 0, 0, 0x66, 0x14, 0x12, 0];
    for (var k = 0; k < text.length; k++) bytes.push(text.charCodeAt(k) & 0x7F);
    bytes.push(0xF7); emit(bytes);
  }
  function feedback() {
    lcd();
    for (var i = 0; i < 8; i++) {
      var t = strip(i);
      emit([0x90, 0x10 + i, t && t.mute ? 127 : 0]); emit([0x90, 0x08 + i, t && t.solo ? 127 : 0]);
      emit([0x90, 0x00 + i, t && t.rec ? 127 : 0]); emit([0x90, 0x18 + i, t && t.sel ? 127 : 0]);
      if (t) emit([0xE0 | i, t.fader & 0x7F, t.fader >> 7]);
    }
    emit([0x90, 0x5E, S.playing ? 127 : 0]);
  }
  function host(d) {
    S.log.push(d);
    var st = d[0] & 0xF0, ch = d[0] & 0x0F;
    if (d[0] === 0xF0) return;
    if (st === 0x90 && d[1] === 0x46) { S.shift = d[2] > 0; return; }
    if (st === 0x90 && d[2] > 0) {
      var n = d[1];
      var paged = S.mode === "plugin" || S.mode === "inst";
      if (paged && (n === 0x30 || n === 0x31)) { S.page = Math.max(1, Math.min(3, S.page + (n === 0x31 ? 1 : -1))); lcd(); return; }
      if (n < 0x20) {
        var t = strip(n & 7); if (!t) return;
        var kind = ["rec", "solo", "mute", "sel"][n >> 3];
        if (kind === "sel") { S.tracks.forEach(function (x) { x.sel = false; }); t.sel = true; } else t[kind] = !t[kind];
        feedback(); return;
      }
      if (n >= 0x68 && n <= 0x70) return;
      if (n === 0x2E) S.offset = Math.max(0, S.offset - 8);
      else if (n === 0x2F) S.offset = Math.min(maxOff(), S.offset + 8);
      else if (n === 0x30) S.offset = Math.max(0, S.offset - 1);
      else if (n === 0x31) S.offset = Math.min(maxOff(), S.offset + 1);
      else if (n === 0x2A) S.mode = "pan";
      else if (n === 0x2B) { S.mode = "plugin"; S.page = 1; }
      else if (n === 0x2D && S.shift) { S.mode = "inst"; S.page = 1; }
      else if (n === 0x28 || n === 0x29 || n === 0x2C || n === 0x2D) S.mode = "other";
      else if (n === 0x5E) S.playing = true;
      else if (n === 0x5D) S.playing = false;
      else if (n === 0x50) S.saved = true;
      else if (n === 0x36) { var nt = { name: "Audio 0" + (S.tracks.length - 11), fader: Math.round(0.787 * 16383), mute: false, solo: false, rec: false, sel: true, pan: 0, inserts: [] }; S.tracks.forEach(function (x) { x.sel = false; }); S.tracks.push(nt); S.undo.push({ type: "add", t: nt }); }
      else if (n === 0x3B) { var sel = S.tracks.filter(function (x) { return x.sel; })[0]; if (sel) { var idx = S.tracks.indexOf(sel); S.tracks.splice(idx, 1); S.undo.push({ type: "del", t: sel, idx: idx }); } }
      else if (n === 0x3D) S.mixerOpened = true;
      else if (n === 0x51) { var u = S.undo.pop(); if (u && u.type === "add") S.tracks.splice(S.tracks.indexOf(u.t), 1); if (u && u.type === "del") S.tracks.splice(u.idx, 0, u.t); }
      S.offset = Math.min(S.offset, maxOff());
      feedback(); return;
    }
    if (st === 0xE0 && ch < 8) { var tf = strip(ch); if (tf) tf.fader = d[1] | (d[2] << 7); return; }
    if (st === 0xB0 && d[1] >= 0x10 && d[1] <= 0x17 && (S.mode === "plugin" || S.mode === "inst") && S.page === 1) {
      var v = d[1] - 0x10, tk = d[2] & 0x3F, dr = d[2] & 0x40 ? -1 : 1, selT = S.tracks.filter(function (x) { return x.sel; })[0];
      var clamp = function (x, hi) { return Math.max(0, Math.min(hi, x)); };
      if (S.mode === "plugin" && selT) {
        if (v === 0) S.plSlot = clamp(S.plSlot + dr * tk, 7);
        if (v === 2) { var ix = clamp(EFFECTS.indexOf(selT.inserts[S.plSlot] || "No Effect") + dr * tk, EFFECTS.length - 1); selT.inserts[S.plSlot] = ix ? EFFECTS[ix] : undefined; S.loads++; }
      }
      if (S.mode === "inst") {
        if (v === 0) S.rackSlot = clamp(S.rackSlot + dr * tk, 15);
        if (v === 2) { var iy = clamp(INSTRUMENTS.indexOf(S.rack[S.rackSlot] || "No VST Instrument") + dr * tk, INSTRUMENTS.length - 1); S.rack[S.rackSlot] = iy ? INSTRUMENTS[iy] : undefined; S.loads++; }
      }
      lcd(); return;
    }
    if (st === 0xB0 && d[1] >= 0x10 && d[1] <= 0x17) {
      var tp = strip(d[1] - 0x10); if (!tp || S.mode !== "pan") return;
      var ticks = d[2] & 0x3F, dir = d[2] & 0x40 ? -1 : 1;
      tp.pan = Math.max(-100, Math.min(100, tp.pan + dir * ticks * 2)); lcd(); return;
    }
  }
  navigator.requestMIDIAccess = function () { return Promise.resolve({ inputs: new Map([["i", appIn]]), outputs: new Map([["o", appOut]]), onstatechange: null }); };
  window.__mcu = { S: S, emit: emit, feedback: feedback, byName: function (n) { return S.tracks.filter(function (t) { return t.name === n; })[0]; } };
})();

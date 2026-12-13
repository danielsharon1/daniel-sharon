// Fake Cubase 11 acting as a Mackie Control host, for tests only. Modelled on what the real Cubase 11.0.41
// showed and sent in docs/qa/M1-probe.md (Cubase/Nuendo-mode button layout):
// - PAN: lower LCD row = channel names abbreviated to 6 characters ("Audi01"); upper row = header
//   "Pan  Left-Right  Page:01/02", replaced by values ("R5", "C") for 2 s after a V-Pot edit or while NAME/VALUE is on.
// - Selected-channel modes: lower row "<mode>  <full name>  Page:NN/NN"; PLUG-INS upper " IFX 1   No Effect",
//   MASTER " MFX 1 …", INSTRUMENT "  User    On       <instrument>", LAST (sends) pages Level / On / Pre / bus.
//   The bus page is blank after a page change; each NAME/VALUE press there alternates blank / names (M1-live-run-4.md).
// - F1–F5 open the "Add Track" dialog; nothing happens until it is confirmed (window.__mcu.confirm, or the plugin's
//   native confirm). MCU input that arrives while it is open is processed after it closes, as in Cubase.
// - Like Cubase, the LCD, LEDs and faders are sent only as changes against what the device is believed to show, and
//   the app connects to a display Cubase already drew (M1-live-run-5.md). MOTORS (0x4F) off/on resends the faders.
//   Faders are not echoed after the device moves one. SHIFT = 0x53, UNDO = 0x46.
// - Turning V-Pot 3 in PLUG-INS/MASTER loads plugins; Copilot must not do that, so it is counted in S.vpot3.
// - SHIFT + button 7 (0x44) puts the I/O busses (Stereo In, Stereo Out) on the strips, SHIFT + button 1 (0x3E) all
//   channels again (M1-probe-inserts.md §6). EDIT toggles Channel Settings of the selected channel; EDIT while SHIFT is
//   held is counted in S.shiftEdit (in Cubase it closes windows or opens "Save As"). S.loseShiftOnce: the next SHIFT
//   combination arrives without SHIFT (a lost view switch). S.selectorBehindOnce: the next plug-in selector opens
//   behind Channel Settings, so typed keys don't reach it until it is brought to the front (live run 15).
//   S.chsAutoCloseOnce / S.chsAutoClose = n: the next (n) Channel Settings windows close themselves 200 ms after opening; switching the strips back
//   to all channels (SHIFT+button 1) within 1.5 s of EDIT closes Stereo Out's window (live run 17; later it stays, live X05);
//   an open Channel Settings follows the channel SELECT picks (live X05); S.editDeaf: EDIT does nothing (live run 17).
(function () {
  var S = { tracks: [], offset: 0, mode: "pan", page: 1, values: false, valuesUntil: 0, playing: false, undo: [], redo: [], log: [],
    mixerOpen: false, saved: false, motors: true, shift: false, slot: 0, master: [], vpot3: 0, dialog: null, queue: [], nextFx: 1, masterHolder: {}, page1Turns: 0,
    view: "all", io: [], editors: [], shiftEdit: 0, results: null, lastQuery: {},
    // The project window's Transport Bar (probe P32): metronome ON and tempo 120 with the Tempo Track ON in a new project.
    // S.fg: the project window is in front (an activate or a click on it; Copilot's raise ends it). S.clickKeyDeaf: "C"
    // isn't the metronome's key command on this computer. S.tempoEdit: the tempo field's inline editor, open.
    // S.projW/projH: the project window's client size (Cubase hides the tempo section below ~1500 px: a click there hits
    // the click-settings button and opens Metronome Setup); S.coverBar: the Copilot window covers the bar; S.panel: the
    // floating Transport Panel (F2) is open.
    snap: true, metronome: true, precount: false, tempo: 120, tempoTrack: true, tempoEdit: null, fg: null, projW: 3440, projH: 1389, coverBar: false, panel: false, metronomeSetup: false };
  // Project Setup's dropdowns (probe P43)
  var SAMPLES = [
    { path: "C:\\Users\\d\\Documents\\Splice\\sounds\\packs\\Psy Trance Kit\\kicks\\PSY_Kick_Rolling_145_F.wav" },
    { path: "C:\\Users\\d\\Documents\\Splice\\sounds\\packs\\Psy Trance Kit\\bass\\PSY_145_bass_loop_Fm.wav" },
    { path: "C:\\Users\\d\\Documents\\Splice\\sounds\\packs\\Tech House\\drums\\TH_kick_punchy_C.wav" },
    { path: "C:\\Users\\d\\Documents\\Splice\\sounds\\packs\\Tech House\\loops\\TH_drum_loop_128_full.wav" },
    { path: "C:\\Users\\d\\Documents\\Splice\\sounds\\packs\\Vocals\\VOX_hey_shout_one_shot.wav" },
    { path: "C:\\Users\\d\\Music\\My Kicks\\kick_808_long.wav" },
  ];
  // Vortex Forge's engine (127.0.0.1:7865): S.forgeDown: not running (its Start-menu shortcut starts it); S.forgeFail: the job fails
  var FORGE_OUT = "C:\\Users\\d\\Music\\Vortex Forge\\";
  S.forge = { jobs: {}, posts: [] };
  var PS_ITEMS = { addConfig: ["Mono", "Stereo", "-", "LRCS", "-", "5.0", "5.1", "-", "More..."], sampleRate: ["44.100 kHz", "48.000 kHz", "88.200 kHz", "96.000 kHz", "-", "11.025 kHz", "22.050 kHz", "32.000 kHz", "64.000 kHz", "176.400 kHz", "192.000 kHz"],
    bitDepth: ["16 Bit", "24 Bit", "32 Bit", "32 Bit Float", "64 Bit Float"], fileType: ["Wave File", "Wave 64 File", "Broadcast Wave File", "AIFF File", "FLAC File", "MPEG 1 Layer 3 File"] };
  S.ps = { sampleRate: "44.100 kHz", bitDepth: "24 Bit", fileType: "Wave File" };
  // Preferences (probe P43): opens on the last-used page; Editing's checkboxes at x 343–358 with these tops
  var PREF_TOPS = [71, 136, 168, 200, 233, 265, 298, 363, 395, 428, 461];
  S.pref = { 71: true, 136: true, 461: true }; S.prefPage = "Transport";
  var PROJ = "Cubase Pro Project - Untitled1", PANEL = "Transport Panel", PW = { get w() { return S.projW; }, get h() { return S.projH; } };
  // what PrintWindow of the project window shows at (x, y): the Click and Tempo Track backgrounds, else the bar's grey
  function projPixel(x, y) {
    if (x >= 1830 && x <= 1910 && y >= 40 && y <= 100) return S.snap ? 0xE6E6E6 : 0x5A5A5A;   // Snap in the toolbar (live run 43)
    if (y >= PW.h - 20 && x >= PW.w - 262 && x <= PW.w - 236) return S.metronome ? (S.clickOn || 0x979798) : 0x4E4E4E;   // ON ≈ 151, OFF ≈ 78 (live run 33)
    if (y >= PW.h - 22 && x >= PW.w / 2 + 425 && x <= PW.w / 2 + 452) return S.tempoTrack ? 0xCECECF : 0x585A5C;
    if (y >= PW.h - 20 && x >= PW.w - 230 && x <= PW.w - 202) return S.precount ? 0x979798 : 0x565656;   // Precount, right of Click (probe P32: OFF 80–92)
    return 0x2A2C2E;
  }
  var abbrev = function (name) {        // "Audio 01" -> "Audi01", "TB-303 01" -> "TB-301", "FX 1-ValhallaVintageVerb" -> "FX1-Va"
    var m = name.match(/^(.*\S)\s+(\d+)$/);
    if (m) { var head = m[1].replace(/\s+/g, ""); return head.slice(0, Math.max(0, 6 - m[2].length)) + m[2]; }
    return name.replace(/\s+/g, "").slice(0, 6);
  };
  function mk(name, type, extra) {
    var t = { name: name, type: type || "audio", fader: Math.round(0.7 * 16383), mute: false, solo: false, rec: false, sel: false, pan: 0,
      inserts: [], sends: [], instrument: null };
    for (var i = 0; i < 8; i++) t.sends.push({ bus: null, on: false, level: "0.00" });
    for (var k in extra || {}) t[k] = extra[k];
    return t;
  }
  ["Kick", "Bass", "Lead Synth", "Pad Synth", "Hats", "Vocal Chop", "FX Riser", "HN2_kick_sharpie", "Snare", "Clap", "Perc Loop"].forEach(function (n) { S.tracks.push(mk(n)); });
  S.tracks.splice(8, 0, mk("TB-303 01", "instrument", { instrument: "TB-303" }));
  S.tracks.push(mk("FX 1-RoomWorks", "fx", { inserts: ["RoomWorks"] }));
  S.nextFx = 2;
  S.master[0] = "Copilot";   // the plugin itself sits on Stereo Out
  S.io = [mk("Stereo In", "input"), mk("Stereo Out", "output", { inserts: S.master })];
  var PN = window.__MCU_PORT_NAMES || { in: "Copilot MCU From Cubase", out: "Copilot MCU To Cubase" };
  var appIn = { name: PN.in, onmidimessage: null };
  var appOut = { name: PN.out, send: function (bytes) { var a = Array.prototype.slice.call(bytes); setTimeout(function () { host(a); }, 1); } };
  function emit(bytes) { if (S.dead) return;   // S.dead: loopMIDI gone, nothing reaches Copilot (live run 44)
 setTimeout(function () { if (appIn.onmidimessage) appIn.onmidimessage({ data: new Uint8Array(bytes) }); }, 1); }
  function maxOff() { return Math.max(0, S.tracks.length - 8); }
  function strip(i) { return S.view === "io" ? S.io[i] : S.tracks[S.offset + i]; }
  function selected() { return S.tracks.concat(S.io).filter(function (x) { return x.sel; })[0]; }
  function cells(list) { return list.map(function (x) { return (String(x || "") + "       ").slice(0, 7); }).join(""); }
  function center(x) { x = String(x); var p = Math.max(0, Math.floor((7 - x.length) / 2)); return (Array(p + 1).join(" ") + x + "       ").slice(0, 7); }
  function at(parts) { var r = Array(57).join(" ").split(""); parts.forEach(function (p) { for (var i = 0; i < p[1].length && p[0] + i < 56; i++) r[p[0] + i] = p[1][i]; }); return r.join(""); }
  function header(mode, name, page, pages) { return at([[0, mode], [16, name || ""], [45, "Page:" + ("0" + page).slice(-2) + "/" + ("0" + pages).slice(-2)]]); }
  function panText(v) { return v === 0 ? "C" : (v < 0 ? "L" : "R") + Math.abs(v); }
  function busName(t) { var m = t.name.match(/^FX (\d+)/); return m ? "FX " + m[1] + "-1" : t.name === "Stereo Out" ? "Stereo" : abbrev(t.name); }
  var OUTPUTS = [{ name: "Stereo Out", type: "output" }, { name: "Left-Stereo Out", type: "output" }];
  // "No Bus", then FX channels and groups, then the outputs; turning past either end stays there.
  function busList() { return [null].concat(S.tracks.filter(function (t) { return t.type === "fx" || t.type === "group"; }), OUTPUTS); }
  function routeValue(t, page) {
    if (page === 1) return t.out || "Stereo";
    if (page === 2) return t.monitor ? "On" : "Off";
    if (page === 3) return t.browse != null ? t.browse : t.input != null ? t.input : (t.type === "midi" ? "AllMID" : "Stereo");
    if (page === 4) return t.type === "midi" ? "" : ((t.gain || 0) === 0 ? "0.0dB" : (t.gain > 0 ? " " : "") + t.gain.toFixed(1) + "dB");
    return "Normal";
  }
  function lcd() {
    if (S.silentWhenEmpty && !S.tracks.length) return;   // no channels: Cubase writes no names at all (live run 35)
    var up = "", low = "", sel = selected(), showValues = S.values || Date.now() < S.valuesUntil;
    var names = []; for (var i = 0; i < 8; i++) names.push(strip(i) ? abbrev(strip(i).name) : "");
    if (S.mode === "pan" || S.mode === "first") {
      low = cells(names);
      // ROUTING (probe P47): values on the upper row after a turn (~1.2 s) or with NAME/VALUE on, else the header
      if (S.mode === "first") {
        if (showValues) { var rv = []; for (var ri = 0; ri < 8; ri++) rv.push(strip(ri) ? routeValue(strip(ri), S.page) : ""); up = rv.map(function (x) { return (x.slice(0, 6) + "       ").slice(0, 7); }).join(""); }
        else up = header("Routing", ["Output Bus", "Monitor", "Input Bus", "Input Gain", "Input Phase"][S.page - 1], S.page, 5);
      }
      else if (showValues) { var v = []; for (var j = 0; j < 8; j++) v.push(strip(j) ? center(panText(strip(j).pan)) : ""); up = v.map(function (x) { return (x + "       ").slice(0, 7); }).join(""); }
      else up = header("Pan", S.page === 1 ? "Left-Right" : "Front-Rear", S.page, 2);
    } else if ((S.mode === "plugins" || S.mode === "master") && S.page > 1 && slotFx()) {
      var pl = paramsOf(slotHolder(), S.slot, slotFx()), pc = [];
      for (var q = 0; q < 8; q++) { var pp = pl[(S.page - 2) * 8 + q]; pc.push(pp ? (S.values ? pval(pp) : pp.n) : ""); }
      up = pc.map(function (x) { return (x + "       ").slice(0, 7); }).join("");
      low = S.mode === "master" ? header("Master FX", slotFx(), S.page, pagesNow()) : header(slotFx(), sel ? sel.name : "", S.page, pagesNow());
    } else if (S.mode === "plugins" || S.mode === "master") {
      var list = S.mode === "master" ? S.master : (sel ? sel.inserts : []), fx = list[S.slot];
      var hOff = (S.mode === "master" ? S.masterHolder : sel) || {};
      up = fx ? at([[1, (S.mode === "master" ? "MFX " : "IFX ") + (S.slot + 1)], [9, hOff.off && hOff.off[S.slot] ? "Off" : "On"], [17, fx]]) : at([[1, (S.mode === "master" ? "MFX " : "IFX ") + (S.slot + 1)], [20, "No Effect"]]);
      low = S.mode === "master" ? header("Master FX", "", 1, pagesNow()) : header("Inserts", sel ? sel.name : "", 1, pagesNow());
    } else if (S.mode === "eqs") {
      // SHIFT+EQ (probe P48): "EQ  <channel>  Page:0N/02"; page 1 EQnGain EQnFreq, page 2 " EQ n Q" "EQ n On";
      // values on the upper row for ~1.2 s after a turn or with NAME/VALUE on
      var eqb = sel ? eqView(sel) : [], ec = [], showV = S.values || Date.now() < S.valuesUntil;
      for (var e = 0; e < 4; e++) {
        var bd = eqb[e]; if (!bd) { ec.push("", ""); continue; }
        if (S.page === 1) ec.push(showV ? gainText(bd.g) : "EQ" + (e + 1) + "Gain", showV ? freqText(bd.f) : "EQ" + (e + 1) + "Freq");
        else ec.push(showV ? "   " + bd.q.toFixed(1) : " EQ " + (e + 1) + " Q", showV ? (bd.on ? "   On" : "   Off") : "EQ " + (e + 1) + " On");
      }
      up = ec.map(function (x) { return (x + "       ").slice(0, 7); }).join("");
      low = header("EQ", sel ? sel.name : "", S.page, 2);
    } else if (S.mode === "qc") {
      // "VST QC  Retrologue 01- Instr  Page:01/01", the 8 QC names cut to 7 characters, values after a turn (P48)
      var qs = sel && sel.instrument ? qcView(sel) : [], showQ = S.values || Date.now() < S.valuesUntil;
      up = [0, 1, 2, 3, 4, 5, 6, 7].map(function (k) { var x = qs[k]; return ((x ? (showQ ? "  " + x.v : x.n) : "") + "       ").slice(0, 7); }).join("");
      low = header("VST QC", sel ? sel.name + (sel.instrument ? "- Instr" : "") : "", 1, 1);
    } else if (S.mode === "dynfx") {
      // Channel Strip (P48): page 1 "  Gate    " (V1 category), "On"/"Off" (V2), the module (V3) or "Not Loaded";
      // page 2 the module's parameters (labels, values with NAME/VALUE on); lower row "ChanStrip  <channel>  Page"
      var mod = stripMod(), st = sel ? stripView(sel) : null;
      if (S.page === 1) { up = at([[2, STRIP_CATS[S.stripCat]], [9, st && st.on ? "On" : "Off"], [17, STRIP_CATS[S.stripCat] === "EQ" ? "" : mod ? mod.name : "Not Loaded"]]); low = header("ChanStrip", sel ? sel.name : "", 1, mod && !mod.noPage && !(S.stripBusyUntil && Date.now() < S.stripBusyUntil) ? 2 : 1); }
      else if (mod) { up = mod.params.map(function (pp) { return ((S.values ? pp.v.toFixed(1) : pp.n) + "       ").slice(0, 7); }).join(""); low = header((mod.shown || mod.name).slice(0, 16), sel ? sel.name : "", 2, 2); }
    } else if (S.mode === "eq") {
      up = "EQ1FreqEQ1GainEQ2FreqEQ2GainEQ3FreqEQ3GainEQ4FreqEQ4Gain"; low = header("EQFlip", sel ? sel.name : "", 1, 1);
    } else if (S.mode === "instrument" && S.page > 1 && sel && sel.instrument) {
      var il = instParams(sel), ic = [];
      for (var iq = 0; iq < 8; iq++) { var ip = il[(S.page - 2) * 8 + iq]; ic.push(ip ? (S.values ? (ip.unit === "i" ? String(ip.v) : ip.unit === "" ? String(Math.round(ip.v * 100) / 100) : pval(ip)) : ip.n) : ""); }
      up = ic.map(function (x) { return (x + "       ").slice(0, 7); }).join("");
      low = header("Instrument", sel.name + "- Instr", S.page, instPages());
    } else if (S.mode === "instrument") {
      up = sel && sel.instrument ? at([[2, "User"], [10, "On"], [19, sel.instrument]]) : at([[2, "User"], [19, "No VST Instrument"]]);
      low = header("Instrument", sel ? sel.name : "", 1, sel && sel.instrument ? instPages() : 1);
    } else if (S.mode === "last") {
      var c = [];
      for (var k = 0; k < 8; k++) {
        var sd = sel && sel.type !== "fx" ? sel.sends[k] : null;
        if (!sd) { c.push(""); continue; }
        // Measured (M1-probe-sends.md): labels with NAME/VALUE off, values with it on; the bus page is blank while it is on.
        if (S.page === 1) c.push(center(S.values ? (typeof sd.level === "number" ? sd.level.toFixed(2) : sd.level) : "Level"));
        else if (S.page === 2) c.push(S.values && !S.p2Shown ? "" : center(S.values ? (sd.on ? "On" : "Off") : "On"));   // not redrawn after a page change (M1-live-run-6.md)
        else if (S.page === 3) c.push(center(S.values ? (sd.pre ? "Pre" : "Post") : "Pre"));
        else c.push(!S.busShown ? "" : sd.bus ? busName(sd.bus) : "No Bus");   // blank after a page change; NAME/VALUE alternates it
      }
      up = c.map(function (x) { return (x + "       ").slice(0, 7); }).join("");
      low = header("FX Send", sel ? sel.name : "", S.page, 4);
    } else { up = header(S.mode.toUpperCase(), "", 1, 1); low = cells(names); }
    var text = ((up + Array(57).join(" ")).slice(0, 56) + (low + Array(57).join(" ")).slice(0, 56)).replace(/[^\x00-\x7F]/g, "?");   // 7-bit LCD
    // Like Cubase, send only what differs from what the device is believed to show (runs of changed characters).
    if (shown.lcd === null) { shown.lcd = text; return; }   // first call: the display a previous client already had
    for (var a = 0; a < 112;) {
      if (text[a] === shown.lcd[a]) { a++; continue; }
      var z = a; while (z < 112 && text[z] !== shown.lcd[z]) z++;
      var bytes = [0xF0, 0, 0, 0x66, 0x14, 0x12, a];
      for (var n = a; n < z; n++) bytes.push(text.charCodeAt(n) & 0x7F);
      bytes.push(0xF7); emit(bytes); a = z;
    }
    shown.lcd = text;
  }
  // LEDs and faders are also sent only when they change (initially: what an earlier client already showed).
  var shown = { lcd: null, led: null, fader: null };
  function led(n, v) { if (shown.led[n] !== v) { shown.led[n] = v; emit([0x90, n, v]); } }
  function fader(i, f, force) { if (force || shown.fader[i] !== f) { shown.fader[i] = f; emit([0xE0 | i, f & 0x7F, f >> 7]); } }
  function feedback(forceFaders) {
    lcd();
    var first = shown.led === null; if (first) { shown.led = {}; shown.fader = []; }
    for (var i = 0; i < 8; i++) {
      var t = strip(i), f = t ? t.fader : 0;
      if (first) { shown.led[0x10 + i] = t && t.mute ? 127 : 0; shown.led[0x08 + i] = t && t.solo ? 127 : 0; shown.led[i] = t && t.rec ? 127 : 0; shown.led[0x18 + i] = t && t.sel ? 127 : 0; shown.fader[i] = f; continue; }
      led(0x10 + i, t && t.mute ? 127 : 0); led(0x08 + i, t && t.solo ? 127 : 0); led(0x00 + i, t && t.rec ? 127 : 0); led(0x18 + i, t && t.sel ? 127 : 0);
      fader(i, f, forceFaders);
    }
    fader(8, S.io[1].fader, forceFaders);   // the master fader (Stereo Out)
    if (first) shown.led[0x5E] = S.playing ? 127 : 0; else led(0x5E, S.playing ? 127 : 0);
    // the RUDE SOLO light (0x73): on while any track is soloed
    var anySolo = S.tracks.some(function (t) { return t.solo; });
    var selT = selected(), extra = { 0x73: anySolo, 0x56: S.cycle, 0x57: S.punch, 0x4A: selT && selT.autoRead, 0x4B: selT && selT.autoWrite };
    Object.keys(extra).forEach(function (k) { var v = extra[k] ? 127 : 0; if (first) shown.led[k] = v; else led(+k, v); });
  }
  // Plug-in parameters on PLUG-INS / MASTER pages 02.. (M1-probe-params-presets.md): 8 per page, 7-character names,
  // values with NAME/VALUE on; one V-Pot tick = 1/128 of the range.
  var PDEF = {
    StereoDelay: [["Bypass", "b", 0], ["Delay1", "ms", 150, 0, 5000], ["TempoS1", "b", 1], ["SyncNo1", "t", "1 / 1"], ["Feedba1", "%", 50], ["Mix1", "%", 50], ["Pan1", "%", -100, -100, 100], ["Filter1", "Hz", 50, 0, 100],
      ["Filter1", "b", 1], ["Filter1", "", 15, 0, 100], ["Filter1", "b", 1], ["Delay2", "ms", 550, 0, 5000], ["TempoS2", "b", 1], ["SyncNo2", "t", "1 / 1"], ["Feedba2", "%", 50], ["Mix2", "%", 50], ["Pan2", "%", 100, -100, 100]],
    "Brickwall Limiter": [["Thresho", "dB", -3, -20, 0], ["Release", "ms", 5, 3, 1000], ["AutoRel", "b", 0], ["Bypass", "b", 0], ["Link", "b", 1], ["GainRed", "", 0, 0, 0]],
    Compressor: [["Thresho", "dB", -20, -60, 0], ["Ratio", "", 2, 1, 8], ["Attack", "ms", 1, 0.1, 100], ["Release", "ms", 500, 10, 1000], ["MakeUp", "dB", 0, 0, 24], ["Mix", "%", 100], ["Bypass", "b", 0]],
    // live run 58: Daniel's ValhallaRoom, 20 parameters as Cubase names them (two pairs share a name)
    ValhallaRoom: [["mix", "", 100], ["predela", "", 10, 0, 500], ["decay", "s", 2, 0.1, 100, "log"], ["HighCut", "", 8000, 20, 20000], ["earlyLa", "", 50], ["lateSiz", "", 0.5, 0, 1], ["lateCro", "", 1, 0, 1], ["lateMod", "Hz", 0.5, 0, 10],
      ["lateMod", "", 0.5, 0, 1], ["RTBassM", "X", 1, 0.25, 4], ["RTXover", "", 1000, 100, 10000], ["RTHighM", "X", 0.5, 0.25, 1], ["RTHighX", "", 8000, 1000, 20000], ["earlySi", "", 30, 0, 100], ["earlyCr", "", 0.1, 0, 1], ["earlyMo", "Hz", 0.5, 0, 10],
      ["earlyMo", "", 0, 0, 1], ["earlySe", "", 0, 0, 100], ["diffusi", "", 1, 0, 1], ["type", "t", "LargeR"]],
    RoomWorks: [["PreDela", "ms", 0, 0, 500], ["Size", "%", 50], ["Decay", "s", 2, 0.1, 20], ["Mix", "%", 50], ["Bypass", "b", 0]],
    ValhallaDelay: [["Mix", "%", 50], ["DelaySt", "t", "Single"], ["DelayLS", "t", "Msec"], ["DelayLN", "t", "1/16"], ["DelayL_", "", 300, 0, 5000], ["DelayRS", "t", "Msec"], ["DelayRN", "t", "1/16"], ["DelayR_", "", 300, 0, 5000],
      ["DelaySp", "ms", 0, 0, 100], ["DelaySp", "%", 0], ["DelayRa", "%", 61.8], ["RepeatS", "t", "Swell"], ["TapA", "b", 1], ["TapB", "b", 1], ["TapC", "b", 1], ["TapD", "b", 1], ["Feedbac", "%", 70], ["Width", "", 100, 0, 100], ["DriveIn", "dB", 0, -12, 12], ["Diffusi", "%", 0], ["ModRate", "Hz", 0.5, 0, 10], ["Damping", "%", 40]],
    // live run 59: plug-ins Copilot had not seen, as Cubase names their parameters
    "FabFilter Pro-C 2": [["Thresho", "dB", -18, -60, 0], ["Ratio", "", 4, 1, 100], ["Attack", "ms", 10, 0.005, 250], ["Release", "ms", 100, 10, 2500], ["Knee", "dB", 12, 0, 72], ["Range", "dB", 60, 0, 60], ["Lookahd", "ms", 0, 0, 20], ["OutGain", "dB", 0, -36, 36]],
    "Pro-Q 3": [["Band1En", "b", 0], ["Band1Fr", "Hz", 1000, 10, 30000], ["Band1Ga", "dB", 0, -30, 30], ["Band1Q", "", 1, 0.025, 40], ["Band1Us", "b", 0], ["OutputL", "dB", 0, -36, 36], ["OutputP", "%", 0, -100, 100], ["OutputS", "%", 100, 0, 200]],
    "Saturn 2": [["Drive", "%", 20], ["Mix", "%", 100], ["Output", "dB", 0, -36, 36], ["Style", "t", "Tape"], ["Feedbac", "%", 0], ["Dynamic", "%", 0], ["Tone", "%", 50], ["HQ", "b", 0]],
    "Fresh Air": [["Mid Air", "%", 0], ["HighAir", "%", 0], ["Trim", "dB", 0, -12, 12], ["Bypass", "b", 0]],
    bx_opto: [["Compres", "%", 30], ["Out", "", 0, -12, 12], ["Mix", "%", 100], ["Pump", "%", 0], ["SC-HP", "Hz", 20, 20, 500], ["Bypass", "b", 0]],
    DC1A3: [["Input", "dB", 0, -24, 24], ["Output", "dB", 0, -24, 24], ["Mode", "t", "Normal"]],
  };
  PDEF["FabFilter Pro-Q 3"] = PDEF["Pro-Q 3"];   // one plug-in under its two names (VST3, VST2), as in Cubase
  // M1 sweep: MCompressor has no Mix ("Mix" fuzzy-matched its "Maximiz" switch)
  PDEF.MCompressor = [["Gain", "dB", 0, -24, 24], ["Outputg", "dB", 0, -24, 24], ["Attack", "ms", 10, 0, 500], ["Release", "ms", 100, 1, 2000], ["RMSleng", "ms", 10, 0, 100], ["Thresho", "dB", -20, -60, 0], ["Ratio", "", 4, 1, 20],
    ["Kneemod", "t", "Soft"], ["Kneesiz", "dB", 6, 0, 24], ["Linkcha", "b", 0], ["Maximiz", "b", 0], ["Bypass", "b", 0]];
  // M1 sweep: no Mix; Dry/Out the last of page 2, Wet/Out the first of page 3 (a filtered read stopped at page 2)
  PDEF["Baby Comeback"] = [["DelayTi", "t", "1/8"], ["DelayTm", "", 250, 1, 2000], ["DelayMo", "t", "Dotted"], ["Feedbac", "", 50, 0, 100], ["Ping-Po", "b", 0], ["Flavor", "t", "Wide"], ["Ducker", "", 0, 0, 100],
    ["Dry/Out", "", 100, 0, 200], ["Wet/Out", "", 100, 0, 200], ["Backgro", "t", "Dark"], ["Bypass", "b", 0]];
  // M1 sweep batch 7: Replika's Mix shows "75%/25" and a raise went to "0%/100"
  PDEF["Pro-MB"] = [["Mix", "%", 100, 0, 200], ["OutputL", "dB", 0, -36, 36], ["Bypass", "b", 0]];   // its Mix goes to 200 %
  PDEF["Shadow Hills Mastering Compressor"] = [["Thresho", "dB", 0, -20, 0], ["Ratio", "t", "2:1"], ["Bypass", "b", 0]];
  PDEF.ShadowHillsMastering = PDEF["Shadow Hills Mastering Compressor"];   // the slot's name
  PDEF["Voltage Modular FX"] = [["Knob 1", "%", 50], ["Knob 2", "%", 50], ["Bypass", "b", 0]];
  PDEF["BC Chorus 4 VST(Mono)"] = [["Rate", "Hz", 1, 0, 10], ["Depth", "%", 50], ["Mix", "%", 50]];
  PDEF["TR5 One"] = [["Bypass", "b", 0]];   // only Bypass, as MODO BASS 2 (instruments batch 2)
  PDEF.Supercharger = [["Mix", "sc", 0, 0, 100], ["Compres", "%", 50], ["Bypass", "b", 0]];   // "100% /": the dry side, cut
  PDEF.Replika = [["Mix", "dw", 25, 0, 100], ["Feedbac", "%", 50], ["Bypass", "b", 0]];
  function pnew(fx) { return (PDEF[fx] || []).map(function (d) { return { n: d[0], unit: d[1], v: d[2], min: d[3] != null ? d[3] : 0, max: d[4] != null ? d[4] : 100, log: d[5] === "log" }; }); }
  function paramsOf(holder, slot, fx) { holder.params = holder.params || {}; var p = holder.params[slot]; if (!p || p.fx !== fx) { p = holder.params[slot] = { fx: fx, list: pnew(fx) }; } return p.list; }
  function pval(p) {
    if (p.unit === "b") return p.v ? "On" : "Off"; if (p.unit === "t") return p.v;
    if (p.unit === "sc") return p.v === 0 ? "100% /" : (100 - p.v).toFixed(0) + "%/" + p.v.toFixed(0);   // Supercharger: cut at 100 %; the knob raises the second side
    if (p.unit === "dw") return (100 - p.v).toFixed(0) + "%/" + p.v.toFixed(0);   // Replika's Dry/Wet: the knob raises the wet side
    var x = Math.abs(p.v) >= 100 ? p.v.toFixed(0) : p.log || p.unit === "" || p.unit === "X" ? p.v.toFixed(2) : p.v.toFixed(1);
    return x + (p.unit === "%" ? " %" : p.unit === "dB" ? " dB" : p.unit === "ms" ? " ms" : p.unit === "Hz" ? " Hz" : p.unit === "s" ? " s" : p.unit === "X" ? " X" : "");
  }
  function slotHolder() { var sel = selected(); return S.mode === "master" ? S.masterHolder : sel; }
  function slotFx() { var h = slotHolder(); var list = S.mode === "master" ? S.master : (h ? h.inserts : []); return list[S.slot]; }
  function pagesNow() { var fx = slotFx(); return fx ? 1 + Math.ceil(paramsOf(slotHolder(), S.slot, fx).length / 8) : 1; }
  // INSTRUMENT mode pages (live run 58, D3): page 01 the header, page 02 the 8 Quick Controls, pages 03.. every
  // parameter of the instrument, 8 per page. "i": a stepped value (Serum's Unison 1..16) that moves only after enough ticks.
  var IDEF = {
    Serum: [["AUniBle", "%", 75], ["A Warp", "%", 0], ["ACoarse", "", 0, -36, 36], ["A WTPos", "", 1, 1, 256], ["ARandPh", "%", 100], ["A Phase", "%", 0], ["B Vol", "%", 75], ["B Pan", "%", 0, -100, 100],
      ["Porta", "ms", 0, 0, 1000], ["Fil Cut", "Hz", 1000, 20, 20000], ["Fil Res", "%", 10], ["Env1 At", "ms", 1, 0, 10000], ["Env1 De", "ms", 500, 0, 10000], ["Env1 Su", "%", 100], ["Env1 Re", "ms", 15, 0, 10000], ["LFO1 Ra", "Hz", 2, 0.01, 50],
      ["BUnison", "i", 1, 1, 16], ["BUniDet", "%", 25]],
  };
  IDEF["T-Force Alpha Plus x64"] = [["LFO2Pha", "", 0], ["LFO2Fre", "", 12], ["OSC1Oct", "", 0, -3, 3], ["OSC2Oct", "", 0, -3, 3], ["MainVol", "", 50], ["PortaMo", "", 0, 0, 1], ["PortTim", "", 0]];
  IDEF["T-Force Alpha Plus64"] = IDEF["T-Force Alpha Plus x64"];
  IDEF["Groove Agent SE"] = [["Volume", "%", 80], ["Tune", "", 0, -100, 100], ["Automat", "", 0, 0, 1], ["Automat", "", 0, 0, 1], ["Automat", "", 0, 0, 1]];   // unnamed automation slots (live)
  function instParams(t) {
    if (!t.iparams) {
      var q = qcOf(t).map(function (x) { if (x.unit == null) { x.unit = ""; x.min = 0; x.max = x.n === "FilterC" ? 22000 : 100; } return x; });
      var rest = (IDEF[t.instrument] || [["Volume", "%", 80], ["Tune", "", 0, -100, 100]]).map(function (d) { return { n: d[0], unit: d[1], v: d[2], raw: d[2], min: d[3] != null ? d[3] : 0, max: d[4] != null ? d[4] : 100 }; });
      while (q.length < 8) q.push(null);
      t.iparams = q.concat(rest);
    }
    return t.iparams;
  }
  function instPages() { var sel = selected(); return sel && sel.instrument ? 1 + Math.ceil(instParams(sel).length / 8) : 1; }
  function posKey(p) { return ((p[0] * 16 + p[1]) * 16 + p[2]) * 1000 + p[3]; }
  function playFromHere() { var p = (S.pos || [1, 1, 1, 0]).slice(), L = S.leftLoc || [1, 1, 1, 0], R = S.rightLoc || [5, 1, 1, 0]; S.playFrom = p; S.cycleRunIn = !!(S.cycle && posKey(L) < posKey(R) && posKey(p) < posKey(L)); }
  function removeMany(list) { var removed = list.map(function (x) { return { t: x, idx: S.tracks.indexOf(x) }; }).sort(function (a, b) { return a.idx - b.idx; }); for (var i = removed.length - 1; i >= 0; i--) S.tracks.splice(removed[i].idx, 1); S.undo.push({ type: "delmany", list: removed }); lcd(); }
  function selectOnly(t) { S.tracks.concat(S.io).forEach(function (x) { x.sel = false; }); if (t) t.sel = true; }
  function addTrack(type, choice, name) {
    var count = S.tracks.filter(function (x) { return x.type === type; }).length + 1, nn = ("0" + count).slice(-2), t;
    if (type === "instrument") { var inst = choice || "TB-303"; t = mk(inst.replace(/ x64$/, "64") + " " + nn, "instrument", { instrument: inst }); S.editors.push(("0" + (S.tracks.filter(function (x) { return x.type === "instrument"; }).length + 1)).slice(-2) + " - " + inst); }
    else if (type === "fx") { var eff = choice || null; t = mk("FX " + S.nextFx++ + (eff ? "-" + eff : ""), "fx", { inserts: eff ? [eff] : [] }); }
    else if (type === "group") t = mk("Group " + nn, "group", { config: S.addConfig || "Mono" });
    else if (type === "midi") t = mk("MIDI " + nn, "midi");
    else t = mk("Audio " + nn, "audio");
    t.fader = Math.round(0.787 * 16383);
    if (name) t.name = name;
    S.tracks.push(t); selectOnly(t); S.undo.push({ type: "add", t: t }); S.redo = [];
    S.offset = Math.min(Math.max(S.offset, S.tracks.length - 8), maxOff());
  }
  var DIALOG_TYPES = { 0x36: "audio", 0x37: "instrument", 0x38: "midi", 0x39: "group", 0x3A: "fx" };
  function confirm(choice) {
    if (S.addTrackMenu) { (S.special = S.special || []).push(S.addTrackMenu); S.undo.push({ type: "special" }); S.addTrackMenu = null; return; }   // Add Track opened by a menu item (live run 42)
    if (!S.dialog) return false;
    var d = S.dialog; S.dialog = null; addTrack(d.type, choice, d.name); feedback();
    var q = S.queue; S.queue = []; q.forEach(host);
    return true;
  }
  function host(d) {
    if (S.dialog) { S.queue.push(d); return; }
    // Cubase busy loading a heavy plugin (S.busyAfterInsert ms after an insert): MCU input waits, in order, and the
    // display keeps showing what it showed (live run 23: the PAN page while Replika loaded).
    if (Date.now() < (S.busyUntil || 0)) { S.busyQueue = S.busyQueue || []; S.busyQueue.push(d); if (S.busyQueue.length === 1) setTimeout(function () { var q = S.busyQueue; S.busyQueue = []; q.forEach(host); }, S.busyUntil - Date.now() + 5); return; }
    S.log.push(d);
    var st = d[0] & 0xF0, ch = d[0] & 0x0F;
    if (d[0] === 0xF0) return;
    if (st === 0x90 && d[1] === 0x53) { S.shift = d[2] > 0 && !S.loseShiftOnce; if (d[2] === 0 && S.loseShiftOnce) S.loseShiftOnce = false; return; }
    if (st === 0x90 && d[2] > 0) {
      var n = d[1];
      if (n === 0x30 || n === 0x31) {
        var pages = S.mode === "pan" ? 2 : S.mode === "first" ? 5 : S.mode === "last" ? 4 : S.mode === "eqs" ? 2 : S.mode === "dynfx" ? (stripMod() && !stripMod().noPage && !(S.stripBusyUntil && Date.now() < S.stripBusyUntil) ? 2 : 1) : (S.mode === "plugins" || S.mode === "master") ? pagesNow() : S.mode === "instrument" ? instPages() : 1;
        S.page = Math.max(1, Math.min(pages, S.page + (n === 0x31 ? 1 : -1))); if (S.mode === "first") S.firstPage = S.page; S.busShown = false; S.p2Shown = false; lcd(); return;
      }
      if (n === 0x34) { S.values = !S.values; if (S.mode === "last" && S.page === 4) S.busShown = !S.busShown; lcd(); return; }
      if (n < 0x20) {
        var t = strip(n & 7); if (!t) return;
        var kind = ["rec", "solo", "mute", "sel"][n >> 3];
        if (kind === "sel") { if (S.selectAdds) t.sel = !t.sel; else selectOnly(t); if (S.chs && !S.chs.editing && !S.chs.title && t.sel) S.chs.track = t; } else t[kind] = !t[kind];   // Channel Settings follows the selection (live X05)   // S.selectAdds: SELECT adds to the selection (live run 38)
        feedback(); return;
      }
      if (n >= 0x68 && n <= 0x70) return;
      if (n >= 0x3E && n <= 0x45 && S.shift) {
        if (n === 0x44) S.view = "io";
        // right after EDIT it closes Stereo Out's window (live run 17); seconds later it doesn't (live X05)
        if (n === 0x3E) { S.view = "all"; if (S.chs && S.io.indexOf(S.chs.track) >= 0 && Date.now() - (S.chs.at || 0) < 1500) { S.chs = null; if (S.selector && S.selector.cs) S.selector = null; } }
        feedback(); return;
      }
      if (DIALOG_TYPES[n]) { S.dialog = { title: "Add Track", type: DIALOG_TYPES[n], readyAt: Date.now() + (S.childrenAfter || 0) }; return; }
      if (n === 0x2E) S.offset = Math.max(0, S.offset - (S.shift ? 1 : 8));
      else if (n === 0x2F) S.offset = Math.min(maxOff(), S.offset + (S.shift ? 1 : 8));
      else if (n === 0x2A) { S.mode = "pan"; S.page = 1; }
      else if (n === 0x28) { S.mode = "first"; S.page = S.firstPage || 1; }   // ROUTING re-enters on the last page used (P47)
      else if (n === 0x29) { S.mode = "last"; S.page = 1; }
      else if (n === 0x2B) { S.mode = "plugins"; S.page = 1; S.slot = 0; }
      else if (n === 0x51 && S.shift) { S.mode = "qc"; S.page = 1; }   // SHIFT+MASTER: the VST Quick Controls (probe P48)
      else if (n === 0x51) { S.mode = "master"; S.page = 1; S.slot = 0; }
      else if (n === 0x50) { S.mode = S.shift ? "rack" : "instrument"; S.page = 1; }
      else if (n === 0x2C || n === 0x2D) { S.mode = n === 0x2C ? (S.shift ? "eqs" : "eq") : "dynfx"; S.page = 1; S.stripCat = 0; S.stripFresh = false; }   // the category starts at Gate on each entry (P48)
      // S.playFrom: where playback started; S.cycleRunIn: Cycle on and started before L, so Cubase plays on to R first and
      // only then loops L–R (live run 62: from bar 17 with the cycle on 21–29)
      else if (n === 0x5E) { S.playing = true; playFromHere(); }
      else if (n === 0x5D) S.playing = false;
      else if (n === 0x5F) S.recordPresses = (S.recordPresses || 0) + 1;
      else if (n === 0x52) S.tracks.forEach(function (t) { if (S.shift) t.mute = false; else t.solo = false; });   // SOLO DEFEAT (SHIFT: every mute off)
      else if (n === 0x48) S.saved = true;
      else if (n === 0x4E) S.mixerOpen = !S.mixerOpen;
      else if (n === 0x33 && S.shift) S.shiftEdit++;
      else if (n === 0x33 && S.editDeaf) S.editIgnored = (S.editIgnored || 0) + 1;
      else if (n === 0x33) {
        S.chs = S.chs ? null : (function () { var t = selected(); return t ? { track: t, editing: false, at: Date.now() } : null; })();
        if (!S.chs && S.selector && S.selector.cs) S.selector = null;
        if (S.chs && S.chsAutoCloseOnce) { S.chsAutoCloseOnce = false; S.chsAutoClose = (S.chsAutoClose || 0) + 1; }
        if (S.chs && S.chsAutoClose > 0) { S.chsAutoClose--; var opened = S.chs; setTimeout(function () { if (S.chs === opened) S.chs = null; }, 200); }
      }
      else if (n === 0x4F) { S.motors = !S.motors; if (S.motors) { feedback(true); return; } }
      else if (n === 0x3B && S.modal) { }   // Cubase is waiting for its question
      else if (n === 0x3B && S.folderSel) { removeMany(S.tracks.filter(function (x) { return /^FX\s*\d/i.test(x.name) || x.sel; })); S.folderSel = false; }   // S.folderSel: the "FX Channels" folder is selected (no strip): it goes with its FX channels (live run 39)
      else if (n === 0x3B && S.selectAdds && S.tracks.filter(function (x) { return x.sel; }).length > 1) removeMany(S.tracks.filter(function (x) { return x.sel; }));   // every selected track goes, one undo step
      else if (n === 0x3B && selected() && S.askOnData && selected().inserts.some(Boolean)) S.modal = { title: "Cubase Pro", track: selected() };   // a track with data: Cubase asks first (live run 37)
      else if (n === 0x3B) { var sel = selected(); if (sel) { var del = function () { var idx = S.tracks.indexOf(sel); if (idx < 0) return; S.tracks.splice(idx, 1); S.undo.push({ type: "del", t: sel, idx: idx }); if (!S.staleDelete) lcd(); /* S.staleDelete: the display keeps the old name until it is written again */ }; if (S.removeDelayMs) setTimeout(del, S.removeDelayMs); else del(); } }   // S.removeDelayMs: the strip goes a moment later (live run 32)
      else if (n === 0x46) { var u = S.undo.pop(); if (u) { S.redo.push(u); if (u.type === "add") S.tracks.splice(S.tracks.indexOf(u.t), 1); if (u.type === "del") S.tracks.splice(u.idx, 0, u.t); if (u.type === "delmany") u.list.forEach(function (e) { S.tracks.splice(e.idx, 0, e.t); }); } }
      // Cycle, Punch In, markers, automation Read/Write of the selected channel (SHIFT: all), locators (SHIFT: set)
      else if (n === 0x56) S.cycle = !S.cycle;
      else if (n === 0x57) S.punch = !S.punch;
      else if (n === 0x59) { (S.markers = S.markers || []).push((S.pos || [1, 1, 1, 0]).slice()); S.undo.push({ type: "marker" }); }
      // Locate Next / Previous Marker: the cursor to the nearest marker after / before it (it stays when there is none)
      else if (n === 0x5A || n === 0x58) { var key = function (p) { return ((p[0] * 16 + p[1]) * 16 + p[2]) * 1000 + p[3]; }, cur = key(S.pos || [1, 1, 1, 0]);
        var ms = (S.markers || []).filter(Array.isArray).slice().sort(function (a, b) { return key(a) - key(b); });
        // as Cubase (tester AE06b): past the last marker "next" wraps to the first one, before the first "previous" goes to the start
        var to = n === 0x5A ? ms.find(function (p) { return key(p) > cur; }) || ms[0] : ms.filter(function (p) { return key(p) < cur; }).pop() || [1, 1, 1, 0];
        if (to) S.pos = to.slice(); }
      else if (n === 0x4A || n === 0x4B) { var k = n === 0x4A ? "autoRead" : "autoWrite", sl = selected(), list = S.shift ? S.tracks : sl ? [sl] : []; var v = !(sl && sl[k]); list.forEach(function (x) { x[k] = v; }); }
      // a new project's locators: bars 1 and 5 (Copilot reads them by locating there)
      else if (n === 0x54 || n === 0x55) { if (S.shift) S[n === 0x54 ? "leftLoc" : "rightLoc"] = S.pos ? S.pos.slice() : [1, 1, 1, 0]; else { S.cursor = S[n === 0x54 ? "leftLoc" : "rightLoc"] || (n === 0x54 ? [1, 1, 1, 0] : [5, 1, 1, 0]); if (Array.isArray(S.cursor)) S.pos = S.cursor.slice(); if (S.playing) playFromHere(); } }   // a locate while playing: playback goes on from there
      else if (n === 0x47) { var r = S.redo.pop(); if (r) { S.undo.push(r); if (r.type === "add") S.tracks.push(r.t); if (r.type === "del") S.tracks.splice(S.tracks.indexOf(r.t), 1); } }
      S.offset = Math.min(S.offset, maxOff());
      feedback(); return;
    }
    if (st === 0xE0 && ch === 8) { S.io[1].fader = d[1] | (d[2] << 7); if (shown.fader) shown.fader[8] = S.io[1].fader; return; }
    if (st === 0xE0 && ch < 8) { var tf = strip(ch); if (tf) { tf.fader = d[1] | (d[2] << 7); if (shown.fader) shown.fader[ch] = tf.fader; } return; }
    if (st === 0xB0 && d[1] >= 0x10 && d[1] <= 0x17) {
      var v = d[1] - 0x10, dir = d[2] & 0x40 ? -1 : 1, ticks = d[2] & 0x3F, selT = selected();
      if (S.mode === "first") {
        var tr = strip(v); if (!tr) return;
        if (S.page === 2) tr.monitor = dir > 0;
        // live run 46: a MIDI input is only browsed while the values show; Cubase takes it when the header comes back,
        // and leaving ROUTING before that drops it (the LCD showed V49, the Inspector stayed on All MIDI Inputs)
        if (S.page === 3) { var lst = tr.type === "midi" ? ["NotCon", "AllMID", "ChordP", "   V49", "MIDIIN", "Focusr"] : ["No Bus", "Stereo"]; var cur = lst.indexOf(routeValue(tr, 3)); tr[tr.type === "midi" ? "browse" : "input"] = lst[Math.max(0, Math.min(lst.length - 1, (cur < 0 ? 1 : cur) + dir * ticks))]; }
        if (S.page === 4 && tr.type !== "midi") tr.gain = Math.max(-24, Math.min(24, Math.round(((tr.gain || 0) + dir * ticks * 0.75) * 100) / 100));   // ~0.75 dB a tick (live run 46)
        if (S.page === 1) { var ol = ["Stereo", "Left-S", "Group1"].concat(S.tracks.filter(function (g) { return g.type === "group"; }).map(function (g) { return abbrev(g.name); }).filter(function (n) { return n !== "Group1"; })); var oc = ol.indexOf(tr.out || "Stereo"); tr.out = ol[Math.max(0, Math.min(ol.length - 1, oc + dir * ticks))]; }
        S.valuesUntil = Date.now() + 1200; lcd();
        setTimeout(function () {
          if (Date.now() < S.valuesUntil) return;
          S.tracks.forEach(function (x) { if (x.browse != null) { if (S.mode === "first" && S.page === 3) x.input = x.browse; x.browse = null; } });
          lcd();
        }, 1300);
        return;
      }
      if (S.mode === "pan") { var tp = strip(v); if (!tp) return; tp.pan = Math.max(-100, Math.min(100, tp.pan + dir * ticks * 2)); S.valuesUntil = Date.now() + 2000; lcd(); setTimeout(lcd, 2100); return; }
      if (S.mode === "instrument" && S.page > 1 && selT && selT.instrument) {
        var ix = instParams(selT)[(S.page - 2) * 8 + v]; if (!ix) return;
        if (ix.unit === "i") { ix.raw = Math.max(ix.min, Math.min(ix.max, ix.raw + dir * ticks * (ix.max - ix.min) / 128)); ix.v = Math.round(ix.raw); }
        else if (ix.step != null && ix.unit === "") ix.v = Math.max(ix.min, Math.min(ix.max, Math.round((ix.v + dir * ticks * ix.step) * 10) / 10));
        else ix.v = Math.max(ix.min, Math.min(ix.max, Math.round((ix.v + dir * ticks * (ix.max - ix.min) / 128) * 1000) / 1000));
        lcd(); return;
      }
      if ((S.mode === "plugins" || S.mode === "master") && S.page > 1) {
        var pm = slotFx() && paramsOf(slotHolder(), S.slot, slotFx())[(S.page - 2) * 8 + v];
        if (pm && pm.unit === "b") pm.v = dir > 0 ? 1 : 0;
        else if (pm && pm.log) pm.v = Math.max(pm.min, Math.min(pm.max, Math.round(pm.v * Math.pow(pm.max / pm.min, dir * ticks / 128) * 100) / 100));   // decay in seconds: not linear (live run 58: 3 → 2.79)
        else if (pm && pm.unit !== "t") pm.v = Math.max(pm.min, Math.min(pm.max, Math.round((pm.v + dir * ticks * (pm.max - pm.min) / 128) * 1000) / 1000));
        lcd(); return;
      }
      if (S.mode === "plugins" || S.mode === "master") {
        if (v !== 0 && v !== 1 && v !== 2) S.page1Turns++;
        // V-Pot 2: the slot's On/Off (Activate/Deactivate)
        if (v === 1) { var h = S.mode === "master" ? S.masterHolder : selT; if (h) { h.off = h.off || {}; h.off[S.slot] = dir < 0; } lcd(); }
        if (v === 0) { S.slot = Math.max(0, Math.min(15, S.slot + dir)); lcd(); }
        if (v === 2) { S.vpot3++; var lst = S.mode === "master" ? S.master : (selT ? selT.inserts : []); lst[S.slot] = dir > 0 ? "SuperVision" : undefined; lcd(); }
        return;
      }
      if (S.mode === "dynfx" && selT) {
        var stt = stripOf(selT), cat = STRIP_CATS[S.stripCat];
        // live run 48: the parameter page is there only right after a module was loaded with V-Pot 3
        if (S.page === 1 && v === 0) { S.stripCat = Math.max(0, Math.min(STRIP_CATS.length - 1, S.stripCat + dir)); S.stripFresh = false; }
        else if (S.page === 1 && v === 1) stt.on = dir > 0;   // the whole strip section (P48)
        else if (S.page === 1 && v === 2 && STRIP_MODS[cat]) {
          var ml = ["Not Loaded"].concat(STRIP_MODS[cat]), cur2 = stt.mods[cat] ? ml.indexOf(stt.mods[cat].name) : 0, nx2 = Math.max(0, Math.min(ml.length - 1, cur2 + dir * ticks));
          var prevMod = stt.mods[cat], turnDir = dir;
          // live run 50: a module takes a moment to get ready (its page 2 and "On"); a step before that leaves the
          // new one without a parameter page
          var early = S.stripBusyUntil && Date.now() < S.stripBusyUntil; S.stripBusyUntil = Date.now() + 300; setTimeout(lcd, 320);
          stt.mods[cat] = nx2 ? { name: ml[nx2], params: [["THRES", -20, 0.5], ["RATIO", 2, 0.1], ["ATTACK", 1, 0.1], ["RELEASE", 500, 10], ["MAKE UP", 0, 0.5]].map(function (a) { return { n: a[0], v: a[1], step: a[2] }; }) } : null;   // loaded at once (P48)
          if (nx2) { stt.on = true; if (early) stt.mods[cat].noPage = true; }
          // P50 (live run 49): a type change leaves page 2 on the old module; turning V-Pot 3 the other way refreshes it
          if (nx2 && prevMod && nx2 !== cur2) { var pageOf = prevMod.lastDir && prevMod.lastDir !== turnDir && Date.now() - (prevMod.lastAt || 0) >= 300 ? null : (prevMod.shown || prevMod.name); stt.mods[cat].shown = pageOf; stt.mods[cat].lastDir = turnDir; stt.mods[cat].lastAt = Date.now(); }
        } else if (S.page === 2 && stripMod()) { var pq = stripMod().params[v]; if (pq) pq.v = Math.round((pq.v + dir * ticks * pq.step) * 10) / 10; }
        lcd(); return;
      }
      if (S.mode === "qc" && selT && selT.instrument) {
        var qx = qcOf(selT)[v]; if (!qx) return;
        qx.v = Math.max(0, Math.min(qx.n === "FilterC" ? 22000 : 100, Math.round((qx.v + dir * ticks * qx.step) * 10) / 10));
        S.valuesUntil = Date.now() + 1200; lcd(); setTimeout(lcd, 1300); return;
      }
      if (S.mode === "eqs" && selT) {
        var bb = eqOf(selT)[v >> 1];
        if (S.page === 1 && v % 2 === 0) bb.g = Math.max(-24, Math.min(24, bb.g + dir * ticks * 0.4));   // the band stays off (P48)
        if (S.page === 1 && v % 2 === 1) bb.f = Math.max(20, Math.min(20000, Math.round(bb.f * Math.pow(2, dir * ticks / 24) * 10) / 10));
        if (S.page === 2 && v % 2 === 0) bb.q = Math.max(0.5, Math.min(12, Math.round((bb.q + dir * ticks * 0.1) * 10) / 10));
        if (S.page === 2 && v % 2 === 1) bb.on = dir > 0;   // +1 On, -1 Off, not a toggle (P48)
        S.valuesUntil = Date.now() + 1200; lcd(); setTimeout(lcd, 1300); return;
      }
      if (S.mode === "last" && selT && selT.type !== "fx") {
        var sd = selT.sends[v];
        if (S.page === 4) { var buses = busList(), i0 = buses.indexOf(sd.bus); sd.bus = buses[Math.max(0, Math.min(buses.length - 1, i0 + dir))]; S.busShown = true; }
        if (S.page === 2) { sd.on = dir > 0; S.p2Shown = true; }
        if (S.page === 1) { var lv = typeof sd.level === "number" ? sd.level : parseFloat(sd.level) || 0; sd.level = Math.max(-60, Math.min(6, Math.round((lv + dir * ticks * 0.5) * 100) / 100)); }
        if (S.page === 3) sd.pre = dir < 0;
        S.valuesUntil = Date.now() + 2000; lcd(); setTimeout(lcd, 2100);
      }
    }
  }
  if (window.__MCU_PRESET) window.__MCU_PRESET(S);   // tests: project state before the app connects
  feedback();   // Cubase already shows PAN to the device (as for an earlier client); the app gets only later changes
  // Cubase's Add Track dialog and plug-in selector as the plugin's native calls see them (M1-probe-addtrack.md):
  // client 473x330, Instrument field at (0.698, 0.488), Add Track (0.638, 0.924), Cancel (0.871, 0.924); the selector
  // is an untitled window with its search focused; Enter picks the first case-insensitive substring match.
  // As in Cubase, the VST2 "Zebra2(x64)" comes before the VST3 "Zebra2" (live run 20).
  var LISTS = { instrument: ["FabFilter One", "T-Force Alpha Plus x64", "Groove Agent SE", "HALion Sonic SE", "Kontakt", "Padshop", "Pianoteq 8 STAGE", "Retrologue", "Serum", "Syntronik 2", "TB-303", "miniKORG", "FabFilter Twin 3",
      "Zebra2(x64)", "Zebra2", "ZebraHZ", "Zebralette", "Serum_x64"],
    fx: ["Brickwall Limiter", "bx_opto", "bx_masterdesk", "TR5 Opto Comp", "Compressor", "DC1A3", "FabFilter Pro-C 2", "Fresh Air", "Limiter", "bx_console", "Tremolo", "PingPongDelay", "Pro-Q 3", "Quadrafuzz v2", "Saturn 2", "Timeless 3", "ValhallaDelay", "ValhallaRoom", "REVerence", "RoomWorks", "RoomWorks SE", "StereoDelay", "ValhallaVintageVerb", "FabFilter Pro-Q 3", "TR5 Black 76", "Baby Comeback", "Graillon 2", "Auburn Sounds Graillon 2-64", "I Wish", "VST Bass Amp", "MAGC", "Magic Dice", "Guitar Rig 6", "MCompressor", "MMetronome", "Ozone 9 Elements", "Ozone Imager 2", "Imager", "StereoEnhancer", "AutoPan", "Parallel Aggressor", "ParallelAggressor", "Replika", "Pro-MB", "Shadow Hills Mastering Compressor", "Supercharger", "SpectraLayers", "TR5 Joe Chiccarelli Vocal Strip", "Voltage Modular FX", "TR5 One", "Ampeg SVTVR Classic", "Distortion", "Input Filter", "BC Chorus 4 VST(Mono)", "RareSE"] };
  // a repro with Daniel's real plug-in list (docs/qa/M1-plugin-inventory.md): window.__REAL_PLUGINS = { fx, inst }
  if (window.__REAL_PLUGINS) { LISTS.fx = LISTS.fx.concat(window.__REAL_PLUGINS.fx.filter(function (n) { return LISTS.fx.indexOf(n) < 0; })); LISTS.instrument = LISTS.instrument.concat(window.__REAL_PLUGINS.inst.filter(function (n) { return LISTS.instrument.indexOf(n) < 0; })); }
  var DLG = { instrument: { w: 473, h: 330, field: [0.698, 0.488] }, fx: { w: 473, h: 411, field: [0.698, 0.316], name: true },
    audio: { w: 473, h: 411, name: true }, midi: { w: 473, h: 411, name: true },
    // the Group dialog (tester, builds 3c18399 and f583223): client area 473x373 (491x420 with its frame), Configuration
    // dropdown at (0.70, 0.35), a native popup menu whose value stays what was last used (Mono after a mono track)
    group: { w: 473, h: 373, name: true, config: [0.70, 0.35] } };   // client area (live batch Q1)
  var CHS = { w: 1400, h: 656, name: [0.421, 0.0366] };
  // Channel Settings' insert rack (M1-probe-inserts.md): 16 slots, slot 1 centre (0.091, 0.160), pitch 0.0498 of the
  // height, arrow at x 0.160. Centre of an empty slot -> selector; centre of an occupied one -> toggles its editor;
  // arrow -> selector with "No Effect" on top.
  function chsSlot(x, y) {
    var n = Math.round((y / CHS.h - 0.160) / 0.0498) + 1, cy = (0.160 + (n - 1) * 0.0498) * CHS.h;
    if (n < 1 || n > 16 || Math.abs(y - cy) > 10) return null;
    if (Math.abs(x - 0.091 * CHS.w) < 40) return { n: n, part: "centre" };
    if (Math.abs(x - 0.160 * CHS.w) < 12) return { n: n, part: "arrow" };
    return null;
  }
  // Cubase's preset browser ("Results", probe 2026-12-01): the field in a plug-in window's header opens it; ✕ clears the
  // search, typing filters (names and categories), a double-click on the first row loads it and closes the window.
  var PRESETS = { Retrologue: [["Bass Drum Synth", "Drum"], ["Deep Bass", "Bass"], ["Fat Bass", "Bass"], ["Init Retrologue 2", "Init"], ["Synth Bassdrum 01", "Drum"], ["Tiger Blood", "Lead"], ["Warm Pad", "Pad"]],
    "HALion Sonic SE": [["[GM 001] Acoustic Grand Piano", "Piano"], ["Drum Kit Rock", "Drum"], ["Electric Guitar Clean", "Guitar"], ["Soft Pad", "Pad"]], StereoDelay: [["Ping Pong", "Delay"], ["Slapback", "Delay"]] };
  var FIELD = { x: 329, y: 17 };
  function pluginOfEditor(title) { return title.replace(/^.*? - /, ""); }
  // "NN - <instrument>": NN is the slot in the VST Instruments rack, in the order the instrument tracks came
  // (live run 46: track "Retrologue 01" has "02 - Retrologue" when HALion came first)
  function rackTitle(tr) { var k = S.tracks.filter(function (x) { return x.type === "instrument"; }).indexOf(tr) + 1; return (k < 10 ? "0" : "") + k + " - " + tr.instrument; }
  // the channel EQ: 4 bands, off, flat, at Cubase's default frequencies (probe P48)
  function eqOf(t) { if (!t.eq) t.eq = [100, 800, 2000, 12000].map(function (f) { return { f: f, g: 0, q: 1, on: false }; }); return t.eq; }
  function gainText(g) { var r = Math.round(g * 10) / 10; return (r < 0 || Object.is(r, -0) ? "" : " ") + r.toFixed(1) + "dB"; }
  function freqText(f) { return (f < 1000 ? f.toFixed(1) + "H" : f < 10000 ? Math.round(f) + "Hz" : Math.round(f) + "H").slice(0, 6); }
  // an instrument's 8 VST Quick Controls (Retrologue's, measured in P48)
  function qcOf(t) { if (!t.qc && /^Serum/.test(t.instrument || "")) t.qc = [["Macro 1", 0, 1], ["Macro 2", 0, 1], ["Glide", 0, 1], ["Unison", 1, 1], ["Detune", 25, 1], ["A Vol", 75, 1], ["Noise", 0, 1], ["Master", 70, 1]].map(function (a) { return { n: a[0], v: a[1], step: a[2] }; });
    if (!t.qc) t.qc = [["FilterC", 22000, 220], ["FilterR", 0, 0.8], ["FilterD", 0, 0.8], ["FilterE", 0, 0.8], ["DCFAtta", 0, 1], ["DCFDeca", 30, 1], ["DCAAtta", 0, 1], ["DCADeca", 30, 1]].map(function (a) { return { n: a[0], v: a[1], step: a[2] }; }); return t.qc; }
  var STRIP_CATS = ["Gate", "Comp", "EQ", "Tools", "Sat", "Limit"];
  var STRIP_MODS = { Gate: ["Gate"], Comp: ["Standard Compressor", "Tube Compressor", "VintageCompressor"], Tools: ["DeEsser", "EnvelopeShaper"], Sat: ["Magneto II", "Tape Saturation", "Tube Saturation"], Limit: ["Brickwall Limiter", "Maximizer", "Standard Limiter"] };
  // drawing never adds state to a track (the display snapshot checks the project is unchanged)
  function eqView(t) { return t.eq || [100, 800, 2000, 12000].map(function (f) { return { f: f, g: 0, q: 1, on: false }; }); }
  function qcView(t) { var keep = t.qc; var v = qcOf(t); if (!keep) delete t.qc; return v; }
  function stripView(t) { return t.strip || { on: false, mods: {} }; }
  function stripOf(t) { if (!t.strip) t.strip = { on: false, mods: {} }; return t.strip; }
  function stripMod() { var sel = selected(); return sel ? stripView(sel).mods[STRIP_CATS[S.stripCat]] || null : null; }
  function presetHits(plugin, q) { q = q.toLowerCase(); return (PRESETS[plugin] || []).filter(function (p) { return !q || p[0].toLowerCase().indexOf(q) >= 0 || p[1].toLowerCase() === q; }).map(function (p) { return p[0]; }).sort(); }
  function resultsSize() { return S.results && S.results.big ? { w: 1267, h: 573 } : { w: 517, h: 573 }; }
  function editorTitle(t, n, fx) { return t.name + ": Ins. " + n + " - " + fx; }
  function toggleEditor(title) { var i = S.editors.indexOf(title); if (i >= 0) S.editors.splice(i, 1); else S.editors.push(title); }
  function dlg() { return DLG[S.dialog.type]; }
  function near(x, y, w, h, f) { return Math.abs(x - f[0] * w) < 20 && Math.abs(y - f[1] * h) < 12; }
  function chsTitle() { return S.chs ? S.chs.title || "Channel Settings : " + S.chs.track.name + " [stereo]" : null; }
  // Cubase's search: case-insensitive substring, else the closest name (same first four letters): "Zebra7" -> "Zebra2(x64)".
  function search(list, q) { q = q.toLowerCase(); if (S.searchFirst && S.searchFirst[q]) return S.searchFirst[q];   // a test's own order: the VST2 "Serum_x64" first, as live
    return list.filter(function (n) { return n.toLowerCase().indexOf(q) >= 0; })[0] || list.filter(function (n) { return n.toLowerCase().slice(0, 4) === q.slice(0, 4); })[0]; }
  var ui = {
    presetField: function (title) { return S.editors.indexOf(title) >= 0 ? { ok: true, left: FIELD.x - 61, right: FIELD.x + 61, top: 7, bottom: 27 } : { ok: false }; },
    windowInfo: function (title) {
      if (title === PROJ) return { ok: true, width: PW.w, height: PW.h, dpi: 120, foreground: S.fg === PROJ };
      if (S.modal && title === S.modal.title) return { ok: true, width: 500, height: 193, dpi: 120, foreground: S.fg === title };
      if (S.discard && title === "Cubase Pro") return { ok: true, width: 520, height: 180, dpi: 120, foreground: false };
      if (title === "Preferences" && (S.openWindows || []).indexOf(title) >= 0) return { ok: true, width: 872, height: 818, dpi: 120, foreground: true };
      if (title === "Project Setup" && (S.openWindows || []).indexOf(title) >= 0) return { ok: true, width: 881, height: 742, dpi: 120, foreground: true };
      if (title === PANEL && S.panel) return { ok: true, width: 1543, height: 65, dpi: 120, foreground: S.fg === PANEL };
      if (title === "Results" && S.results) { var rs = resultsSize(); return { ok: true, width: rs.w, height: rs.h, dpi: 120, foreground: true }; }
      if (S.dialog && title === S.dialog.title) return { ok: true, width: dlg().w, height: dlg().h, dpi: 120, foreground: !S.selector };
      if (S.chs && title === chsTitle()) return { ok: true, width: CHS.w, height: CHS.h, dpi: 120, foreground: true };
      return { ok: false };
    },
    foreground: function () { if (S.modal && S.fg === S.modal.title) return { ok: true, own: true, title: S.modal.title }; if (S.fg === PROJ && !S.dialog && !S.selector) return { ok: true, own: true, title: PROJ }; return S.selector && S.selector.behind ? { ok: true, own: true, title: chsTitle() || "MixConsole - Untitled1" } : S.selector ? { ok: true, own: true, title: "" } : S.dialog ? { ok: true, own: true, title: "Add Track" } : S.editors.length ? { ok: true, own: true, title: S.editors[S.editors.length - 1] } : { ok: true, own: true, title: "Stereo Out: Ins. 1 - Copilot" }; },
    click: function (title, x, y, real, dbl) {
      if (title === PROJ) {
        S.fg = PROJ;   // the click brings the window to the front first
        if (!real) return { ok: true, result: "sent" };   // posted clicks do nothing in the Transport Bar (probe P32)
        if (S.coverBar && y > PW.h - 40) return { ok: false, result: "covered" };
        // S.clickShift: Click drawn further right than measured, so a click meant for Precount lands on it
        if (Math.abs(x - (PW.w - 246 + (S.clickShift || 0))) < 12 && Math.abs(y - (PW.h - 26)) < 10 && !dbl) S.metronome = !S.metronome;
        else if (Math.abs(x - (PW.w - 215)) < 12 && Math.abs(y - (PW.h - 26)) < 10 && !dbl) S.precount = !S.precount;
        else if (dbl && S.sigX != null && Math.abs(x - (PW.w / 2 + S.sigX)) < 15 && Math.abs(y - (PW.h - 26)) < 10) S.tempoEdit = { text: S.sig || "4/4", sig: true };
        else if (dbl && PW.w >= 1500 && Math.abs(x - (PW.w / 2 + 357)) < 40 && Math.abs(y - (PW.h - 26)) < 10) { var p0 = S.pos || [1, 1, 1, 0]; S.tempoEdit = { text: p0[0] + ". " + p0[1] + ". " + p0[2] + ".   " + p0[3], pos: true }; }   // the position display (probe 2026-12-10)
        else if (dbl && Math.abs(x - (PW.w / 2 + 503)) < 25 && Math.abs(y - (PW.h - 26)) < 10) { if (PW.w >= 1500) S.tempoEdit = { text: S.tempo.toFixed(3) }; else S.metronomeSetup = true; }
        return { ok: true, result: "sent" };
      }
      if (title === "Preferences" && real) {
        if (Math.abs(x - 80) < 30 && Math.abs(y - 36) < 8) S.prefPage = "Editing";
        else if (S.prefPage === "Editing" && x >= 343 && x <= 358) PREF_TOPS.forEach(function (t) { if (y >= t && y <= t + 15) (S.prefPending = S.prefPending || Object.assign({}, S.pref))[t] = !(S.prefPending || S.pref)[t]; });
        return { ok: true, result: "sent" };
      }
      if (title === "Project Setup" && real) {
        var F = { sampleRate: [289, 408, 560, 590], bitDepth: [289, 408, 597, 627], fileType: [289, 408, 635, 665] };
        Object.keys(F).forEach(function (k) { var r = F[k]; if (x >= r[0] && x <= r[1] && y >= r[2] && y <= r[3]) S.popup = { field: k, hi: -1 }; });
        return { ok: true, result: "sent" };
      }
      if (title === PANEL && S.panel) {
        S.fg = PANEL; if (!real) return { ok: true, result: "sent" };
        if (Math.abs(x - 1270) < 12 && Math.abs(y - 32) < 10) S.metronome = !S.metronome;
        else if (Math.abs(x - 1120) < 25 && Math.abs(y - 32) < 10) S.tempoEdit = { text: S.tempo.toFixed(3) };
        return { ok: true, result: "sent" };
      }
      if (title === "Results" && S.results) {
        var rs = resultsSize(), fx = x / rs.w, fy = y / rs.h, big = S.results.big;
        if (Math.abs(fx - (big ? 1240 / 1267 : 490 / 517)) < 0.02 && Math.abs(fy - 96 / 573) < 0.02) { S.results.query = ""; S.results.focus = false; }
        else if (Math.abs(fx - (big ? 998 / 1267 : 250 / 517)) < 0.05 && Math.abs(fy - 97 / 573) < 0.02) S.results.focus = true;
        else if (dbl && Math.abs(fy - 151 / 573) < 0.02 && !S.results.loading) {
          if (S.results.focusOnce) { S.results.focusOnce = false; return { ok: true, result: "sent" }; }   // the first double-click only focuses it (probe)
          var hit = presetHits(pluginOfEditor(S.results.editor), S.results.query)[0];
          // the preset that is already loaded: nothing changes and Results stays open (live run 47)
          if (hit && (S.loaded || {})[S.results.editor] === hit) return { ok: true, result: "sent" };
          if (hit) { var R = S.results; (S.loaded = S.loaded || {})[R.editor] = hit; S.lastQuery[R.editor] = R.query; R.loading = true; if (!S.resultsStayOpen) setTimeout(function () { if (S.results === R) S.results = null; }, S.resultsCloseMs || 0); }   // S.resultsStayOpen: it stays open after loading (live run 32)
        }
        return { ok: true, result: "sent" };
      }
      if (S.editors.indexOf(title) >= 0) {
        if (Math.abs(x - FIELD.x) < 50 && Math.abs(y - FIELD.y) < 8) S.results = { editor: title, query: S.lastQuery[title] || "keep", big: /^\d\d - /.test(title), focusOnce: !!S.resultsFocusOnce };
        return { ok: true, result: "sent" };
      }
      if (S.chs && title === chsTitle()) {
        if (S.selector) { S.selector = null; return { ok: true, result: "sent" }; }   // a click elsewhere closes the selector
        if (dbl && near(x, y, CHS.w, CHS.h, CHS.name)) S.chs.editing = true;
        // the piano icon toggles the instrument's window "NN - <instrument>" (probe P46)
        if (!dbl && Math.abs(x - (CHS.w / 2 + 146)) < 10 && Math.abs(y - 24) < 8 && S.chs.track.instrument) toggleEditor(rackTitle(S.chs.track));
        // the left panel's tabs (live probe on 3a9ec2d, 1400×656): Inserts at (0.049w, 0.108h), Strip at (0.134w, 0.108h);
        // Cubase keeps the choice. On Strip, the first slot's point is the Gate module's switch.
        if (!dbl && Math.abs(y / CHS.h - 0.108) < 0.03) { if (Math.abs(x / CHS.w - 0.049) < 0.035) { S.csTab = "inserts"; return { ok: true, result: "sent" }; } if (Math.abs(x / CHS.w - 0.134) < 0.035) { S.csTab = "strip"; return { ok: true, result: "sent" }; } }
        if (S.csTab === "strip") { if (!dbl && x / CHS.w < 0.17 && y / CHS.h > 0.14 && y / CHS.h < 0.21) { S.chs.track.gate = !S.chs.track.gate; S.gateToggles = (S.gateToggles || 0) + 1; } return { ok: true, result: "sent" }; }
        var hit = !dbl && chsSlot(x, y), tr = S.chs.track;
        if (hit && (hit.part === "arrow" || !tr.inserts[hit.n - 1])) { S.selector = { query: "", cs: { track: tr, n: hit.n, remove: hit.part === "arrow" }, behind: !!S.selectorBehindOnce }; S.selectorBehindOnce = false; }
        else if (hit) toggleEditor(editorTitle(tr, hit.n, tr.inserts[hit.n - 1]));
        return { ok: true, result: "sent" };
      }
      if (!S.dialog || title !== S.dialog.title) return { ok: false, result: "notFound" };
      if (Date.now() < (S.dialog.readyAt || 0)) return { ok: true, result: "sent" };   // not built yet: the click is lost
      if (S.selector) S.selector = null;   // a click elsewhere closes the selector
      if (dlg().field && near(x, y, dlg().w, dlg().h, dlg().field) && !S.noSelector) S.selector = { query: "" };   // S.noSelector: the field never opens its selector
      if (real && dlg().config && Math.abs(x - dlg().config[0] * dlg().w) < 0.2 * dlg().w && Math.abs(y - dlg().config[1] * dlg().h) < 0.03 * dlg().h) S.popup = { field: "addConfig", hi: -1 };
      // A click posted to the dialog over its buttons does nothing: they are child windows (live run 8).
      return { ok: true, result: "sent" };
    },
    // BM_CLICK on the dialog's real buttons. S.loseFirstPress: the first press after start is lost (live run 9).
    button: function (title, label) {
      // Import MIDI File asks "create a new project?" first; No goes on to the file (live run 42)
      if (S.midiAsk && title === "Cubase Pro") { S.midiAsk = false; S.openWindows.splice(S.openWindows.indexOf("Cubase Pro"), 1); if (label === "No") S.openWindows.push("Import MIDI"); return { ok: true, result: "sent" }; }
      if (title === "Import Options" && (S.openWindows || []).indexOf("Import Options") >= 0) {
        S.openWindows.splice(S.openWindows.indexOf("Import Options"), 1);
        if (label === "OK") (S.imported = S.imported || []).push({ path: S.importing, track: (selected() || {}).name || null });
        return { ok: true, result: "sent" };
      }
      if (title === "Preferences" && (S.openWindows || []).indexOf("Preferences") >= 0) {
        if (label === "OK" && S.prefPending) S.pref = S.prefPending;
        S.prefPending = null; S.openWindows.splice(S.openWindows.indexOf("Preferences"), 1); return { ok: true, result: "sent" };
      }
      if (title === "Project Setup" && (S.openWindows || []).indexOf("Project Setup") >= 0) {
        if (label === "OK") { Object.assign(S.ps, S.psPending || {}); if (S.askOnRate && S.psPending && S.psPending.sampleRate) S.openWindows.push("Cubase Pro"); }
        S.psPending = null; S.openWindows.splice(S.openWindows.indexOf("Project Setup"), 1); return { ok: true, result: "sent" };
      }
      if (S.discard && title === "Cubase Pro" && (label === "Discard" || label === "Keep")) { if (label === "Discard") { delete S.discard.track.inserts[S.discard.n - 1]; delete S.discard.track.params[S.discard.n - 1]; } S.discard = null; lcd(); return { ok: true, result: "sent" }; }
      if (!S.dialog || title !== S.dialog.title) return { ok: false, result: "notFound" };
      if (S.loseFirstPress) { S.loseFirstPress = false; return { ok: true, result: "sent" }; }
      if (label === "Add Track") { S.selector = null; confirm(S.dialog.choice); return { ok: true, result: "sent" }; }
      if (label === "Cancel") { S.selector = null; S.dialog = null; var q = S.queue; S.queue = []; q.forEach(host); return { ok: true, result: "sent" }; }
      return { ok: false, result: "notFound" };
    },
    // WM_SETTEXT into the window's Edit: the Add Track Name field, or Channel Settings' inline name field after a double-click.
    setText: function (title, text, enter) {
      if (title === "Audio File" && (S.openWindows || []).indexOf("Audio File") >= 0) {   // File > Import > Audio File's dialog
        S.openWindows.splice(S.openWindows.indexOf("Audio File"), 1);
        if (enter && (text.indexOf(FORGE_OUT) === 0 || SAMPLES.some(function (f) { return f.path === text; }))) { S.importing = text; S.openWindows.push("Import Options"); }
        return { ok: true, result: "sent" };
      }
      if (title === "Import MIDI" && (S.openWindows || []).indexOf("Import MIDI") >= 0) {
        S.openWindows.splice(S.openWindows.indexOf("Import MIDI"), 1);
        if (enter) (S.importedMidi = S.importedMidi || []).push(text);
        return { ok: true, result: "sent" };
      }
      if (S.dialog && title === S.dialog.title && dlg().name) { if (Date.now() < (S.dialog.readyAt || 0)) return { ok: false, result: "notFound" }; S.dialog.name = text; return { ok: true, result: "sent" }; }
      if (S.chs && title === chsTitle() && S.chs.editing) {
        if (enter) { if (/[^\x00-\x7F]/.test(text)) S.chs.title = chsTitle(); S.chs.track.name = text; S.chs.editing = false; feedback(); }   // Hebrew: the old title stays (live run 12)
        return { ok: true, result: "sent" };
      }
      return { ok: false, result: "notFound" };
    },
    // The dialog's Win32 children appear a moment after the dialog (S.childrenAfter ms); clicks before that are lost.
    children: function (title) {
      if (S.chs && title === chsTitle()) return { ok: true, children: S.chs.editing ? [{ cls: "Edit", text: S.chs.track.name }] : [] };
      if (!S.dialog || title !== S.dialog.title || Date.now() < (S.dialog.readyAt || 0)) return { ok: true, children: [] };
      var c = [{ cls: "Button", text: "Add Track" }, { cls: "Button", text: "Cancel" }]; if (dlg().name) c.push({ cls: "Edit", text: S.dialog.name || "" });
      return { ok: true, children: c };
    },
    close: function (title) {
      if (title === PANEL && S.panel) { S.panel = false; S.tempoEdit = null; return { ok: true, result: "sent" }; }
      if (title === "Results" && S.results) { S.results = null; return { ok: true, result: "sent" }; }
      if (S.chs && title === chsTitle()) { S.chs = null; if (S.selector && S.selector.cs) S.selector = null; return { ok: true, result: "sent" }; }
      var i = S.editors.indexOf(title); if (i >= 0) { S.editors.splice(i, 1); return { ok: true, result: "sent" }; }
      return { ok: false, result: "notFound" };
    },
    type: function (text) { if (S.selector && !S.selector.behind) S.selector.query += text; else if (S.results && S.results.focus) S.results.query += text; return { ok: true, result: "sent" }; },
    popup: function (activate) {
      if (!S.selector) return { ok: true, found: false };
      if (activate) S.selector.behind = false;
      return { ok: true, found: true, foreground: !S.selector.behind, width: 375, height: 827, handle: 4242 };
    },
    // The plug-ins the plugin reads from Cubase's caches (instruments as in LISTS, the VST3 names).
    plugins: function () {
      if (S.noPluginList) return { ok: false, sources: [] };
      var inst = (S.newInstruments || []).concat(window.__REAL_PLUGINS ? window.__REAL_PLUGINS.inst : []).concat(["FabFilter One", "One", "BBC Symphony Orchestra", "T-Force Alpha Plus x64", "Groove Agent SE", "HALion Sonic SE", "Kontakt", "Padshop", "Pianoteq 8 STAGE", "Retrologue", "Serum", "Syntronik 2", "TB-303", "miniKORG", "FabFilter Twin 3", "Zebra2", "Zebra2(x64)", "ZebraHZ", "Zebralette"]);
      return { ok: true, sources: ["vst3plugins.xml"], instruments: inst.map(function (n) { return { name: n, vendor: "", format: /x64/.test(n) ? "VST2" : "VST3", sub: "Instrument|Synth" }; }),
        effects: LISTS.fx.map(function (n) { return { name: n, vendor: "", format: "VST3", sub: /Delay|Timeless/.test(n) ? "Fx|Delay" : /Verb|Room/i.test(n) ? "Fx|Reverb" : "Fx" }; }) };
    },
    pixels: function (title, x, y, w, h) {
      if (w * h > 20000) return { ok: false };
      if (title === "Preferences") {
        var cur = S.prefPending || S.pref, col = 0x3C3C3C;
        if (S.prefPage === "Editing" && x >= 343 && x <= 358) PREF_TOPS.forEach(function (t) { if (y >= t && y <= t + 15) col = cur[t] ? 0x61686C : 0x000000; });
        var a = []; for (var i = 0; i < w * h; i++) a.push(col); return { ok: true, x: x, y: y, width: w, height: h, rgb: a };
      }
      if (title === "Results" && S.results) {   // the list: light text on the rows that match the search
        var rsz = resultsSize(), n = presetHits(pluginOfEditor(S.results.editor), S.results.query === "keep" ? "" : S.results.query).length, out = [];
        for (var r3 = 0; r3 < h; r3++) for (var c3 = 0; c3 < w; c3++) { var row = Math.floor((y + r3 - 151 / 573 * rsz.h + 10) / 20); out.push(row >= 0 && row < n && (c3 + r3) % 5 === 0 && (x + c3) < rsz.w * 0.6 ? 0xD0D0D0 : 0x303032); }
        return { ok: true, x: x, y: y, width: w, height: h, rgb: out };
      }
      if (S.editors.indexOf(title) >= 0) {   // a plug-in window: the preset field shows the loaded preset's name as light pixels
        var name = (S.loaded || {})[title] || "", px = [];
        for (var r2 = 0; r2 < h; r2++) for (var c2 = 0; c2 < w; c2++) {
          var ch = name ? name.charCodeAt(Math.floor(c2 / 7) % name.length) : 0;
          px.push(name && r2 > 4 && r2 < h - 4 && (ch * 31 + r2 * 7 + c2) % 4 === 0 ? 0xDDDDDD : 0x222223);
        }
        return { ok: true, x: x, y: y, width: w, height: h, clientWidth: 658, clientHeight: 400, rgb: px };
      }
      if (S.chs && title === chsTitle()) {   // the tabs' headers: the active one 37,40,43, the other 9,9,10
        var ins = S.csTab !== "strip", out2 = [];
        for (var r4 = 0; r4 < h; r4++) for (var c4 = 0; c4 < w; c4++) { var fx4 = (x + c4) / CHS.w, fy4 = (y + r4) / CHS.h;
          out2.push(fy4 > 0.085 && fy4 < 0.125 && fx4 > 0.006 && fx4 < 0.091 ? (ins ? 0x25282B : 0x09090A) : fy4 > 0.085 && fy4 < 0.125 && fx4 >= 0.091 && fx4 < 0.177 ? (ins ? 0x09090A : 0x25282B) : 0x303438); }
        return { ok: true, x: x, y: y, width: w, height: h, clientWidth: CHS.w, clientHeight: CHS.h, rgb: out2 };
      }
      if (title !== PROJ) return { ok: false };
      var rgb = []; for (var r = 0; r < h; r++) for (var c = 0; c < w; c++) rgb.push(projPixel(x + c, y + r));
      return { ok: true, x: x, y: y, width: w, height: h, clientWidth: PW.w, clientHeight: PW.h, rgb: rgb };
    },
    focusedEdit: function (title, action, text) {
      if ((title !== PROJ && title !== PANEL) || !S.tempoEdit || S.fg !== title) return { ok: false };
      var was = S.tempoEdit.text;
      if (action === "set" && S.tempoEdit.pos) { var pm = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(text); if (pm) S.pos = pm.slice(1).map(Number); S.tempoEdit = null; return { ok: true, text: was }; }
      if (action === "set" && S.tempoEdit.sig) { if (/^\d{1,2}\/(1|2|4|8|16|32)$/.test(text)) S.sig = text; S.tempoEdit = null; return { ok: true, text: was }; }
      if (action === "set") { var v = parseFloat(text); if (v >= 30 && v <= 300) S.tempo = v; S.tempoEdit = null; }
      if (action === "cancel") S.tempoEdit = null;
      return { ok: true, text: was };
    },
    raise: function () { S.fg = null; S.tempoEdit = null; return { ok: true }; },
    // Cubase's menu (probe P41): window.__cubaseMenu is the probed tree (fixtures/cubase-menu.json), set by the test.
    keyCommands: function () { var k = window.__keyCommands || []; return { ok: k.length > 0, commands: k }; },
    popupMenu: function () {
      if (!S.popup) return { ok: false, items: [] };
      var f = S.popup.field, cur = f === "addConfig" ? (S.addConfig || "Mono") : (S.psPending && S.psPending[f]) || S.ps[f];
      return { ok: true, items: PS_ITEMS[f].map(function (x, i) { return x === "-" ? { text: "", id: 0, separator: true } : { text: x, id: 1284 + i, current: x === cur, separator: false, disabled: false }; }) };
    },
    menu: function () { var m = window.__cubaseMenu || []; return { ok: m.length > 0, items: m }; },
    menuCommand: function (id) {
      var it = (window.__cubaseMenu || []).filter(function (x) { return x.id === id; })[0];
      if (!it) return { ok: false, result: "notFound" };
      (S.menuRuns = S.menuRuns || []).push(it.path);
      if (/^Transport > Pre-roll & Post-roll > Use (Pre|Post)-roll$/.test(it.path)) (S.checks = S.checks || {})[it.path] = !(S.checks || {})[it.path];
      if (it.path === "Transport > Activate Metronome") S.metronome = !S.metronome;
      if (it.path === "File > Import > MIDI File...") { S.midiAsk = true; (S.openWindows = S.openWindows || []).push("Cubase Pro"); return { ok: true, result: "sent" }; }
      // Duplicate Tracks: "<name> (D)" right below the selected track (tester, Cubase 11)
      if (it.path === "Project > Duplicate Tracks") { var src = selected(); if (src && S.tracks.indexOf(src) >= 0) { var d = mk(src.name + " (D)", src.kind); S.tracks.splice(S.tracks.indexOf(src) + 1, 0, d); S.undo.push({ type: "add", t: d }); } }
      if (/^Project > Add Track > (Folder|Marker|Arranger|Chord|Signature|Tempo|Transpose|Video|Ruler)$/.test(it.path)) S.addTrackMenu = it.path;   // opens the Add Track dialog
      if (it.path === "Transport > Transport Commands > Go to Project End") S.pos = (S.projectEnd || [9, 1, 1, 0]).slice();
      if (it.path === "Edit > Undo") { S.menuUndos = (S.menuUndos || 0) + 1; var u = S.undo.pop(); if (u && u.type === "special") S.special.pop(); if (u && u.type === "marker" && S.markers) S.markers.pop(); if (u && u.type === "folder") S.folders.pop();
        if (u) { if (u.type === "add" && S.tracks.indexOf(u.t) >= 0) S.tracks.splice(S.tracks.indexOf(u.t), 1); if (u.type === "del") S.tracks.splice(u.idx, 0, u.t); if (u.type === "delmany") u.list.forEach(function (e) { S.tracks.splice(e.idx, 0, e.t); }); S.redo.push(u); feedback(true); } }   // as Mackie's UNDO (tester Y10: Duplicate Tracks undone)
      // Move Selected Tracks to New Folder: a folder track (no mixer channel, so not on the Mackie strips) holding them
      if (it.path === "Project > Track Folding > Move Selected Tracks to New Folder") { var inF = S.tracks.filter(function (x) { return x.sel; }).map(function (x) { return x.name; }); if (inF.length) { (S.folders = S.folders || []).push({ name: "Folder", tracks: inF }); S.undo.push({ type: "folder" }); } }
      if (/\.\.\.$/.test(it.path) || /^Audio > Processes > /.test(it.path) || /^(Media > MediaBay|Project > Pool|Studio > VST Instruments)$/.test(it.path)) (S.openWindows = S.openWindows || []).push(it.path.split(" > ").pop().replace(/\.\.\.$/, ""));
      return { ok: true, result: "sent" };
    },
    // the sound library (Splice-like folders) and apps
    // HardwareInfo.h: Windows' MIDI ports and audio endpoints; full adds the ASIO drivers and Cubase's driver setting.
    // S.hw changes them (a device plugged in).
    hardware: function (full) {
      var h = S.hw || {};
      var r = { ok: true, midiIn: ["loopMIDI Port", "loopMIDI Port 1"].concat(h.midiIn || []), midiOut: ["loopMIDI Port", "loopMIDI Port 1", "Microsoft GS Wavetable Synth"].concat(h.midiOut || []),
        audioOut: ["Speakers (Realtek(R) Audio)"].concat(h.audioOut || []), audioIn: ["Microphone (Realtek(R) Audio)"].concat(h.audioIn || []) };
      if (full) { r.asio = ["Generic Low Latency ASIO Driver"].concat(h.asio || []); r.cubase = { ok: true, driver: h.driver || "Generic Low Latency ASIO Driver", knownDrivers: ["Generic Low Latency ASIO Driver"].concat(h.asio || []),
        notInAllMidi: ["Copilot MCU From Cubase", "Copilot MCU To Cubase"].concat(h.notInAllMidi || []),
        remotes: [{ name: "Mackie Control", in: "Copilot MCU To Cubase", out: "Copilot MCU From Cubase" }].concat(h.remotes || []), seenMidiIn: ["loopMIDI Port"].concat(h.midiIn || []) }; }
      return r;
    },
    sampleFolders: function () { return { ok: true, folders: S.noSampleFolders ? [] : [{ app: "Splice", path: "C:\\Users\\d\\Documents\\Splice" }, { app: "Music", path: "C:\\Users\\d\\Music" }] }; },
    findSamples: function (roots, words) {
      var files = SAMPLES.filter(function (f) { return roots.some(function (r) { return f.path.indexOf(r) === 0; }); });
      var hits = files.filter(function (f) { var rel = f.path.toLowerCase().replace(/\\/g, "/"); return words.every(function (w) { return w.toLowerCase().split("|").some(function (a) { return rel.indexOf(a) >= 0; }); }); });
      S.lastSampleWords = words;
      return { ok: true, files: hits.map(function (f) { var parts = f.path.split("\\"); return { path: f.path, name: parts[parts.length - 1], folder: parts[parts.length - 2], size: 120000 }; }), matches: hits.length, scanned: files.length, truncated: false };
    },
    preview: function (path) { S.previewing = path || null; return { ok: !path || SAMPLES.some(function (f) { return f.path === path; }) }; },
    dragFiles: function (paths) { S.dragged = paths; return { ok: true }; },
    forge: function (path, body) {
      var F = S.forge;
      if (S.forgeDown) return { ok: false, error: "NO_ENGINE" };
      if (path === "/health") return { ok: true, status: 200, body: { ok: true, provider_health: { ok: true, models_ready: true, llm_ready: false } } };
      if (path === "/v1/generate") {
        var b = JSON.parse(body), id = "job" + (F.posts.length + 1); F.posts.push(b); F.jobs[id] = { polls: 0, body: b };
        return { ok: true, status: 200, body: { id: id, status: "queued", progress: 0 } };
      }
      var m = path.match(/^\/v1\/jobs\/(.+)$/), j = m && F.jobs[m[1]];
      if (!j) return { ok: false, status: 404, body: { detail: "not found" } };
      if (++j.polls < 2) return { ok: true, status: 200, body: { id: m[1], status: "running", progress: 0.4 } };
      if (S.forgeFail) return { ok: true, status: 200, body: { id: m[1], status: "error", error: "CUDA out of memory" } };
      var dir = FORGE_OUT + m[1] + "\\";
      return { ok: true, status: 200, body: { id: m[1], status: "done", progress: 1, result: { tracks: [{ path: dir + j.body.title + "_v1.wav", bpm: 145, key_scale: "F minor" }], markers_midi: j.body.mode === "advanced" ? dir + "markers.mid" : null } } };
    },
    openApp: function (name) { if (/vortex/i.test(name)) { if (S.noForgeApp) return { ok: false, apps: [] }; S.openedApp = name; S.forgeDown = false; return { ok: true, apps: [{ name: name, path: "x" }] }; } var apps = /splice/i.test(name) ? [{ name: "Splice", path: "x" }] : []; if (apps.length) S.openedApp = apps[0].name; return { ok: apps.length === 1, apps: apps }; },
    // Probe P41 found the menu's state stale; S.menuStateStale keeps it so (checked never changes)
    menuState: function (id) {
      var it = (window.__cubaseMenu || []).filter(function (x) { return x.id === id; })[0];
      if (!it) return { ok: false };
      var ch = !S.menuStateStale && !!(S.checks || {})[it.path], dis = (S.menuDisabled || []).indexOf(it.path) >= 0;
      return { ok: true, checked: ch, disabled: dis, before: 0, after: (ch ? 8 : 0) | (dis ? 3 : 0) };
    },
    moveOutFromUnder: function (title) {
      if (title === PANEL) return S.panel ? { ok: true, result: "clear" } : { ok: false, result: "notFound" };
      if (S.editors.indexOf(title) < 0) return { ok: false, result: "notFound" };
      if (/Pro-Q/.test(title)) return { ok: false, result: "noRoom" };   // wider than the screen (live run 23)
      (S.moved = S.moved || []).push(title); return { ok: true, result: "moved" };
    },
    activate: function (title) { if (S.modal && title === S.modal.title) { S.fg = title; return { ok: true }; } if (title === PROJ) { S.fg = PROJ; S.tempoEdit = null; return { ok: true }; } var i = S.editors.indexOf(title); if (i < 0) return { ok: false }; S.editors.splice(i, 1); S.editors.push(title); S.activated = title; return { ok: true }; },
    key: function (k) {
      if (S.popup) {
        var its = PS_ITEMS[S.popup.field].filter(function (x) { return x !== "-"; });
        if (k === "down") S.popup.hi = Math.min(its.length - 1, S.popup.hi + 1);
        if (k === "up") S.popup.hi = Math.max(0, S.popup.hi - 1);
        if (k === "enter") { if (S.popup.hi >= 0) { if (S.popup.field === "addConfig") S.addConfig = its[S.popup.hi]; else (S.psPending = S.psPending || {})[S.popup.field] = its[S.popup.hi]; } S.popup = null; }
        if (k === "escape") S.popup = null;
        return { ok: true, result: "sent" };
      }
      if (S.modal && S.fg === S.modal.title) { if (k === "enter") { var t = S.modal.track, idx = S.tracks.indexOf(t); S.modal = null; S.fg = null; if (idx >= 0) { S.tracks.splice(idx, 1); S.undo.push({ type: "del", t: t, idx: idx }); lcd(); } } return { ok: true, result: "sent" }; }
      if (S.fg === PROJ && !S.dialog && !S.selector && k === "c") { if (!S.clickKeyDeaf) S.metronome = !S.metronome; return { ok: true, result: "sent" }; }
      if (S.fg === PROJ && k === "j") S.snap = !S.snap;
      if (S.fg === PROJ && !S.dialog && !S.selector && k !== "c" && k !== "f2" && k !== "enter" && k !== "escape") { (S.keys = S.keys || []).push(k); return { ok: true, result: "sent" }; }
      if (S.fg === PROJ && !S.dialog && !S.selector && k === "f2") { S.panel = !S.panel; S.panelOpens = (S.panelOpens || 0) + (S.panel ? 1 : 0); return { ok: true, result: "sent" }; }
      if (k === "down" && S.selector && S.selector.cs) { S.selector.down = (S.selector.down || 0) + 1; return { ok: true, result: "sent" }; }
      if (k === "enter" && S.selector && S.selector.behind) return { ok: true, result: "sent" };   // the key went to another window
      if (k === "enter" && S.selector && S.selector.cs) {
        var c = S.selector.cs, ins = c.track.inserts, old = ins[c.n - 1];
        var pick = /^no ?eff/i.test(S.selector.query) && c.remove ? "No Effect" : search(LISTS.fx, S.selector.query);
        // Steinberg built-ins batch 1: the search also matches categories, so "Distortion" lists Ampeg (in Distortion)
        // first and Steinberg's Distortion after it; Down moves the highlight
        var rows = S.selectorRows && S.selectorRows[String(S.selector.query).toLowerCase()];
        if (rows && !c.remove) pick = rows[Math.min(S.selector.down || 0, rows.length - 1)];
        if (!pick) return { ok: true, result: "sent" };   // nothing matches: the selector stays open
        S.selector = null;
        if (old) { var e = S.editors.indexOf(editorTitle(c.track, c.n, old)); if (e >= 0) S.editors.splice(e, 1); }
        // live run 59: a plug-in whose parameters changed makes Cubase ask "Discard all changes to "<track> - <plug-in>"?"
        // [Discard] [Keep] (default Discard); the slot empties only once it is answered
        var dirty = old && c.track.params && c.track.params[c.n - 1] && c.track.params[c.n - 1].fx === old && c.track.params[c.n - 1].list.some(function (q, i) { return PDEF[old] && q.v !== PDEF[old][i][2]; });
        if (pick === "Graillon 2") pick = "Auburn Sounds Gr2-64";
        if (pick === "Shadow Hills Mastering Compressor") pick = "ShadowHillsMastering";   // sweep batch 8: cut, no spaces   // M1 sweep: the slot shows the VST2's name, cut by Cubase
        if (S.popupOn && pick === S.popupOn) (S.openWindows = S.openWindows || []).push("שגיאה");   // AmpliTube 5's own message (M1 sweep)
        if (pick === "No Effect" && dirty && !S.noDiscardAsk) S.discard = { track: c.track, n: c.n };
        else if (pick === "No Effect") delete ins[c.n - 1];
        else if (S.slowSlotOnce) { var ms = S.slowSlotOnce; S.slowSlotOnce = 0; S.editors.push(editorTitle(c.track, c.n, pick)); setTimeout(function () { ins[c.n - 1] = pick; lcd(); }, ms); }   // a plugin that shows in its slot late
        else { ins[c.n - 1] = pick; S.editors.push(editorTitle(c.track, c.n, pick)); }
        S.inserted = (S.inserted || 0) + 1; lcd();
        if (S.busyAfterInsert && pick !== "No Effect") S.busyUntil = Date.now() + S.busyAfterInsert;
      } else if (k === "enter" && S.selector) { var hit = search(LISTS[S.dialog.type] || [], S.selector.query); if (hit) { S.dialog.choice = hit; S.selector = null; } }
      return { ok: true, result: "sent" };
    },
  };
  navigator.requestMIDIAccess = function () { return Promise.resolve({ inputs: new Map([["i", appIn]]), outputs: new Map([["o", appOut]]), onstatechange: null }); };
  window.__mcu = { mk: mk, addInstrument: function (n) { if (LISTS.instrument.indexOf(n) < 0) LISTS.instrument.push(n); }, S: S, emit: emit, feedback: feedback, confirm: confirm, abbrev: abbrev, ui: ui,
    windows: function () { var w = ["Cubase Pro Project - Untitled1"]; if (S.panel) w.push(PANEL); if (S.addTrackMenu) w.push("Add Track"); (S.openWindows || []).forEach(function (x) { w.push(x); }); if (S.modal) w.push(S.modal.title); if (S.discard) w.push("Cubase Pro"); if (S.metronomeSetup) w.push("Metronome Setup"); if (S.mixerOpen) w.push("MixConsole - Untitled1"); if (S.dialog) w.push(S.dialog.title); if (S.chs) w.push(chsTitle()); if (S.results) w.push("Results"); return w.concat(S.editors).concat(S.copilotWindow ? ["Stereo Out: Ins. 1 - Copilot"] : []); },
    byName: function (n) { return S.tracks.filter(function (t) { return t.name === n; })[0]; } };
})();

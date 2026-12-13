// Tests the Web MIDI shim that the VST3 plugin injects (taken verbatim from plugin/Source/PluginEditor.cpp)
// against the simulated Cubase 11 (mock-mcu.js), through a fake JUCE backend that behaves like the
// plugin's MidiBridge: "list" -> ports, "open" -> input callback, "send" -> output.
// Usage: node m1/test/e2e-plugin-shim.js
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "..");
const cpp = fs.readFileSync(path.join(ROOT, "..", "plugin", "Source", "PluginEditor.cpp"), "utf8");
const shim = cpp.match(/R"JS\(([\s\S]*?)\)JS"/)[1];
const mockSrc = fs.readFileSync(path.join(__dirname, "mock-mcu.js"), "utf8");
const fakeBackend = `(function () {
  var mockReq = navigator.requestMIDIAccess, listeners = [], acc = null;
  var ready = mockReq().then(function (a) { acc = a; });
  function fire(m) { listeners.forEach(function (f) { f(m); }); }
  window.__JUCE__ = { backend: {
    addEventListener: function (id, fn) { if (id === "copilotMidi") listeners.push(fn); },
    emitEvent: function (id, o) { if (id !== "copilotMidi") return; ready.then(function () {
      var ins = Array.from(acc.inputs.values()), outs = Array.from(acc.outputs.values());
      if (o.type === "list") fire({ type: "ports", inputs: ins.map(function (p) { return p.name; }), outputs: outs.map(function (p) { return p.name; }) });
      if (o.type === "open") ins.filter(function (p) { return p.name === o.port; }).forEach(function (p) { p.onmidimessage = function (ev) { fire({ type: "in", port: o.port, bytes: Array.from(ev.data) }); }; });
      if (o.type === "send") outs.filter(function (p) { return p.name === o.port; }).forEach(function (p) { p.send(o.bytes); });
      // Host features, answered like the plugin's HostWindows.cpp would: only "Add Track" may be confirmed.
      var U = window.__mcu.ui;
      if (o.type === "windowInfo") fire({ type: "reply", id: o.id, result: U.windowInfo(o.title) });
      if (o.type === "foreground") fire({ type: "reply", id: o.id, result: U.foreground() });
      if (o.type === "click") fire({ type: "reply", id: o.id, result: U.click(o.title, o.x, o.y, o.real, o.double) });
      if (o.type === "setText") fire({ type: "reply", id: o.id, result: U.setText(o.title, o.text, o.enter) });
      if (o.type === "raise") { window.__raised = (window.__raised || 0) + 1; fire({ type: "reply", id: o.id, result: U.raise() }); }
      if (o.type === "popupMenu") fire({ type: "reply", id: o.id, result: U.popupMenu() });
      if (o.type === "keyCommands") fire({ type: "reply", id: o.id, result: U.keyCommands() });
      if (o.type === "menu") fire({ type: "reply", id: o.id, result: U.menu() });
      if (o.type === "sampleFolders") fire({ type: "reply", id: o.id, result: U.sampleFolders() });
      if (o.type === "hardware") fire({ type: "reply", id: o.id, result: U.hardware(o.full) });
      if (o.type === "findSamples") fire({ type: "reply", id: o.id, result: U.findSamples(o.roots, o.words) });
      if (o.type === "preview") fire({ type: "reply", id: o.id, result: U.preview(o.path) });
      if (o.type === "dragFiles") fire({ type: "reply", id: o.id, result: U.dragFiles(o.paths) });
      if (o.type === "openApp") fire({ type: "reply", id: o.id, result: U.openApp(o.name) });
      // local speech: a check sets window.__speechMock(o, reply, fire); without one the plug-in answers as on a CPU without AVX2
      if (o.type === "speech") { var rep = function (r) { fire({ type: "reply", id: o.id, result: r }); };
        if (window.__speechMock) window.__speechMock(o, rep, fire); else rep(o.action === "status" ? { ok: true, ready: false, cpu: false } : { ok: false, error: "no model" }); }
      if (o.type === "forge") fire({ type: "reply", id: o.id, result: Object.assign({ rate: 44100 }, U.forge(o.path, o.body)) });
      if (o.type === "menuState") fire({ type: "reply", id: o.id, result: U.menuState(o.cmd) });
      if (o.type === "menuCommand") fire({ type: "reply", id: o.id, result: U.menuCommand(o.cmd) });
      if (o.type === "pixels") fire({ type: "reply", id: o.id, result: U.pixels(o.title, o.x, o.y, o.w, o.h) });
      if (o.type === "focusedEdit") fire({ type: "reply", id: o.id, result: U.focusedEdit(o.title, o.action, o.text) });
      if (o.type === "children") fire({ type: "reply", id: o.id, result: U.children(o.title) });
      if (o.type === "close") fire({ type: "reply", id: o.id, result: U.close(o.title) });
      if (o.type === "button") fire({ type: "reply", id: o.id, result: U.button(o.title, o.label) });
      if (o.type === "type") fire({ type: "reply", id: o.id, result: U.type(o.text) });
      if (o.type === "key") fire({ type: "reply", id: o.id, result: U.key(o.key) });
      if (o.type === "popup") fire({ type: "reply", id: o.id, result: U.popup(o.activate) });
      if (o.type === "activate") fire({ type: "reply", id: o.id, result: U.activate(o.title) });
      if (o.type === "plugins") fire({ type: "reply", id: o.id, result: U.plugins() });
      if (o.type === "moveOutFromUnder") fire({ type: "reply", id: o.id, result: U.moveOutFromUnder(o.title) });
      if (o.type === "presetField") fire({ type: "reply", id: o.id, result: U.presetField(o.title) });
      if (o.type === "logRequest") { (window.__logged = window.__logged || []).push(o.line); fire({ type: "reply", id: o.id, result: { ok: true } }); }
      if (o.type === "windows") fire({ type: "reply", id: o.id, result: { ok: true, titles: window.__mcu.windows() } });
      if (o.type === "confirmDialog") {
        var res = o.title !== "Add Track" ? "notAllowed" : window.__mcu.windows().indexOf(o.title) < 0 ? "notFound" : (window.__mcu.confirm(), "pressed");
        fire({ type: "reply", id: o.id, result: { ok: res === "pressed", result: res } });
      }
    }); }
  } };
})();`;

const results = [];
let page;
// ONLY=<regex>: run just the checks whose name matches (checks share state, so a later one may need an earlier one).
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
const check = async (name, fn) => { if (ONLY && !ONLY.test(name)) return; try { await fn(); results.push(["PASS", name]); } catch (e) {
  const last = page ? await page.evaluate(() => [...document.querySelectorAll(".msg")].slice(-3).map((m) => m.innerText.replace(/\s+/g, " ").slice(0, 120)).join(" / ") + " · log: " + (window.__copilot.LOG || []).filter((l) => / (mcu|menu|keys|settings) /.test(l)).slice(-3).join(" | ")).catch(() => "") : "";
  results.push(["FAIL", name, e.message.split("\n")[0] + (last ? "  [last: " + last + "]" : "")]); } };

(async () => {
  const browser = await chromium.launch();
  // bypassCSP: the checks' own helpers evaluate strings, which the page's CSP forbids; the app itself is run under it by
  // the "content security policy" check in e2e-plugin-shim.js
  page = await browser.newPage({ bypassCSP: true, viewport: { width: 440, height: 760 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript({ content: "window.__keyCommands = " + fs.readFileSync(path.join(ROOT, "test/fixtures/key-commands.json"), "utf8") + ";" });
  await page.addInitScript({ content: "window.__cubaseMenu = " + fs.readFileSync(path.join(ROOT, "test/fixtures/cubase-menu.json"), "utf8") + ";" });
  await page.addInitScript({ content: mockSrc + "\n" + fakeBackend + "\n" + shim });
  await page.goto("file://" + path.join(ROOT, "app/Copilot.html"));
  const until = (expr, ms = 15000) => page.waitForFunction(`(() => { const S = window.__mcu.S; const T = window.__mcu.byName; return ${expr}; })()`, null, { timeout: ms });
  // "בטל" through Cubase's own Undo asks first (live runs 42–43); these checks answer yes unless they test the question
  let autoYes = true;
  const say = async (t) => {
    const k = await page.locator("button.btn.danger", { hasText: "לבטל ב-Cubase" }).count();
    const m0 = await page.locator(".msg.bot").count();
    await page.fill("#input", t); await page.press("#input", "Enter");
    if (autoYes && /^\s*בטל\s*$/.test(t)) {
      // until the question shows (then yes) or the undo answered without one
      try {
        const asked = await page.waitForFunction(([n, m]) => { const q = [...document.querySelectorAll("button.btn.danger")].filter((b) => b.textContent.includes("לבטל ב-Cubase")).length > n; const done = [...document.querySelectorAll(".msg.bot")].slice(m).some((x) => /ביטלתי|אין פעולה|ניסיתי לבטל/.test(x.textContent)); return q ? "q" : done ? "done" : false; }, [k, m0], { timeout: 20000 });
        if ((await asked.jsonValue()) === "q") await page.locator("button.btn.danger", { hasText: "לבטל ב-Cubase" }).last().click();
      } catch (e) {}
    }
  };
  // ONLY skips the checks that wait for the connection: wait for it here
  if (ONLY) await page.waitForFunction(() => window.__copilot && window.__copilot.P.channels.length === 13, null, { timeout: 15000 });

  await check("shim is active (plugin mode)", async () => { if (!(await page.evaluate(() => window.__COPILOT_IN_PLUGIN__))) throw new Error("shim not loaded"); });
  await check("connects to Cubase through the plugin's MIDI bridge", async () => {
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("Mackie"), null, { timeout: 10000 });
  });
  await check("lists 13 tracks", async () => { await page.waitForFunction(() => window.__copilot.P.channels.length === 13, null, { timeout: 10000 }); });
  await check("mute kick (LED round trip through the bridge)", async () => { await say("תשתיק את הקיק"); await until(`T("Kick").mute === true`); });
  await check("add audio track: the plugin confirms Cubase's Add Track dialog itself", async () => {
    await say("תפתח ערוץ אודיו"); await until(`S.tracks.length === 14`, 20000);
    await page.locator(".msg.bot", { hasText: "נוצר ערוץ" }).last().waitFor({ timeout: 20000 });
    if (await page.locator(".msg.bot", { hasText: "ללחוץ שם Enter" }).count()) throw new Error("asked the user to press Enter");
  });
  await check("MixConsole: opened once, not toggled closed when already open (window check)", async () => {
    await say("תפתח את המיקסר"); await until(`S.mixerOpen === true`);
    await say("תפתח את המיקסר"); await page.locator(".msg.bot", { hasText: "ה-MixConsole פתוח" }).last().waitFor({ timeout: 10000 });
    if (!(await page.evaluate(() => window.__mcu.S.mixerOpen))) throw new Error("MixConsole was toggled closed");
  });
  await check("'תפתח סינת סרום' opens Serum end to end: dialog filled, Add Track clicked, instrument read back", async () => {
    const n = await page.evaluate(() => window.__mcu.S.tracks.length);
    await say("תפתח סינת סרום");
    await page.waitForFunction((k) => window.__mcu.S.tracks.length === k + 1 && window.__mcu.S.tracks[k].instrument === "Serum", n, { timeout: 20000 });
    await page.locator(".msg.bot", { hasText: /(?:פתחתי|הוספתי) Serum/ }).last().waitFor({ timeout: 20000 });
    if (await page.locator(".msg.bot", { hasText: "בשדה Instrument" }).count()) throw new Error("asked the user to pick");
  });
  await check("plain 'תפתח סינת' opens HALion Sonic SE without asking", async () => {
    await say("תפתח סינת");
    await page.waitForFunction(() => window.__mcu.S.tracks.some((t) => t.instrument === "HALion Sonic SE"), null, { timeout: 20000 });
    await page.locator(".msg.bot", { hasText: /(?:פתחתי|הוספתי) HALion Sonic SE/ }).last().waitFor({ timeout: 20000 });
  });
  await check("first Add Track press lost (as after Cubase starts): pressed again, Retrologue opens", async () => {
    await page.evaluate(() => { window.__mcu.S.loseFirstPress = true; });
    await say("תפתח סינת רטרולוג");
    await page.locator(".msg.bot", { hasText: /(?:פתחתי|הוספתי) Retrologue/ }).last().waitFor({ timeout: 25000 });
    if (await page.evaluate(() => window.__mcu.S.dialog)) throw new Error("dialog left open");
  });
  await check("Cubase's plug-in list was read through the plugin", async () => {
    const n = await page.evaluate(() => window.__copilot.P.installed && window.__copilot.P.installed.instruments.length);
    if (n !== 19) throw new Error("installed instruments: " + n);
  });
  await check("Hebrew names of Daniel's installed instruments (live run 20 inventory) are recognised by sound", async () => {
    const bad = await page.evaluate(() => {
      const saved = window.__copilot.P.installed;
      const names = ["AGML2", "Analog Lab V", "BBC Symphony Orchestra", "DSynth", "FabFilter One", "FabFilter Twin 3", "Groove Agent SE", "HALion Sonic SE", "Hammond B-3X", "Harmonus",
        "Hybrid_x64", "KeysOfThe70s", "Komplete Kontrol", "Kontakt", "LABS", "LoopMash", "MiniGrand_x64", "miniKORG", "MODO BASS 2", "MODO DRUM", "MPC Beats64", "Mystic", "One",
        "Padshop", "Pendulate", "Pianoteq 8 STAGE", "Prologue", "Retrologue", "SampleTank 4", "Serum", "Serum_x64", "Spector", "Surrealistic MG-1 Plus", "Sylenth1",
        "SynthMasterPlayer", "Syntronik 2", "T-Force Alpha Plus x64", "TB-303", "Twin 3", "TyrellN6(x64)", "UVIWorkstationVSTx64", "Velvet_x64", "Voltage Modular",
        "Zebra2", "Zebra2(x64)", "ZebraHZ", "ZebraHZ(x64)", "Zebralette", "Zebralette(x64)"];
      window.__copilot.P.installed = { instruments: names.map((name) => ({ name })), effects: [] };
      const cases = { "זברה": "Zebra2", "קונטקט": "Kontakt", "פיאנוטק": "Pianoteq 8 STAGE", "אנלוג לאב": "Analog Lab V", "ספקטור": "Spector", "מיסטיק": "Mystic",
        "פרולוג": "Prologue", "לופמאש": "LoopMash", "האמונד": "Hammond B-3X", "סמפל טנק": "SampleTank 4", "מיני קורג": "miniKORG", "מודו בס": "MODO BASS 2",
        "מודו דראם": "MODO DRUM", "פנדולייט": "Pendulate", "סילנת": "Sylenth1", "הרמונוס": "Harmonus", "טווין": "Twin 3", "סינטרוניק": "Syntronik 2", "דיסינת": "DSynth",
        "לאבס": "LABS", "וולטאג מודולר": "Voltage Modular", "סרום": "Serum", "הליון": "HALion Sonic SE", "רטרולוג": "Retrologue", "זברלט": "Zebralette", "Serum": "Serum", "kontakt": "Kontakt" };
      const out = [];
      for (const [he, want] of Object.entries(cases)) { const r = instrumentRequest(norm(` תפתח סינת ${he} `)); if (!r || r.name !== want) out.push(`${he} → ${JSON.stringify(r)}`); }
      const v = instrumentRequest(norm(" תפתח סינת ויטל ")); if (!v || !v.unknown) out.push("ויטל (not installed) → " + JSON.stringify(v));
      if (instrumentRequest(norm(" תפתח סינת בס "))) out.push("בס should be the default");
      if (instrumentRequest(norm(" תפתח לופ "), { strict: true })) out.push("תפתח לופ must not open LoopMash");
      window.__copilot.P.installed = saved;
      return out;
    });
    if (bad.length) throw new Error(bad.join(" | "));
  });
  await check("'תפתח סינת זברה' opens Zebra2 (it fell back to HALion silently in live run 20)", async () => {
    await say("תפתח סינת זברה");
    await page.locator(".msg.bot", { hasText: /(?:פתחתי|הוספתי) Zebra2\(x64\)/ }).last().waitFor({ timeout: 25000 });
  });
  await check("'תפתח פיאנוטק' without the word synth opens Pianoteq 8 STAGE", async () => {
    await say("תפתח פיאנוטק");
    await page.locator(".msg.bot", { hasText: /(?:פתחתי|הוספתי) Pianoteq 8 STAGE/ }).last().waitFor({ timeout: 25000 });
  });
  await check("an instrument that isn't installed ('Qwxyz'): no dialog, clear message with choices, kept for teaching", async () => {
    const n = await page.evaluate(() => window.__mcu.S.tracks.length);
    await say("תפתח סינת Qwxyz");
    await page.locator(".msg.bot", { hasText: 'לא מצאתי אינסטרומנט בשם "qwxyz" בפלאגינים שמותקנים אצלך' }).last().waitFor({ timeout: 20000 });
    if (await page.evaluate(() => window.__mcu.S.dialog)) throw new Error("dialog opened");
    if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n) throw new Error("a track was added");
    await page.waitForFunction(() => (window.__logged || []).some((l) => l.includes("Qwxyz") && l.includes("unknown-instrument")), null, { timeout: 5000 });
    await page.locator(".msg.bot button:not([disabled])", { hasText: "ביטול" }).last().click();
  });
  await check("'Zebra7' isn't installed: Copilot offers Zebra2, and the choice opens it", async () => {
    const n = await page.evaluate(() => window.__mcu.S.tracks.length);
    await say("תפתח סינת Zebra7");
    await page.locator(".msg.bot button:not([disabled])", { hasText: /^Zebra2$/ }).last().click();
    await page.waitForFunction((k) => window.__mcu.S.tracks.length === k + 1, n, { timeout: 25000 });
  });
  await check("without the installed list, Cubase's fuzzy match ('Zebra7' → Zebra2(x64)) is asked about; 'בטל' removes it and disables the question", async () => {
    const saved = await page.evaluate(() => { const s = window.__copilot.P.installed; window.__saved = s; window.__copilot.P.installed = null; return !!s; });
    const n = await page.evaluate(() => window.__mcu.S.tracks.length);
    await say("תפתח סינת Zebra7");
    await page.locator(".msg.bot button:not([disabled])", { hasText: "להסיר את הערוץ" }).last().waitFor({ timeout: 25000 });
    await say("בטל");
    await page.waitForFunction((k) => window.__mcu.S.tracks.length === k, n, { timeout: 15000 });
    await page.waitForFunction(() => !document.querySelector(".msg.bot:last-of-type button:not([disabled])") && [...document.querySelectorAll(".msg.bot button")].filter((b) => b.textContent.includes("להסיר את הערוץ")).every((b) => b.disabled), null, { timeout: 5000 });
    await page.evaluate(() => { window.__copilot.P.installed = window.__saved; });
    if (!saved) throw new Error("the installed list was missing before this check");
  });
  await check("'תפתח ריוורב' opens an FX channel with RoomWorks, no manual step (dialog controls appear 600 ms late)", async () => {
    await page.evaluate(() => { window.__mcu.S.childrenAfter = 600; });
    await say("תפתח ריוורב");
    await page.waitForFunction(() => window.__mcu.S.tracks.some((t) => t.type === "fx" && t.inserts[0] === "RoomWorks"), null, { timeout: 25000 });
    await page.locator(".msg.bot", { hasText: /(?:פתחתי|הוספתי) RoomWorks/ }).last().waitFor({ timeout: 20000 });
  });
  await check("'תפתח ערוץ אפקט עם ולהאלה וינטג בשם Big Verb': named FX channel with ValhallaVintageVerb", async () => {
    await say("תפתח ערוץ אפקט עם ולהאלה וינטג בשם Big Verb");
    await page.waitForFunction(() => window.__mcu.S.tracks.some((t) => t.name === "Big Verb" && t.inserts[0] === "ValhallaVintageVerb"), null, { timeout: 25000 });
  });
  await check("rename through Channel Settings: 'תשנה את השם של ערוץ 2 לבס עמוק', then use the Hebrew name", async () => {
    await say("תשנה את השם של ערוץ 2 לבס עמוק");
    await page.waitForFunction(() => window.__mcu.S.tracks[1].name === "בס עמוק", null, { timeout: 20000 });
    await page.locator(".msg.bot", { hasText: "השם שונה" }).last().waitFor({ timeout: 15000 });
    if (await page.evaluate(() => window.__mcu.S.chs)) throw new Error("Channel Settings left open");
    await say("תשתיק את בס עמוק");
    await page.waitForFunction(() => window.__mcu.S.tracks[1].mute === true, null, { timeout: 15000 });
    await say("תשתיק את הגיטרה");   // unknown: the choice card shows remembered names, not the LCD's "??????"
    await page.locator(".msg.bot button", { hasText: "בס עמוק" }).last().waitFor({ timeout: 15000 });
  });
  await check("Copilot comes back to the front after a command (mute), not after opening a synth", async () => {
    let n = await page.evaluate(() => window.__raised || 0);
    await say("תשתיק את הקיק"); await say("תבטל מיוט לקיק");
    await page.waitForFunction((k) => (window.__raised || 0) >= k + 2, n, { timeout: 15000 });
    await page.waitForTimeout(1500);
    n = await page.evaluate(() => window.__raised || 0);
    await say("תפתח סינת רטרולוג");
    await page.locator(".msg.bot", { hasText: /(?:פתחתי|הוספתי) Retrologue/ }).last().waitFor({ timeout: 25000 });
    await page.waitForTimeout(1500);
    if ((await page.evaluate(() => window.__raised || 0)) !== n) throw new Error("raised after opening a synth");
  });
  // Inserts on existing channels and on Stereo Out, through Channel Settings (M1-probe-inserts.md).
  // Copilot closes Channel Settings right after the change it waits for, so this allows a few seconds.
  const noWindowsLeft = async () => {
    try { await page.waitForFunction(() => !window.__mcu.S.chs && !window.__mcu.S.selector && window.__mcu.S.view === "all", null, { timeout: 5000 }); }
    catch (e) { throw new Error("left behind: " + JSON.stringify(await page.evaluate(() => ({ chs: !!window.__mcu.S.chs, sel: !!window.__mcu.S.selector, view: window.__mcu.S.view })))); }
  };
  await check("'תשים קומפרסור על ערוץ 1' (selector opens behind, as the first one after Cubase starts): Compressor in Kick's slot 1, editor brought to the front", async () => {
    await page.evaluate(() => { window.__mcu.S.selectorBehindOnce = true; window.__mcu.S.chsAutoCloseOnce = true; });
    await say("תשים קומפרסור על ערוץ 1");
    await until(`T("Kick").inserts[0] === "Compressor"`, 25000);
    await page.locator(".msg.bot", { hasText: "הוספתי Compressor ב-Insert 1" }).last().waitFor({ timeout: 20000 });
    await noWindowsLeft();
    if (!(await page.evaluate(() => window.__mcu.S.editors.includes("Kick: Ins. 1 - Compressor")))) throw new Error("editor not open");
    if ((await page.evaluate(() => window.__mcu.S.activated)) !== "Kick: Ins. 1 - Compressor") throw new Error("editor not brought to the front");
  });
  await check("'תשים רוורב על ערוץ 6' with slot 1 taken: RoomWorks goes to slot 2, slot 1's editor untouched; 'בטל' removes it", async () => {
    await page.evaluate(() => { window.__mcu.byName("Vocal Chop").inserts[0] = "StereoDelay"; });
    await say("תשים רוורב על ערוץ 6");
    await until(`T("Vocal Chop").inserts[1] === "RoomWorks"`, 25000);
    await page.locator(".msg.bot", { hasText: "הוספתי RoomWorks ב-Insert 2" }).last().waitFor({ timeout: 20000 });
    if (await page.evaluate(() => window.__mcu.S.editors.some((e) => e.includes("Ins. 1 - StereoDelay")))) throw new Error("toggled slot 1's editor");
    await say("בטל");
    await until(`!T("Vocal Chop").inserts[1] && T("Vocal Chop").inserts[0] === "StereoDelay"`, 25000);
    await page.locator(".msg.bot", { hasText: "ביטלתי: RoomWorks ב-" }).last().waitFor({ timeout: 15000 });
    await noWindowsLeft();
  });
  await check("an effect that isn't installed ('תשים Qwxyz על ערוץ 1'): asked before anything opens, kept for teaching", async () => {
    await say("תשים Qwxyz על ערוץ 1");
    await page.locator(".msg.bot", { hasText: 'לא מצאתי אפקט בשם "qwxyz" בפלאגינים שמותקנים אצלך' }).last().waitFor({ timeout: 25000 });
    if (await page.evaluate(() => window.__mcu.S.chs)) throw new Error("Channel Settings opened");
    if ((await page.evaluate(() => window.__mcu.byName("Kick").inserts.filter(Boolean).length)) !== 1) throw new Error("inserts changed");
    await page.waitForFunction(() => (window.__logged || []).some((l) => l.includes("Qwxyz") && l.includes("unknown-effect")), null, { timeout: 5000 });
    await page.locator(".msg.bot button:not([disabled])", { hasText: "ביטול" }).last().click();
    await noWindowsLeft();
  });
  await check("without the installed list, Cubase's fuzzy match ('Compxyz' → Compressor) is asked about, and 'remove' takes the effect out", async () => {
    await page.evaluate(() => { window.__savedFx = window.__copilot.P.installed; window.__copilot.P.installed = null; setTimeout(() => { window.__copilot.P.installed = window.__savedFx; }, 20000); });
    await say("תשים Compxyz על ערוץ 1");
    await until(`T("Kick").inserts[1] === "Compressor"`, 25000);
    await page.locator(".msg.bot button:not([disabled])", { hasText: "להסיר את האפקט" }).last().click();
    await until(`!T("Kick").inserts[1] && T("Kick").inserts[0] === "Compressor"`, 25000);
    await page.evaluate(() => { window.__copilot.P.installed = window.__savedFx; });
    await noWindowsLeft();
  });
  await check("Hebrew names of Daniel's installed effects (live run 20 inventory) and categories are recognised", async () => {
    const bad = await page.evaluate(() => {
      const saved = window.__copilot.P.installed;
      const fx = { "Fx|Reverb": ["RoomWorks", "RoomWorks SE", "REVerence", "REVelation", "ValhallaRoom", "ValhallaShimmer", "Pro-R", "pureVerb", "TR5 CSR Hall"],
        "Fx|Delay": ["StereoDelay", "MonoDelay", "PingPongDelay", "ModMachine", "Replika", "Timeless 3", "ValhallaDelay", "ValhallaFreqEcho"],
        "Fx|Dynamics": ["Compressor", "Limiter", "Gate", "MultibandCompressor", "Squasher", "Pro-C 2", "Pro-L 2", "Supercharger", "TR5 Brickwall Limiter"],
        "Channel Limiter": ["Brickwall Limiter", "Maximizer", "Standard Limiter"], "Fx|EQ": ["Frequency", "StudioEQ", "Pro-Q 3", "CurveEQ"],
        "Fx|Distortion": ["Distortion", "Distroyer", "Quadrafuzz v2", "Saturn 2", "DaTube", "Bitcrusher"], "Fx|Modulation": ["Chorus", "StudioChorus", "Chopper", "Flanger", "Phaser", "ValhallaSpaceModulator"],
        "Fx|Modulation|Delay|Reverb": ["VORTEX Trip"], "Fx": ["ValhallaVintageVerb", "ValhallaSupermassive", "ValhallaPlate", "TAL-Reverb-2"] };
      window.__copilot.P.installed = { instruments: saved.instruments, effects: Object.entries(fx).flatMap(([sub, ns]) => ns.map((name) => ({ name, sub }))) };
      const out = [];
      const want = (text, name) => { const cat = catOf(norm(text)); const r = effectRequest(text, cat || null); if (!r || r.name !== name) out.push(`${text} → ${JSON.stringify(r)}`); };
      want("תשים סאטורן על הבס", "Saturn 2"); want("תשים את הסאטורן על הבס", "Saturn 2"); want("תשים רפליקה על הבס", "Replika");
      want("תשים דיסטרויר על הבס", "Distroyer"); want("תשים וורטקס טריפ על הבס", "VORTEX Trip"); want("תשים פרו קיו על הבס", "Pro-Q 3");
      want("תשים ולהאלה רום על הבס", "ValhallaRoom"); want("תשים צופר על הבס", "Chopper"); want("תשים סופרצ'רג'ר על הבס", "Supercharger");
      want("תשים רוורב על הבס", "RoomWorks"); want("תוסיף רוורב לבס", "RoomWorks"); want("תשים דיליי על הבס", "StereoDelay"); want("תשים קומפרסור על הבס", "Compressor");
      want("תשים כורוס על הבס", "StudioChorus"); want("תשים לימיטר על הסטריאו אאוט", "Brickwall Limiter"); want("תטען את הקומפרסור של קיוביס על הבס", "Compressor");
      want("תפתח ערוץ אפקט עם טיימלס", "Timeless 3"); want("תשים ולהאלה דיליי על הבס", "ValhallaDelay");   // brand + category word (probe 2026-12-01) want("תפתח ערוץ אפקט עם ולהאלה וינטג בשם Big Verb", "ValhallaVintageVerb");
      const amb = effectRequest("תשים ולהאלה על הבס", null); if (!(amb.unknown && amb.suggestions.length === 3 && amb.suggestions.every((n) => /^Valhalla/.test(n)))) out.push("ולהאלה should offer Valhalla effects: " + JSON.stringify(amb));
      const q = effectRequest("תשים קוואדרפאז על הבס", null); if (!(q.unknown && q.suggestions.includes("Quadrafuzz v2"))) out.push("קוואדרפאז should suggest Quadrafuzz v2: " + JSON.stringify(q));
      for (const t of ["תשים מיוט על הבס", "תשים את הווליום של ערוץ 2 על מינוס 10", "תשים סולו על הקיק", "תשים פאן שמאלה על הבס"]) if (effectNamed(t)) out.push(`${t} must not be an effect: ${JSON.stringify(effectNamed(t))}`);
      window.__copilot.P.installed = saved;
      return out;
    });
    if (bad.length) throw new Error(bad.join(" | "));
  });
  await check("'תשים סאטורן על ערוץ 2' (no category word) loads Saturn 2 into Bass", async () => {
    await say("תשים סאטורן על ערוץ 2");
    await until(`S.tracks[1].inserts.includes("Saturn 2")`, 25000);
    await page.locator(".msg.bot", { hasText: /(?:פתחתי|הוספתי) Saturn 2/ }).last().waitFor({ timeout: 20000 });
    await say("בטל"); await until(`!S.tracks[1].inserts.includes("Saturn 2")`, 25000);
  });
  await check("'תפתח ערוץ אפקט עם סאטורן' opens an FX channel with Saturn 2, named in the chat with Cubase's full name", async () => {
    await say("תפתח ערוץ אפקט עם סאטורן");
    await page.waitForFunction(() => window.__mcu.S.tracks.some((t) => t.type === "fx" && t.inserts[0] === "Saturn 2"), null, { timeout: 25000 });
    await page.locator(".msg.bot", { hasText: /(?:פתחתי|הוספתי) Saturn 2 בערוץ האפקט FX \d+-Saturn 2/ }).last().waitFor({ timeout: 20000 });
    await page.locator(".msg.bot", { hasText: /נוצר ערוץ FX \d+-Saturn 2 \(/ }).last().waitFor({ timeout: 5000 });   // the full name already in the first line (live run 23)
  });
  await check("'תפתח גרופ' (without the word channel) opens a group (live run 22)", async () => {
    const n = await page.evaluate(() => window.__mcu.S.tracks.filter((t) => t.type === "group").length);
    await say("תפתח גרופ");
    await page.waitForFunction((k) => window.__mcu.S.tracks.filter((t) => t.type === "group").length === k + 1, n, { timeout: 25000 });
    await page.locator(".msg.bot", { hasText: /נוצר ערוץ Group \d/ }).last().waitFor({ timeout: 20000 });
  });
  await check("an unknown effect on a channel ('תשים קוואדרפאז על ערוץ 2') gets the effect question; the suggestion loads it (live run 22)", async () => {
    await say("תשים קוואדרפאז על ערוץ 2");
    await page.locator(".msg.bot button:not([disabled])", { hasText: "Quadrafuzz v2" }).last().click();
    await until(`S.tracks[1].inserts.includes("Quadrafuzz v2")`, 25000);
    await page.waitForFunction(() => (window.__logged || []).some((l) => l.includes("קוואדרפאז") && l.includes("unknown-effect")), null, { timeout: 5000 });
    await page.waitForFunction(() => (window.__mcu.S.moved || []).some((t) => /Quadrafuzz/.test(t)), null, { timeout: 5000 })
      .catch(async () => { throw new Error("editor not moved out from under Copilot: " + JSON.stringify(await page.evaluate(() => ({ moved: window.__mcu.S.moved, editors: window.__mcu.S.editors, log: window.__copilot.LOG.slice(-12) })))); });
    await say("בטל"); await until(`!S.tracks[1].inserts.includes("Quadrafuzz v2")`, 25000);
  });
  await check("'תפתח קוואדרפאז' (no channel) offers the close effect as an FX channel", async () => {
    await say("תפתח קוואדרפאז");
    await page.locator(".msg.bot button:not([disabled])", { hasText: "Quadrafuzz v2" }).last().waitFor({ timeout: 15000 });
    await page.locator(".msg.bot button:not([disabled])", { hasText: "ביטול" }).last().click();
  });
  await check("Cubase busy, PLUG-INS lands late: the PAN header is never read as a slot (Replika, live run 23); a too-wide editor leaves Copilot on top", async () => {
    await page.evaluate(() => { window.__mcu.S.busyAfterInsert = 2500; });
    const n = await page.evaluate(() => window.__raised || 0);
    await say("תשים פרו קיו על ערוץ 5");
    await page.locator(".msg.bot", { hasText: "הוספתי Pro-Q 3 ב-Insert 1" }).last().waitFor({ timeout: 40000 });
    await page.evaluate(() => { window.__mcu.S.busyAfterInsert = 0; });
    if (await page.locator(".msg.bot", { hasText: "Left-Right" }).count()) throw new Error("read the PAN header as a slot");
    await page.waitForFunction((k) => (window.__raised || 0) > k, n, { timeout: 5000 }).catch(() => { throw new Error("Copilot not raised above the too-wide editor"); });
    await say("בטל"); await until(`!S.tracks[4].inserts[0]`, 30000);
  });
  await check("a plugin that is slow to show in its slot: read back again, not reported as failed (Replika, live run 22)", async () => {
    await page.evaluate(() => { window.__mcu.S.slowSlotOnce = 3000; });
    await say("תשים קומפרסור על ערוץ 4");
    await page.locator(".msg.bot", { hasText: "הוספתי Compressor ב-Insert 1" }).last().waitFor({ timeout: 30000 });
    await say("בטל"); await until(`!S.tracks[3].inserts[0]`, 25000);
  });
  await check("'תשים לימיטר על הסטריאו אאוט' (Cubase closes the window by itself 4 times first): Brickwall Limiter in Stereo Out's first free slot (slot 1 = Copilot), views restored; 'בטל' removes it even when a view switch is lost", async () => {
    await page.evaluate(() => { window.__mcu.S.chsAutoClose = 4; });
    await say("תשים לימיטר על הסטריאו אאוט");
    await until(`S.master[1] === "Brickwall Limiter" && S.master[0] === "Copilot"`, 30000);
    await page.locator(".msg.bot", { hasText: "הוספתי Brickwall Limiter ב-Insert 2 של Stereo Out" }).last().waitFor({ timeout: 20000 });
    await noWindowsLeft();
    await page.evaluate(() => { window.__mcu.S.loseShiftOnce = true; });
    await say("בטל");
    await until(`!S.master[1] && S.master[0] === "Copilot"`, 30000);
    await noWindowsLeft();
    await page.waitForFunction(() => window.__copilot.P.channels.length === window.__mcu.S.tracks.length, null, { timeout: 15000 });
  });
  await check("a failed undo keeps its entry: the next 'בטל' retries it, not an earlier action (live run 17)", async () => {
    await say("תשים קומפרסור על ערוץ 3");
    await until(`T("Lead Synth").inserts[0] === "Compressor"`, 25000);
    await page.locator(".msg.bot", { hasText: "הוספתי Compressor ב-Insert 1 של" }).last().waitFor({ timeout: 20000 });
    await page.evaluate(() => { window.__mcu.S.editDeaf = true; });
    const k = await page.locator(".msg.bot", { hasText: "ניסיתי לבטל" }).count();
    await say("בטל");
    await page.waitForFunction((n) => [...document.querySelectorAll(".msg.bot")].filter((m) => m.textContent.includes("ניסיתי לבטל")).length > n, k, { timeout: 60000 });
    await page.evaluate(() => { window.__mcu.S.editDeaf = false; });
    if ((await page.evaluate(() => window.__mcu.byName("Kick").inserts[0])) !== "Compressor") throw new Error("Kick's insert touched");
    await say("בטל");
    await until(`!T("Lead Synth").inserts[0]`, 30000);
    if ((await page.evaluate(() => window.__mcu.byName("Kick").inserts[0])) !== "Compressor") throw new Error("an earlier action was undone");
    await noWindowsLeft();
  });
  // Step 3 (Daniel, 2026-11-30): sends from several synths to several FX channels, by the names Copilot gave them.
  const pickIfAsked = async (label) => { const q = page.locator(".msg.bot button:not([disabled])", { hasText: label }); if (await q.count()) await q.last().click(); };
  await check("sends: Serum → reverb, Zebra → delay (StereoDelay over Timeless 3, no question), Serum → delay (2nd slot), HALion → Timeless by name; full names; 'בטל' ×4", async () => {
    await say("תפתח דיליי");
    await page.waitForFunction(() => window.__mcu.S.tracks.some((t) => t.type === "fx" && t.inserts[0] === "StereoDelay"), null, { timeout: 25000 });
    await page.locator(".msg.bot", { hasText: /(?:פתחתי|הוספתי) StereoDelay בערוץ האפקט FX \d+-StereoDelay/ }).last().waitFor({ timeout: 20000 });
    await say("תפתח ערוץ אפקט עם טיימלס");
    await page.waitForFunction(() => window.__mcu.S.tracks.some((t) => t.type === "fx" && t.inserts[0] === "Timeless 3"), null, { timeout: 25000 });
    await page.locator(".msg.bot", { hasText: /(?:פתחתי|הוספתי) Timeless 3 בערוץ האפקט/ }).last().waitFor({ timeout: 20000 });
    const sendsOf = (re) => page.evaluate((src) => window.__mcu.S.tracks.filter((t) => new RegExp(src).test(t.name)).map((t) => t.sends.filter((x) => x.bus).map((x) => x.bus.name + (x.on ? ":on" : ":off"))), re);
    const said = async (text, done) => { const k = await page.locator(".msg.bot").count(); await say(text); await page.waitForFunction((n) => document.querySelectorAll(".msg.bot").length > n, k, { timeout: 15000 }); await page.waitForTimeout(400); if (await page.locator(".msg.bot", { hasText: "לאיזה ערוץ לשלוח" }).count() > asksTo) throw new Error(`asked which destination for "${text}"`);
      await pickIfAsked(/Serum|Zebra2|HALion/); await page.waitForFunction(done, null, { timeout: 30000 }); };
    const asksTo = await page.locator(".msg.bot", { hasText: "לאיזה ערוץ לשלוח" }).count();
    await said("תשלח מהסרום לרוורב", () => window.__mcu.S.tracks.some((t) => /^Serum/.test(t.name) && t.sends.some((x) => x.bus && /RoomWorks/.test(x.bus.name) && x.on)));
    await said("תשלח מהזברה לדיליי", () => window.__mcu.S.tracks.some((t) => /^Zebra/.test(t.name) && t.sends.some((x) => x.bus && /StereoDelay/.test(x.bus.name) && x.on)));
    await said("תשלח מהסרום לדיליי", () => window.__mcu.S.tracks.some((t) => /^Serum/.test(t.name) && t.sends.filter((x) => x.bus && x.on).length === 2));
    await said("תשלח מהליון לטיימלס", () => window.__mcu.S.tracks.some((t) => /^HALion/.test(t.name) && t.sends.some((x) => x.bus && /Timeless/.test(x.bus.name) && x.on)));   // "מהליון" failed in live run 25
    await page.locator(".msg.bot", { hasText: /Send 1 של HALion Sonic SE \d+ נשלח אל FX \d+-Timeless 3 ופועל/ }).last().waitFor({ timeout: 5000 });
    const serum = await sendsOf("^Serum");
    if (!serum.some((l) => l.some((x) => /RoomWorks/.test(x)) && l.some((x) => /StereoDelay/.test(x)))) throw new Error("Serum sends: " + JSON.stringify(serum));
    for (let k = 0; k < 4; k++) { await say("בטל"); await page.waitForTimeout(300); }
    await page.waitForFunction(() => window.__mcu.S.tracks.every((t) => !/^(Serum|Zebra|HALion)/.test(t.name) || t.sends.every((x) => !x.bus)), null, { timeout: 80000 });
  });
  await check("words inside other words never trigger a command: a send 'מהסרום' is not a delete (live run 26), 'Harmonus' not arm, 'Expander' not pan", async () => {
    const bad = await page.evaluate(() => {
      const out = [];
      const routeOf = (text) => { const t = norm(text); return { del: / [וה]?(תמחק|תמחוק|מחק|delete|remove|תסיר|הסר) /.test(t) && !/(תשלח|שלח|סנד|\bsend\b)/.test(t), arm: /(תכין להקלטה|דרוך|\barm\b)/.test(t), pan: /(פאן|\bpan\b|תסובב|תזיז)/.test(t) }; };
      if (routeOf("תשלח מהסרום לטיימלס").del) out.push("send taken as delete");
      if (!routeOf("תמחק את הקלאפ").del) out.push("a real delete not recognised");
      if (routeOf("תשים Harmonus על ערוץ 2").arm) out.push("Harmonus taken as arm");
      if (routeOf("תשים Expander על הבס").pan) out.push("Expander taken as pan");
      return out;
    });
    if (bad.length) throw new Error(bad.join(" | "));
    const n = await page.evaluate(() => window.__mcu.S.tracks.length);
    const k = await page.locator(".msg.bot", { hasText: "למחוק את" }).count();
    await say("תשלח מהסרום לטיימלס");
    await page.waitForFunction(() => window.__mcu.S.tracks.some((t) => /^Serum/.test(t.name) && t.sends.some((x) => x.bus && /Timeless/.test(x.bus.name) && x.on)), null, { timeout: 30000 });
    if ((await page.locator(".msg.bot", { hasText: "למחוק את" }).count()) !== k) throw new Error("asked to delete");
    if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n) throw new Error("tracks changed");
    await say("בטל");
    await page.waitForFunction(() => window.__mcu.S.tracks.every((t) => !/^Serum/.test(t.name) || t.sends.every((x) => !x.bus)), null, { timeout: 30000 });
  });
  // Removing (Daniel, 2026-12-01): effects the same way they are put on, tracks with a confirmation.
  await check("'תעיף את הסאטורן מערוץ 2' removes it from its slot; 'בטל' puts it back in the same slot", async () => {
    await say("תשים סאטורן על ערוץ 2");
    await until(`S.tracks[1].inserts.includes("Saturn 2")`, 30000);
    const slot = await page.evaluate(() => window.__mcu.S.tracks[1].inserts.indexOf("Saturn 2"));
    await say("תעיף את הסאטורן מערוץ 2");
    await until(`!S.tracks[1].inserts.includes("Saturn 2")`, 30000);
    await page.locator(".msg.bot", { hasText: /הסרתי את Saturn 2 מ-Insert \d+ של/ }).last().waitFor({ timeout: 15000 });
    await say("בטל");
    await page.waitForFunction((k) => window.__mcu.S.tracks[1].inserts[k] === "Saturn 2", slot, { timeout: 30000 });
    await say("תמחק את הסאטורן"); // no channel: the one Copilot put on
    await until(`!S.tracks[1].inserts.includes("Saturn 2")`, 30000);
  });
  await check("'תוריד את הקומפרסור מהקיק' removes Kick's Compressor (not its volume)", async () => {
    const fader = await page.evaluate(() => window.__mcu.byName("Kick").fader);
    await say("תוריד את הקומפרסור מהקיק");
    await until(`!T("Kick").inserts.includes("Compressor")`, 30000);
    if ((await page.evaluate(() => window.__mcu.byName("Kick").fader)) !== fader) throw new Error("the fader moved");
    await say("בטל"); await until(`T("Kick").inserts.includes("Compressor")`, 30000);
  });
  await check("limiter on Stereo Out: 'תמחק את הלימיטר' (no channel) finds it there; Copilot's own slot is never touched", async () => {
    await say("תשים לימיטר על הסטריאו אאוט");
    await until(`S.master.includes("Brickwall Limiter")`, 40000);
    await page.evaluate(() => { window.__copilot.P.placed = []; });   // as after a restart: Copilot doesn't remember putting it there
    await say("תמחק את הלימיטר");
    await until(`!S.master.includes("Brickwall Limiter") && S.master[0] === "Copilot"`, 40000);
  });
  // Settings inside effects (Daniel, 2026-12-01; pages measured in M1-probe-params-presets.md).
  await check("'תוריד 3 dB בלימיטר של המאסטר' lowers Brickwall Limiter's Threshold from -3 to -6 dB, read back; 'בטל' restores it", async () => {
    await say("תשים לימיטר על הסטריאו אאוט");
    await until(`S.master.includes("Brickwall Limiter")`, 40000);
    const thr = () => page.evaluate(() => { const h = window.__mcu.S.masterHolder.params; const slot = window.__mcu.S.master.indexOf("Brickwall Limiter"); return h && h[slot] ? h[slot].list[0].v : -3; });
    const masterBefore = await page.evaluate(() => JSON.stringify(window.__mcu.S.master));
    await say("תוריד 3 dB בלימיטר של המאסטר");   // live, 2026-12-01: this put another limiter (and a De Esser) on Stereo Out
    await page.locator(".msg.bot", { hasText: /Brickwall Limiter ב-Stereo Out: Threshold -3\.0 dB → -[56]\.\d/ }).last().waitFor({ timeout: 60000 });
    if ((await page.evaluate(() => JSON.stringify(window.__mcu.S.master))) !== masterBefore) throw new Error("Stereo Out's inserts changed");
    const v = await thr(); if (Math.abs(v + 6) > 0.2) throw new Error("threshold " + v);
    await say("בטל");
    await page.waitForFunction(() => { const S = window.__mcu.S, slot = S.master.indexOf("Brickwall Limiter"); return Math.abs(S.masterHolder.params[slot].list[0].v + 3) <= 0.2; }, null, { timeout: 60000 });
    await say("תוריד את הלימיטר מהמאסטר"); await until(`!S.master.includes("Brickwall Limiter")`, 40000);
  });
  await check("delay on channel 4: 'תגביר לו את הפידבק' (+10 % on Feedback 1 and 2), 'תטען עליו 40% פנינג', 'תוריד את המיקס של הדיליי ל-20'", async () => {
    await say("תשים דיליי על ערוץ 4");
    await until(`S.tracks[3].inserts.includes("StereoDelay")`, 30000);
    const pv = (name) => page.evaluate((n) => { const t = window.__mcu.S.tracks[3], slot = t.inserts.indexOf("StereoDelay"); return t.params[slot].list.filter((p) => p.n === n).map((p) => p.v); }, name);
    await say("תגביר לו את הפידבק");
    await page.waitForFunction(() => { const t = window.__mcu.S.tracks[3], slot = t.inserts.indexOf("StereoDelay"); return t.params && t.params[slot] && t.params[slot].list.filter((p) => /^Feedba/.test(p.n)).every((p) => Math.abs(p.v - 60) <= 0.8); }, null, { timeout: 90000 })
      .catch(async () => { throw new Error("feedback: " + JSON.stringify([await pv("Feedba1"), await pv("Feedba2")])); });
    await say("תטען עליו 40% פנינג");
    await page.waitForFunction(() => { const t = window.__mcu.S.tracks[3], slot = t.inserts.indexOf("StereoDelay"); return t.params[slot].list.filter((p) => /^Pan/.test(p.n)).every((p) => Math.abs(p.v - 40) <= 1.6); }, null, { timeout: 90000 })
      .catch(async () => { throw new Error("pan: " + JSON.stringify([await pv("Pan1"), await pv("Pan2")])); });
    await say("תוריד את המיקס של הדיליי ל-20");
    await page.waitForFunction(() => { const t = window.__mcu.S.tracks[3], slot = t.inserts.indexOf("StereoDelay"); return t.params[slot].list.filter((p) => /^Mix/.test(p.n)).every((p) => Math.abs(p.v - 20) <= 0.8); }, null, { timeout: 90000 })
      .catch(async () => { throw new Error("mix: " + JSON.stringify([await pv("Mix1"), await pv("Mix2")])); });
    const safe = await page.evaluate(() => ({ vpot3: window.__mcu.S.vpot3, page1: window.__mcu.S.page1Turns }));
    if (safe.vpot3 || safe.page1) throw new Error("turned a V-Pot on page 01: " + JSON.stringify(safe));
    await say("תוריד את הדיליי מערוץ 4"); await until(`!S.tracks[3].inserts.includes("StereoDelay")`, 30000);
  });
  // Presets (Daniel 2026-12-01: "תפתח סינת מסוים ותטען עליו את הסאונד הזה"; probe and live run 29 for the browser).
  const loadedIn = (re) => page.evaluate((src) => { const L = window.__mcu.S.loaded || {}; const k = Object.keys(L).filter((x) => new RegExp(src).test(x)).pop(); return k ? L[k] : null; }, re);
  await check("'תפתח סינת רטרולוג ותטען עליו בס' opens Retrologue and loads a Bass preset through Cubase's browser", async () => {
    await page.evaluate(() => { window.__mcu.S.resultsFocusOnce = true; window.__mcu.S.resultsCloseMs = 5000; });   // the first double-click only focuses it; it closes ~5 s after loading (live run 30)
    await say("תפתח סינת רטרולוג ותטען עליו בס");
    await page.waitForFunction(() => Object.keys(window.__mcu.S.loaded || {}).some((k) => /Retrologue/.test(k)), null, { timeout: 60000 });
    const p = await loadedIn("Retrologue"); if (!/Bass/i.test(p)) throw new Error("loaded " + p);
    await page.waitForFunction(() => !window.__mcu.S.results, null, { timeout: 15000 }).catch(() => { throw new Error("browser left open"); });
    await page.locator(".msg.bot", { hasText: "טענתי ב-Retrologue את הפריסט הראשון שמתאים ל-Bass" }).last().waitFor({ timeout: 15000 });   // reported as loaded (live run 30 said NOT_LOADED)
    await page.evaluate(() => { window.__mcu.S.resultsCloseMs = 0; });
  });
  await check("'תטען בו תופים' (Daniel's words) loads a drum preset into the synth just opened", async () => {
    await say("תטען בו תופים");
    await page.waitForFunction(() => { const L = window.__mcu.S.loaded || {}; return Object.keys(L).some((k) => /Retrologue/.test(k) && /Drum/i.test(L[k])); }, null, { timeout: 40000 });
  });
  await check("a preset by its exact name: 'תטען את הפריסט \"Tiger Blood\"'", async () => {
    await say('תטען את הפריסט "Tiger Blood"');
    await page.waitForFunction(() => Object.values(window.__mcu.S.loaded || {}).includes("Tiger Blood"), null, { timeout: 40000 });
    await page.locator(".msg.bot", { hasText: "טענתי ב-Retrologue" }).last().waitFor({ timeout: 10000 });
  });
  await check("a synth whose presets aren't in Cubase (Serum): clear answer, browser closed", async () => {
    await say("תפתח סינת סרום ותטען עליו פד");
    await page.locator(".msg.bot", { hasText: /לא מצאתי ב-Serum פריסט/ }).last().waitFor({ timeout: 60000 });
    if (await page.evaluate(() => !!window.__mcu.S.results)) throw new Error("browser left open");
  });
  await check("'תשים ולהאלה דיליי על ערוץ 5', then 'תגביר את הפידבק של הולהאלה ל-80' (the brand alone, live run 29) → its Feedbac 80 %", async () => {
    await say("תשים ולהאלה דיליי על ערוץ 5");
    await until(`S.tracks[4].inserts.includes("ValhallaDelay")`, 30000);
    await say("תגביר את הפידבק של הולהאלה ל-80");
    await page.waitForFunction(() => { const t = window.__mcu.S.tracks[4], slot = t.inserts.indexOf("ValhallaDelay"); const f = t.params && t.params[slot] && t.params[slot].fx === "ValhallaDelay" && t.params[slot].list.find((p) => p.n === "Feedbac"); return !!f && Math.abs(f.v - 80) <= 0.8; }, null, { timeout: 90000 });
    await say("תעיף את הולהאלה מערוץ 5"); await until(`!S.tracks[4].inserts.includes("ValhallaDelay")`, 30000);
  });
  // Daniel's own session (2026-12-01, build f4eea27), request by request.
  const sayWait = async (text, re, ms = 30000) => {
    const k = await page.locator(".msg.bot").count(); await say(text);
    // "בטל" after a request that changed nothing asks first (live runs 47, 49): the checks that undo past one answer yes
    const ask = /לבטל את הפעולה שלפניה/.source, src = text === "בטל" && !re.source.includes("לבטל את הפעולה שלפניה") ? `${re.source}|${ask}` : re.source;
    await page.waitForFunction(([n, s]) => [...document.querySelectorAll(".msg.bot")].slice(n).some((m) => new RegExp(s).test(m.textContent)), [k, src], { timeout: ms });
    if (src !== re.source && (await page.evaluate(([n, s]) => [...document.querySelectorAll(".msg.bot")].slice(n).some((m) => new RegExp(s).test(m.textContent)), [k, ask]))) {
      const k2 = await page.locator(".msg.bot").count();
      await page.locator(".msg.bot button", { hasText: "לבטל אותה" }).last().click();
      await page.waitForFunction(([n, s]) => [...document.querySelectorAll(".msg.bot")].slice(n).some((m) => new RegExp(s).test(m.textContent)), [k2, re.source], { timeout: ms });
    }
  };
  await check("Daniel 1: with no channels, 'תשתיק את הקיק' says there are none (it showed an empty choice)", async () => {
    await page.evaluate(() => { const d = window.__copilot.drv; window.__realChannels = d.channels; d.channels = async () => []; window.__copilot.P.channels = []; });
    await sayWait("תשתיק את הקיק", /אין עדיין ערוצים בפרויקט/);
    await page.evaluate(async () => { window.__copilot.drv.channels = window.__realChannels; window.__copilot.P.channels = await window.__copilot.drv.channels(); });
  });
  await check("Daniel 2: 'תפתח ווקאל' opens an audio track named Vocal (it opened Vocal Doubler)", async () => {
    const n = await page.evaluate(() => window.__mcu.S.tracks.length);
    await say("תפתח ווקאל");
    await page.waitForFunction((k) => window.__mcu.S.tracks.length === k + 1, n, { timeout: 30000 });
    const t = await page.evaluate(() => window.__mcu.S.tracks[window.__mcu.S.tracks.length - 1]);
    if (t.type !== "audio" || t.name !== "Vocal") throw new Error(JSON.stringify({ type: t.type, name: t.name }));
  });
  await check("Daniel 3: 'תפתח ערוץ ווקאל חדש על אינפוט 2' opens it as 'Vocal 2' and says input selection isn't possible yet", async () => {
    await sayWait("תפתח ערוץ ווקאל חדש על אינפוט 2", /בחירת אינפוט עוד לא נתמכת/);
    // live run 31: two tracks named "Vocal" made "הנבחר" and the questions ambiguous; the second one is "Vocal 2"
    await page.waitForFunction(() => { const t = window.__mcu.S.tracks; return t[t.length - 1].name === "Vocal 2"; }, null, { timeout: 30000 });
  });
  await check("live run 31: two tracks named 'Vocal', 'תוסיך אפקט דילאי לערוץ הנבחר' puts it on the selected one (Select LED)", async () => {
    const last = await page.evaluate(() => window.__mcu.S.tracks.length - 1);
    // renamed by hand in Cubase: Copilot's list still says "Vocal 2" until it reads the names again (live run 32)
    await page.evaluate((i) => { window.__mcu.S.tracks[i].name = "Vocal"; window.__mcu.feedback(); }, last);
    await new Promise((r) => setTimeout(r, 3500));
    await say(`תבחר את ערוץ ${last + 1}`);
    await page.waitForFunction((i) => window.__mcu.S.tracks[i].sel === true, last, { timeout: 15000 });
    await say("תוסיך אפקט דילאי לערוץ הנבחר");
    await until(`S.tracks[${last}].inserts.includes("StereoDelay")`, 40000);
    if (await page.evaluate(() => window.__mcu.S.tracks.filter((t) => t.name === "Vocal" && t.inserts.includes("StereoDelay")).length) !== 1) throw new Error("the delay went on both or the other one");
    await say("בטל"); await until(`!S.tracks[${last}].inserts.includes("StereoDelay")`, 30000);
    // selected with the mouse in Cubase, no command: the Select LED decides
    await page.evaluate((i) => { const S = window.__mcu.S; S.tracks.concat(S.io).forEach((t) => (t.sel = false)); S.tracks[i].sel = true; window.__mcu.feedback(); }, last);
    await new Promise((r) => setTimeout(r, 3500));
    await say("תוסיך אפקט דילאי לערוץ הנבחר");
    await until(`S.tracks[${last}].inserts.includes("StereoDelay")`, 40000);
    await say("בטל"); await until(`!S.tracks[${last}].inserts.includes("StereoDelay")`, 30000);
    await page.evaluate((i) => { window.__mcu.S.tracks[i].name = "Vocal 2"; window.__mcu.feedback(); }, last);
  });
  await check("Daniel 4: metronome off and on (key C), with undo; the state is read, not guessed", async () => {
    await sayWait("תכבה את המטרונום", /המטרונום כבוי/);
    if (await page.evaluate(() => window.__mcu.S.metronome)) throw new Error("still on");
    await sayWait("תכבה את המטרונום", /המטרונום כבר כבוי/);
    await sayWait("בטל", /ביטלתי: כיבוי המטרונום/);
    if (!(await page.evaluate(() => window.__mcu.S.metronome))) throw new Error("undo left it off");
    await sayWait("המטרונום דולק?", /המטרונום דולק/);
  });
  await check("metronome: when 'C' isn't its key command, a real click on the Click button turns it off", async () => {
    await page.evaluate(() => { window.__mcu.S.clickKeyDeaf = true; });
    await sayWait("בלי מטרונום", /המטרונום כבוי/);
    await page.evaluate(() => { window.__mcu.S.clickKeyDeaf = false; });
    await sayWait("תדליק את המטרונום", /המטרונום דולק/);
  });
  await check("Daniel 4: tempo 'תגביר את ה-bpm של הטראק ל123' sets 123 (read back), relative changes, range, undo", async () => {
    await sayWait("תגביר את ה-bpm של הטראק ל123", /הטמפו: 120 → 123 BPM/);
    if ((await page.evaluate(() => window.__mcu.S.tempo)) !== 123) throw new Error("tempo " + (await page.evaluate(() => window.__mcu.S.tempo)));
    await sayWait("תוריד את הטמפו ב-3", /הטמפו: 123 → 120 BPM/);
    await sayWait("מה הטמפו?", /הטמפו עכשיו 120 BPM/);
    await sayWait("תשנה את הטמפו ל-500", /בין 30 ל-300/);
    // live run 47: the out-of-range request changed nothing, so "בטל" asks before undoing the change before it
    await sayWait("בטל", /לבטל את הפעולה שלפניה: טמפו 120/);
    { const k = await page.locator(".msg.bot").count(); await page.locator(".msg.bot button", { hasText: "לבטל אותה" }).last().click();
      await page.waitForFunction((n) => [...document.querySelectorAll(".msg.bot")].slice(n).some((m) => /ביטלתי: טמפו 120/.test(m.textContent)), k, { timeout: 30000 }); }
    if ((await page.evaluate(() => window.__mcu.S.tempo)) !== 123) throw new Error("undo: tempo " + (await page.evaluate(() => window.__mcu.S.tempo)));
    await sayWait("תכבה את המטרונום ותשנה את הטמפו ל-120", /הטמפו: 123 → 120 BPM/);
    if (await page.evaluate(() => window.__mcu.S.metronome)) throw new Error("the first clause didn't turn the metronome off");
    await sayWait("תדליק את המטרונום", /המטרונום דולק/);
    if (await page.evaluate(() => window.__mcu.S.tempoEdit)) throw new Error("the tempo editor was left open");
  });
  await check("live runs 54–55: a menu toggle is reported as switched (Cubase's menu state is frozen) and undone; MediaBay opens once and stays open; loops search opens MediaBay; Preferences requests point into Preferences", async () => {
    const S = () => page.evaluate(() => window.__mcu.S);
    await sayWait("תפעיל פרי רול", /החלפתי מצב: .*Use Pre-roll/);
    await sayWait("בטל", /ביטלתי/);
    if ((await S()).checks["Transport > Pre-roll & Post-roll > Use Pre-roll"]) throw new Error("undo didn't switch pre-roll back");
    const cyc = (await S()).cycle, runs0 = ((await S()).menuRuns || []).length;
    await page.evaluate(() => { window.__mcu.S.noSampleFolders = true; SAMPLE_FOLDERS = null; });   // no sound folder: Cubase's MediaBay
    await sayWait("תחפש לופים", /MediaBay/);
    await sayWait("תחפש לופ של תופים", /MediaBay.*כבר פתוח/);
    await page.evaluate(() => { window.__mcu.S.noSampleFolders = false; SAMPLE_FOLDERS = null; });
    if (((await S()).menuRuns || []).slice(runs0).filter((x) => x === "Media > MediaBay").length !== 1) throw new Error("MediaBay's command ran twice (it closes it)");
    await sayWait("תעשה שהלופ יעקוב אחרי בחירת הטווח", /Cycle Follows Range Selection/);
    await sayWait("תשנה את צבע הרקע של חלון הפרויקט", /Custom Color Scheme/);
    if ((await S()).cycle !== cyc) throw new Error("the Cycle changed");
    if (((await S()).menuRuns || []).some((x) => /Colorize/.test(x))) throw new Error("Colorize was run");
    await sayWait("תציג טאבים לגיטרה", /עורך תווים.*Tablature/);
    await page.evaluate(() => { const s = window.__mcu.S; s.openWindows = (s.openWindows || []).filter((w) => w !== "Preferences" && w !== "MediaBay"); });
  });
  await check("probe P53: the time signature in the Transport Bar's field (read, set, already, undo); without its offset, where it is", async () => {
    await page.evaluate(() => { window.__copilot.TRANSPORT.sigX = null; });
    await sayWait("תשנה את המשקל ל-7/8", /עוד לא משנה לבד.*7\/8/);
    await page.evaluate(() => { window.__copilot.TRANSPORT.sigX = 590; window.__mcu.S.sigX = 592; });
    await sayWait("תשנה את המשקל ל-7/8", /המשקל: 4\/4 → 7\/8/);
    await sayWait("תשנה את המשקל ל-7/8", /המשקל כבר 7\/8/);
    await sayWait("בטל", /ביטלתי: משקל 7\/8/);
    const st = await page.evaluate(() => { const s = window.__mcu.S; return { sig: s.sig, t: s.tempo, ms: !!s.metronomeSetup, ed: s.tempoEdit }; });
    if (st.sig !== "4/4" || st.ms || st.ed) throw new Error(JSON.stringify(st));
  });
  await check("sound library (Splice and the user's folders): found by Hebrew words, BPM and key; played through Cubase; imported with File > Import onto the selected track; dragged; Splice opened; a folder of the user's", async () => {
    const S = () => page.evaluate(() => window.__mcu.S);
    await sayWait("תביא לי קיק מספלייס", /מצאתי 2 סאונדים/);
    if (JSON.stringify((await S()).lastSampleWords) !== JSON.stringify(["kick|kik|bd_|_bd|bassdrum"])) throw new Error("words " + JSON.stringify((await S()).lastSampleWords));
    await sayWait("תביא לי קיק פסיי 145", /מצאתי 1 סאונדים/);
    await sayWait("תשמיע את הראשון", /משמיע: PSY_Kick_Rolling_145_F/);
    if (!/PSY_Kick/.test((await S()).previewing || "")) throw new Error("not previewing");
    await sayWait("תעצור את ההשמעה", /עצרתי את ההשמעה/);
    if ((await S()).previewing) throw new Error("preview not stopped");
    // ייבוא (button) onto the selected track: Import Audio File's dialog gets the path, Import Options its OK
    const k = await page.locator(".msg.bot").count();
    await page.locator(".smp button[data-smp='import']").last().click();
    await page.waitForFunction((n) => [...document.querySelectorAll(".msg.bot")].slice(n).some((m) => /ייבאתי את PSY_Kick_Rolling_145_F/.test(m.textContent)), k, { timeout: 30000 });
    let st = await S();
    if (!(st.imported || []).some((x) => /PSY_Kick/.test(x.path)) || (st.openWindows || []).some((w) => /Audio File|Import Options/.test(w))) throw new Error("import: " + JSON.stringify([st.imported, st.openWindows]));
    await sayWait("תביא לופ בס בפה מינור", /PSY_145_bass_loop_Fm/);
    await sayWait("תמצא ווקאל וואן שוט", /VOX_hey_shout_one_shot/);
    await page.locator(".smp [data-smp='drag']").last().dispatchEvent("mousedown", { button: 0 });
    await page.waitForFunction(() => (window.__mcu.S.dragged || []).some((p) => /VOX_hey/.test(p)), null, { timeout: 10000 });
    await sayWait("תביא לי סנר", /לא מצאתי סאונד שמתאים ל-snare/);
    await sayWait("תפתח את ספלייס", /פתחתי את Splice/);
    await sayWait("תיקיית הסאמפלים שלי היא D:\\Samples\\Drums", /הוספתי את D:\\Samples\\Drums/);
    await sayWait("תחזיר את המיקס לפרויקט", /Import into Project/);
    await page.evaluate(() => { try { localStorage.removeItem("copilot.sampleFolders"); } catch (e) {} SAMPLE_FOLDERS = null; });
  });
  await check("Vortex Forge: music asked for in Hebrew or English is made by the engine and imported onto a new audio track; parts also give a marker MIDI; the engine is started when down; near-misses go elsewhere", async () => {
    const S = () => page.evaluate(() => window.__mcu.S);
    const near = await page.evaluate(() => ["תפתח ערוץ אודיו חדש", "תעשה פייד אין לקליפ", "תיצור ערוץ מידי פסי", "תביא לי קיק פסיי 145", "תעשה את הבס יותר חזק", "תכין מרקר באינטרו", "make the kick louder", "תעשה לופ על 8 תיבות", "תעשה סולו לקיק", "create a new audio track", "תעשה טראק חדש", "תיצור רוורב אפל", "תעשה ברייק בתיבה 30"]
      .filter((x) => forgeRequest(fixVerbs(norm(x)), x)));
    if (near.length) throw new Error("taken by mistake: " + near.join(" | "));
    const got = await page.evaluate(() => Object.fromEntries(["תעשה לי אינטרו של 30 שניות בפסיטראנס אפל", "make me a 30-second dark psytrance intro", "תייצר שיר טכנו של דקה וחצי ב-135 bpm עם פסנתר", "תלחין מוזיקה שמחה של חצי דקה", "תעשה לי טראק פסיטראנס פרוגרסיבי עם אינטרו, דרופ ואאוטרו באורך 2 דקות", "תיצור קטע עם vortex forge"]
      .map((x) => { const r = forgeRequest(fixVerbs(norm(x)), x); return [x, r && [forgeText(r), r.duration, r.bpm, r.parts.length]]; })));
    const want = [["dark psytrance intro", 30, null, 1], ["dark psytrance intro", 30, null, 1], ["techno with piano", 90, 135, 0], ["happy", 30, null, 0], ["progressive psytrance", 120, null, 3], ["instrumental music", 60, null, 0]];
    Object.values(got).forEach((g, i) => { if (JSON.stringify(g) !== JSON.stringify(want[i])) throw new Error(Object.keys(got)[i] + " → " + JSON.stringify(g)); });
    const n = (await S()).tracks.length;
    await sayWait("תעשה לי אינטרו של 30 שניות בפסיטראנס אפל", /ייבאתי את dark-psytrance-intro_v1\.wav/, 60000);
    let st = await S();
    const post = st.forge.posts[0], imp = (st.imported || []).filter((x) => /Vortex Forge/.test(x.path)).pop();
    if (post.mode !== "simple" || post.description !== "dark psytrance intro" || post.duration_s !== 30 || !post.instrumental || post.sample_rate !== 44100) throw new Error(JSON.stringify(post));
    if (st.tracks.length !== n + 1 || !imp || st.tracks.every((x) => x.name !== imp.track || !/^AI /.test(x.name))) throw new Error("not on its own new track: " + JSON.stringify([n, st.tracks.length, imp]));
    // the engine chose its own tempo: offered for the project, kept when declined (live run 61)
    await page.waitForFunction(() => /המוזיקה ב-145 BPM, והפרויקט על 120/.test([...document.querySelectorAll(".msg.bot")].pop().textContent), null, { timeout: 30000 });
    await sayWait("לא", /השארתי 120 BPM/);
    if ((await S()).tempo !== 120) throw new Error("tempo changed: " + (await S()).tempo);
    // parts: their markers are a MIDI file, imported with its button; the engine is started first
    await page.evaluate(() => { window.__mcu.S.forgeDown = true; });
    await sayWait("תעשה לי טראק פסיטראנס פרוגרסיבי עם אינטרו, דרופ ואאוטרו באורך 2 דקות", /ייבאתי את progressive-psytrance_v1\.wav/, 60000);
    st = await S();
    if (st.openedApp !== "Start Vortex Forge" || st.forge.posts[1].mode !== "advanced" || !/^Intro:/.test(st.forge.posts[1].lyrics)) throw new Error(JSON.stringify([st.openedApp, st.forge.posts[1]]));
    const k = await page.locator(".msg.bot").count();
    await page.locator(".smp button[data-smp='import']").last().click();
    await page.locator(".msg.bot button", { hasText: "לשנות ל-145 ולייבא" }).last().click();
    await page.waitForFunction((x) => [...document.querySelectorAll(".msg.bot")].slice(x).some((m) => /ייבאתי את markers\.mid/.test(m.textContent)), k, { timeout: 30000 });
    st = await S();
    if (!(st.importedMidi || []).some((p) => /markers\.mid/.test(p)) || (st.openWindows || []).some((w) => /Import MIDI|Cubase Pro/.test(w))) throw new Error(JSON.stringify([st.importedMidi, st.openWindows]));
    if (st.tempo !== 145) throw new Error("tempo " + st.tempo);
    await sayWait("תשנה את הטמפו ל-120", /145 → 120 BPM/);
    // failures are said, and nothing is imported
    await page.evaluate(() => { window.__mcu.S.forgeFail = true; });
    const im = (await S()).imported.length;
    await sayWait("תעשה לי אינטרו של 20 שניות בטכנו", /לא הצליחה.*CUDA out of memory/, 60000);
    await page.evaluate(() => { const s = window.__mcu.S; s.forgeFail = false; s.forgeDown = true; s.noForgeApp = true; });
    await sayWait("תעשה לי אינטרו של 20 שניות בטכנו", /Vortex Forge לא פועל/);
    await page.evaluate(() => { const s = window.__mcu.S; s.forgeDown = false; s.noForgeApp = false; });
    if ((await S()).imported.length !== im) throw new Error("imported after a failure");
  });
  await check("smart plug-in parameters: any effect's own names, in English or Hebrew letters, listed and learned; an amount never removes; an instrument's Quick Controls by their labels", async () => {
    await sayWait("תשים ולהאלה דיליי על הבס", /(?:פתחתי|הוספתי) ValhallaDelay/);
    await sayWait("מה אפשר לשנות בוולהאלה דיליי?", /אפשר לשנות \d+ הגדרות/);
    if (!(await page.evaluate(() => (learnedParams().ValhallaDelay || []).includes("Damping")))) throw new Error("not learned");
    await sayWait("תוריד את הדמפינג בוולהאלה ב-10", /Damping 40\.0 % → 29\.8 %/);
    await sayWait("תעלה את ה-ModRate בוולהאלה ל-2", /ModRate 0\.5 Hz → 2\.0 Hz/);
    await sayWait("תעלה את הדיפיוז'ן בוולהאלה", /Diffusi 0\.0 % → 10/);
    await sayWait("תוריד 3 דציבל בוולהאלה", /DriveIn 0\.0 dB → -3\.0 dB/);
    if (!(await page.evaluate(() => window.__mcu.S.tracks.some((t) => (t.inserts || []).some((x) => /Valhalla/.test(String(x))))))) throw new Error("ValhallaDelay was removed");
    await sayWait("תוריד את הוולהאלה מהבס", /הסרתי את ValhallaDelay/);
    // the Serum just opened, by its name (earlier checks leave other Serum tracks)
    await sayWait("תפתח סרום", /(?:פתחתי|הוספתי) Serum/);
    const serum = await page.evaluate(() => { const m = [...document.querySelectorAll(".msg.bot")].map((x) => x.textContent).reverse().join(" ").match(/בערוץ (Serum \d+)/); return m ? m[1] : "Serum"; });
    await sayWait(`תעלה את הגלייד ב-${serum}`, /Glide ב-Serum.*0 → 8/);
    await sayWait(`תוריד את הדיטיון ב-${serum} ב-10`, /Detune ב-Serum.*25 → 15/);
    await page.evaluate(() => { try { localStorage.removeItem("copilot.params"); } catch (e) {} });
  });
  await check("live run 58: a result list doesn't take 'על ערוץ 1'; 'ה-Decay' and 'הדיקיי' by name, set close to 3; twin names asked; 'החלון' is no plug-in; Channel Settings 'של ערוץ 1'; every Serum parameter (41 pages), stepped ones move; 'Serum_x64 01' is no amount; a fader 'ל-500' is refused; a sample folder forgotten", async () => {
    const S = () => page.evaluate(() => window.__mcu.S);
    await sayWait("תביא לי קיק מספלייס", /מצאתי \d+ סאונדים/);
    const imp0 = ((await S()).imported || []).length;
    await sayWait("תשים ולהאלה רום על ערוץ 1", /הוספתי ValhallaRoom ב-Insert \d+ של/);
    if (((await S()).imported || []).length !== imp0) throw new Error("a sample was imported");
    await sayWait("תעלה את ה-Decay בוולהאלה ל-3", /decay 2\.00 s → (2\.9\d|3\.0\d) s/);
    await sayWait("תוריד את הדיקיי בוולהאלה", /decay \S+ s → \S+ s/);
    await sayWait("תעלה את ה-lateMod בוולהאלה", /יש 2 הגדרות בשם lateMod/);
    await sayWait("ביטול", /לא שיניתי כלום|ביטלתי/);
    await sayWait("תסגור את החלון של הוולהאלה", /סגרתי את החלון של ValhallaRoom/);
    const n0 = (await S()).tracks.length;
    await sayWait("תפתח את ההגדרות של ערוץ 1", /פתחתי את Channel Settings של/);
    await sayWait("תפתח את ה-Channel Settings של ערוץ 2", /פתחתי את Channel Settings של/);
    if ((await S()).tracks.length !== n0) throw new Error("a track was added");
    await sayWait("תוריד את הוולהאלה מערוץ 1", /הסרתי את ValhallaRoom/);
    await sayWait("תפתח סרום", /(?:פתחתי|הוספתי) Serum/);
    const serum = await page.evaluate(() => { const m = [...document.querySelectorAll(".msg.bot")].map((x) => x.textContent).reverse().join(" ").match(/בערוץ (Serum \d+)/); return m ? m[1] : "Serum"; });
    await page.evaluate(() => { try { localStorage.removeItem("copilot.paramPos"); } catch (e) {} });
    await sayWait(`מה אפשר לשנות ב-${serum}?`, /אפשר לשנות 26 הגדרות/);
    // portamento is the synth's glide: the Quick Control "Glide" on this Serum, PortTim on the real one (VST2 sweep)
    await sayWait(`תעלה את הפורטמנטו ב-${serum}`, /(Porta|Glide) ב-Serum \d+: 0(\.0 ms)? → /);
    await sayWait("בטל", /ביטלתי: (Porta|Glide)/);
    await sayWait(`תעלה את ה-BUnison ב-${serum}`, /BUnison ב-Serum \d+: 1 → 2/);
    await sayWait(`תעלה את ה-BUniDet ב-${serum} ב-10`, /BUniDet ב-Serum \d+: 25\.0 % → 3[45]/);
    await sayWait("תוריד את הבס ל-500", /לא נראה כמו ווליום/);
    if ((await page.evaluate(() => amountOf("תעלה את AUniDet ב-Serum_x64 01"))) !== null) throw new Error("x64 01 read as an amount");
    await sayWait("תיקיית הסאמפלים שלי היא D:\\Samples\\Kicks", /הוספתי את D:\\Samples\\Kicks/);
    await sayWait("תשכח את התיקייה D:\\Samples\\Kicks", /הסרתי מהחיפוש את D:\\Samples\\Kicks/);
    await page.evaluate(() => { try { localStorage.removeItem("copilot.paramPos"); localStorage.removeItem("copilot.params"); } catch (e) {} });
  });
  await check("live run 59: plug-ins by Hebrew nicknames (פרו-סי, סאטורן, אופטו, פרש אייר, מיני קורג); 'ה-Decay' is ValhallaRoom's, not DC1A3; 'High Air'; 'תוריד את Pro-Q 3' removes; Cubase's Discard question answered; a nudge isn't a jump; 'בטל' after a question; 'טרק סינת עם miniKORG'; a plug-in without Mackie parameters opens its window", async () => {
    const S = () => page.evaluate(() => window.__mcu.S);
    const kick = async () => (await S()).tracks[0].inserts.filter(Boolean);
    await sayWait("תשים ולהאלה רום על ערוץ 1", /הוספתי ValhallaRoom ב-Insert \d+ של/);
    await sayWait("תעלה את ה-Decay בוולהאלה ל-3", /ValhallaRoom ב-\S+: decay 2\.00 s → (2\.9\d|3\.0\d) s/);
    await sayWait("תעלה את lateMod בוולהאלה", /יש 2 הגדרות בשם lateMod/);
    await sayWait("lateMod 2", /lateMod 0\.50 → 0\.5[5-9]|lateMod 0\.50 → 0\.6\d/);
    await sayWait("תוסיף FabFilter Pro-C 2 לערוץ 1", /(?:פתחתי|הוספתי) FabFilter Pro-C 2/);
    await sayWait("תעלה את ה-Threshold בפרו-סי", /FabFilter Pro-C 2 ב-\S+: Threshold -18\.0 dB → -1[56]/);
    await sayWait("תוסיף Saturn 2 לערוץ 1", /(?:פתחתי|הוספתי) Saturn 2/);
    await sayWait("תוריד את המיקס בסאטורן", /Saturn 2 ב-\S+: Mix 100 % → [89]\d/);
    await sayWait("תוסיף Fresh Air לערוץ 1", /(?:פתחתי|הוספתי) Fresh Air/);
    await sayWait("תעלה את ה-High Air ב-Fresh Air", /HighAir 0\.0 % → 1\d/);
    await sayWait("תעלה את הטרים בפרש אייר", /Fresh Air ב-\S+: Trim 0\.0 dB → 3\.0 dB/);
    await sayWait("תוסיף bx_opto לערוץ 1", /(?:פתחתי|הוספתי) bx_opto/);
    await sayWait("תעלה את הקומפרשן באופטו", /bx_opto ב-\S+: Compres 30\.0 % → 40/);
    // the changed Pro-C 2 goes: Cubase asks Discard/Keep, Copilot answers Discard
    await sayWait("תוריד את הפרו-סי מערוץ 1", /הסרתי את FabFilter Pro-C 2/);
    if ((await S()).discard || (await kick()).includes("FabFilter Pro-C 2")) throw new Error("Discard question left open / plug-in still there");
    await sayWait("תוסיף Pro-Q 3 לערוץ 1", /(?:פתחתי|הוספתי) Pro-Q 3/);
    await sayWait("תוריד את Pro-Q 3 מערוץ 1", /הסרתי את Pro-Q 3/);
    // a question changed nothing: "בטל" says so instead of undoing the removal
    await sayWait("תעלה את ה-Drive בבס", /Quick Controls|איזה|איזו/);
    const kb = await page.locator(".msg.bot").count(); await say("בטל");   // not sayWait: it answers yes to the question
    await page.waitForFunction((n) => [...document.querySelectorAll(".msg.bot")].slice(n).some((m) => /לא ביטלתי כלום. לבטל את הפעולה שלפניה: הסרת Pro-Q 3/.test(m.textContent)), kb, { timeout: 20000 });
    await page.locator(".msg.bot").last().locator("button", { hasText: /^לא$/ }).click();
    await page.waitForFunction(() => /^לא ביטלתי כלום/.test([...document.querySelectorAll(".msg.bot")].pop().textContent.trim()), null, { timeout: 15000 });
    if ((await kick()).includes("Pro-Q 3")) throw new Error("Pro-Q 3 came back");
    await sayWait("תוסיף Timeless 3 לערוץ 1", /(?:פתחתי|הוספתי) Timeless 3/);
    await sayWait("תעלה את הפידבק בטיימלס", /לא חושף את ההגדרות שלו.*פתחתי את החלון שלו/);
    await sayWait("תוסיף טרק סינת' עם miniKORG", /(?:פתחתי|הוספתי) miniKORG בערוץ miniKORG \d+/);
    await sayWait("תעלה את הרזוננס במיני קורג", /FilterR ב-miniKORG \d+/);
    // the plug-in sweep (2026-12-06): an unknown plug-in is asked about, never a new track or the channel's deletion
    const nT = (await S()).tracks.length;
    await sayWait("תוסיף Amplifikation Vermilion לערוץ 1", /לא מצאתי אפקט בשם "amplifikation vermilion"/);
    await sayWait("ביטול", /./);
    await sayWait("תסיר את Amplifikation Vermilion מערוץ 1", /לא מצאתי|אין אפקטים/);
    if ((await S()).tracks.length !== nT) throw new Error("a track was added or deleted");
    if ((await page.evaluate(() => amountOf("תוריד את Pro-Q 3 מערוץ 1"))) !== null) throw new Error("Pro-Q 3 read as an amount");
    if (!(await page.evaluate(() => soundMatch("פרו-סי", ["Fresh Air", "FabFilter Pro-C 2"])[0].name === "FabFilter Pro-C 2"))) throw new Error("פרו-סי is Fresh Air");
    // live run 60: "masterdesk" isn't the master; a plug-in's own message after insert is said, not answered
    if (await page.evaluate(() => saysMaster(" תוסיף bx_masterdesk לערוץ 1 ") || !saysMaster(" תוסיף לימיטר למאסטר ") || !saysMaster(" put a limiter on the master "))) throw new Error("saysMaster");
    await sayWait("תוסיף bx_masterdesk לערוץ 1", /הוספתי bx_masterdesk ב-Insert \d+ של Kick/);
    await page.evaluate(() => { window.__mcu.S.popupOn = "bx_masterdesk"; });
    await sayWait("תוסיף bx_masterdesk לערוץ 2", /bx_masterdesk פתח חלון הודעה משלו \(שגיאה\)/);
    await page.evaluate(() => { const S = window.__mcu.S; S.popupOn = null; S.openWindows = (S.openWindows || []).filter((w) => w !== "שגיאה"); });
    await page.evaluate(() => { try { localStorage.removeItem("copilot.paramPos"); localStorage.removeItem("copilot.params"); } catch (e) {} });
  });
  await check("live run 60: פרו-קיו is Pro-Q 3 (not Pro-C 2) and one product under two names; 'תוריד את פרו-קיו מערוץ 1' removes; 'Output Level' is OutputL alone; 'הקומפרסור באופטו' is its compression; 'תוסיף אופטו' asks bx_opto or TR5; 'תוסיף מיני קורג' adds the synth", async () => {
    const S = () => page.evaluate(() => window.__mcu.S);
    const nT = (await S()).tracks.length;
    if (await page.evaluate(() => soundMatch("פרו-קיו", ["Pro-C 2", "Pro-Q 3", "FabFilter Pro-Q 3"])[0].name !== "Pro-Q 3" || soundMatch("פרו-סי", ["Fresh Air", "Pro-C 2"])[0].name !== "Pro-C 2" || productOf("FabFilter Pro-C 2 (Mono)") !== productOf("Pro-C 2"))) throw new Error("names");
    await sayWait("תוסיף פרו-קיו לערוץ 2", /הוספתי (FabFilter )?Pro-Q 3 ב-Insert \d+ של /);
    await sayWait("תעלה את ה-Output Level בפרו-קיו ב-2", /OutputL 0\.0 dB → [12]\.\d dB/);
    const said = await page.evaluate(() => [...document.querySelectorAll(".msg.bot")].slice(-2).map((m) => m.textContent).join(" "));
    if (/OutputP|GainSca/.test(said)) throw new Error("another parameter changed too: " + said.slice(0, 200));
    // retest: Pro-Q 3's own names learned ("ProcMod" sounds like "פרו-קיו") don't make it a parameter request
    await page.evaluate(() => { const all = learnedParams(); all["Pro-Q 3"] = ["OutputI", "OutputP", "HostByp", "Receive", "AutoGain", "ProcMod", "PhaseMo", "GainSca", "OutputL"]; localStorage.setItem("copilot.params", JSON.stringify(all)); });
    await sayWait("תוריד את פרו-קיו מערוץ 2", /הסרתי את (FabFilter )?Pro-Q 3/);
    // the whole name before the start of a longer one; a synth's "Peak" is its resonance
    if (await page.evaluate(() => soundMatch("bx_rockrack V3", ["bx_rockrack V3 Player", "bx_rockrack V3", "bx_opto"])[0].name !== "bx_rockrack V3" || soundMatch("ולהאלה רום", ["ValhallaRoom_x64", "ValhallaRoom"])[0].name !== "ValhallaRoom")) throw new Error("whole names");
    if (!(await page.evaluate(() => QC_PARAMS.find(([he]) => he.test(" תעלה רזוננס ")) [1].test("Peak")))) throw new Error("Peak isn't resonance");
    // an English name written whole finds the plug-in placed ("Baby Comeback"), and its words aren't a synth ("box" ≠ BBC SO)
    if (!(await page.evaluate(() => matchName("Black Box Analog D-2", "Black Box Analog Design HG-2") && !matchName("Black Box Analog D-2", "Black Box Analog Design HG-3")))) throw new Error("Cubase's cut name");
    if (!(await page.evaluate(() => effectWordsHit(" מה אפשר לשנות ב-baby comeback ", "Baby Comeback") && effectWordsHit(" תעלה את ה-mix ב-black box analog design hg-2 ", "Black Box Analog Des")))) throw new Error("English name not found");
    // two installed effects fit "אופטו" (when neither is on a channel yet, Copilot asks which; one already placed is the one meant)
    if (!(await page.evaluate(() => { const r = effectRequest(" תוסיף אופטו לערוץ 2 ", null); return r.ambiguous && r.suggestions.includes("bx_opto") && r.suggestions.includes("TR5 Opto Comp"); }))) throw new Error("אופטו isn't ambiguous");
    await sayWait("תוסיף bx_opto לערוץ 2", /(?:פתחתי|הוספתי) bx_opto/);
    await sayWait("תוריד את הקומפרסור באופטו", /bx_opto ב-[^:]+: Compres 30\.0 % → /);
    // "Mix" without a Mix: its Wet, even on the next Mackie page (Baby Comeback's Dry/Out ends page 2, Wet/Out starts page 3)
    await sayWait("תוסיף Baby Comeback לערוץ 3", /(?:פתחתי|הוספתי) Baby Comeback/);
    await sayWait("תעלה את ה-Mix ב-Baby Comeback", /Baby Comeback ב-[^:]+: Wet\/Out 100 → 1\d\d/);
    await sayWait("תוסיף מיני קורג", /(?:פתחתי|הוספתי) miniKORG/);
    // a synth with no resonance (miniKORG's filter is the Traveler): said, with its filter's own settings
    const noRes = await page.evaluate(async () => { const all = learnedPos(); all["miniKORG"] = ["MasterP", "Portame", "TravelV", "Travele", "Travele", "BrightO", "MasterO", "Bypass"].map((n, i) => [n, 2 + Math.floor(i / 8), i % 8]); localStorage.setItem("copilot.paramPos", JSON.stringify(all));
      const ch = P.channels.filter((c) => /minikorg/i.test(nameOf(c))).pop(); await instrumentParamCmd(ch, "תעלה רזוננס במיני קורג", { ticks: 8 }, ["מיני קורג", "minikorg"]); return [...document.querySelectorAll(".msg.bot")].pop().textContent; });
    if (!/אין Resonance\. ההגדרות של הפילטר שלו: TravelV/.test(noRes)) throw new Error("no resonance: " + noRes);
    if ((await S()).tracks.length !== nT + 1) throw new Error("tracks: " + ((await S()).tracks.length - nT));
    await page.evaluate(() => { try { localStorage.removeItem("copilot.paramPos"); localStorage.removeItem("copilot.params"); } catch (e) {} });
  });
  await check("M1 sweep batch 3: Graillon 2 shows as 'Auburn Sounds Gr2-64' and is still Graillon 2 (list, remove); 'Guitar Rig 6' on a channel is an insert, not a guitar track; 'I Wish' and 'MAGC' as written don't ask", async () => {
    const S = () => page.evaluate(() => window.__mcu.S);
    const nT = (await S()).tracks.length;
    await sayWait("תוסיף Graillon 2 לערוץ 5", /הוספתי Auburn Sounds Gr2-64 ב-Insert \d+ של /);
    await sayWait("מה אפשר לשנות ב-Graillon 2?", /Auburn Sounds Gr2-64 (לא חושף|של)/);
    await sayWait("תסיר את Graillon 2 מערוץ 5", /הסרתי את Auburn Sounds Gr2-64/);
    await sayWait("תוסיף Guitar Rig 6 לערוץ 5", /הוספתי Guitar Rig 6 ב-Insert/);
    await sayWait("תוסיף I Wish לערוץ 5", /הוספתי I Wish ב-Insert/);
    await sayWait("תוסיף MAGC לערוץ 5", /הוספתי MAGC ב-Insert/);
    if ((await S()).tracks.length !== nT) throw new Error("a track was added");
    for (const n of ["Guitar Rig 6", "I Wish", "MAGC"]) await sayWait(`תסיר את ${n} מערוץ 5`, new RegExp("הסרתי את " + n));
    // "מה אפשר" isn't MPhaser; "Mix" in a plug-in without one says so (MCompressor's "Maximiz" isn't it)
    if (await page.evaluate(() => (effectNamed(" מה אפשר לשנות ב-graillon 2? ") || {}).name !== "Graillon 2")) throw new Error("מה אפשר");
    await sayWait("תוסיף MCompressor לערוץ 5", /(?:פתחתי|הוספתי) MCompressor/);
    await sayWait("תעלה את ה-Mix ב-MCompressor", /ב-MCompressor אין Mix/);
    await sayWait("ביטול", /./);
    await sayWait("תסיר את MCompressor מערוץ 5", /הסרתי את MCompressor/);
    // "MMetronome" is a plug-in, not the Click button (sweep batch 5)
    const met = (await S()).metronome;
    await sayWait("תוסיף MMetronome לערוץ 5", /(?:פתחתי|הוספתי) MMetronome/);
    if ((await S()).metronome !== met) throw new Error("the Click button changed");
    await sayWait("תסיר את MMetronome מערוץ 5", /הסרתי את MMetronome/);
    // a whole installed name wins: "Ozone 9 Elements" isn't ambiguous, "Ozone Imager 2" isn't Cubase's Imager (sweep batch 6)
    await sayWait("תוסיף Ozone 9 Elements לערוץ 5", /(?:פתחתי|הוספתי) Ozone 9 Elements/);
    await sayWait("תוסיף Ozone Imager 2 לערוץ 5", /(?:פתחתי|הוספתי) Ozone Imager 2/);
    await sayWait("תסיר את Ozone Imager 2 מערוץ 5", /הסרתי את Ozone Imager 2/);
    await sayWait("תסיר את Ozone 9 Elements מערוץ 5", /הסרתי את Ozone 9 Elements/);
    // one product in two formats isn't a question; removing a plug-in that isn't there never deletes the channel (batch 7)
    const nT7 = (await S()).tracks.length;
    await sayWait("תסיר את Parallel Aggressor מערוץ 5", /(לא מצאתי|אין אפקטים)/);
    if ((await S()).tracks.length !== nT7) throw new Error("a track was deleted");
    await sayWait("תוסיף פרלל אגרסור לערוץ 5", /(?:פתחתי|הוספתי) Parallel ?Aggressor/);
    await sayWait("תסיר את Parallel Aggressor מערוץ 5", /הסרתי את Parallel ?Aggressor/);
    // a two-sided Dry/Wet ("75%/25"): a raise is one nudge of the wet side, and undo comes back (Replika, batch 7)
    await sayWait("תוסיף Replika לערוץ 5", /(?:פתחתי|הוספתי) Replika/);
    await sayWait("תעלה את ה-Mix ב-Replika", /75%\/25 → 65%\/35/);
    await sayWait("בטל", /./);
    await until(`(() => { const t = S.tracks.find((x) => x.inserts && x.inserts.includes("Replika")); const h = t && t.params && Object.values(t.params).find((p) => p.fx === "Replika"); return h && h.list[0].v === 25; })()`);
    await sayWait("תסיר את Replika מערוץ 5", /הסרתי את Replika/);
    // a Mix at 100 % isn't nudged past it (Pro-MB's goes to 200 %)
    await sayWait("תוסיף Pro-MB לערוץ 5", /(?:פתחתי|הוספתי) Pro-MB/);
    await sayWait("תעלה את ה-Mix ב-Pro-MB", /כבר על 100/);
    await sayWait("תוריד את ה-Mix ב-Pro-MB", /100 % → 9\d/);
    await sayWait("תעלה את ה-Mix ב-Pro-MB", / → 100 %/);
    await sayWait("תסיר את Pro-MB מערוץ 5", /הסרתי את Pro-MB/);
    // sweep batch 8: an ARA-only plug-in isn't an insert (Cubase loaded Supercharger in its place); a name cut without
    // spaces is still the plug-in; "100% /" (cut) is a two-sided Mix
    const ins8 = JSON.stringify((await S()).tracks.map((t) => t.inserts));
    await sayWait("תוסיף SpectraLayers לערוץ 5", /הרחבת ARA/);
    if (JSON.stringify((await S()).tracks.map((t) => t.inserts)) !== ins8) throw new Error("an insert was loaded for SpectraLayers");
    await sayWait("תוסיף Shadow Hills Mastering Compressor לערוץ 5", /(?:פתחתי|הוספתי) (Shadow ?Hills ?Mastering)/);
    await sayWait("מה אפשר לשנות ב-Shadow Hills Mastering Compressor?", /Thresh/);
    await sayWait("תסיר את Shadow Hills Mastering Compressor מערוץ 5", /הסרתי את Shadow ?Hills ?Mastering/);
    await sayWait("תוסיף Supercharger לערוץ 5", /(?:פתחתי|הוספתי) Supercharger/);
    await sayWait("תעלה את ה-Mix ב-Supercharger", /100% \/ → 90%\/10/);
    await sayWait("תסיר את Supercharger מערוץ 5", /הסרתי את Supercharger/);
    // a plug-in named "…Strip" isn't Cubase's Channel Strip (batch 10)
    await sayWait("תוסיף TR5 Joe Chiccarelli Vocal Strip לערוץ 5", /(?:פתחתי|הוספתי) TR5 Joe/);
    await sayWait("תסיר את TR5 Joe Chiccarelli Vocal Strip מערוץ 5", /הסרתי את TR5 Joe/);
    // "Voltage" isn't the volume word: the whole name wins (batch 12)
    await sayWait("תוסיף Voltage Modular FX לערוץ 5", /(?:פתחתי|הוספתי) Voltage Modular/);
    await sayWait("מה אפשר לשנות ב-Voltage Modular FX?", /Knob/);
    await sayWait("תסיר את Voltage Modular FX מערוץ 5", /הסרתי את Voltage Modular/);
    // a short synth name is the synth, not a menu item that holds its letters ("None", "Component"), nor Noise Gate
    // (instruments batch 1); its list is found on the track Cubase named after it
    await sayWait("תפתח One", /(?:פתחתי|הוספתי) (FabFilter )?One/);
    await sayWait("מה אפשר לשנות ב-One?", /אפשר לשנות \d+ הגדרות/);
    // Groove Agent's unnamed "Automat" slots aren't settings; "Voltage Modular FX" isn't the synth Voltage Modular
    await sayWait("תפתח Groove Agent SE", /(?:פתחתי|הוספתי) Groove Agent SE/);
    await sayWait("מה אפשר לשנות ב-Groove Agent SE?", /אפשר לשנות \d+ הגדרות/);
    if (await page.evaluate(() => [...document.querySelectorAll(".msg")].slice(-1)[0].innerText.includes("Automat"))) throw new Error("Automat rows listed");
    // "ב-BC" isn't BBC SO, "Chorus" no category: the whole name, signs and all (VST2 sweep)
    await sayWait("תוסיף BC Chorus 4 VST(Mono) לערוץ 5", /(?:פתחתי|הוספתי) BC ?Chorus/);
    await sayWait("מה אפשר לשנות ב-BC Chorus 4 VST(Mono)?", /Depth/);
    await sayWait("תסיר את BC Chorus 4 VST(Mono) מערוץ 5", /הסרתי את BC ?Chorus/);
    // a VST2 synth Cubase names "T-Force Alpha Plus64", the LCD "T-Fo01" (VST2 sweep)
    await sayWait("תפתח T-Force Alpha Plus x64", /(?:פתחתי|הוספתי) T-Force/);
    await sayWait("מה אפשר לשנות ב-T-Force Alpha Plus x64?", /ב-T-Fo\d+ אפשר לשנות \d+ הגדרות/);
    await sayWait("תעלה את ה-FilterR ב-T-Force Alpha Plus x64", /FilterR ב-T-Fo\d+/);
    await sayWait("תעלה את ה-Cutoff ב-T-Force Alpha Plus x64", /FilterC ב-T-Fo\d+/);
    await sayWait("תוריד את ה-DCFDeca ב-T-Force Alpha Plus x64", /DCFDeca ב-T-Fo\d+/);
    // a digit inside the parameter's name is no amount, and the LCD name is the synth's track (live: it moved the fader)
    { const tfo = await page.evaluate(() => (([...document.querySelectorAll(".msg.bot")].map((m) => m.textContent).reverse().join(" ").match(/T-Fo\d+/) || ["T-Fo04"])[0]));
      await sayWait(`תעלה את ה-LFO2Pha ב-${tfo}`, new RegExp(`LFO2Pha ב-${tfo}`));
      // the "01" of the track's name is no amount (live: "תעלה את T-Fo01 ב-2" raised it 1 dB)
      await sayWait(`תעלה את ${tfo} ב-2`, new RegExp(`${tfo}: -?[\\d.]+ → ≈-?[\\d.]+ dB`));
      const vm = (await page.evaluate(() => [...document.querySelectorAll(".msg.bot")].pop().textContent)).match(/(-?[\d.]+) → ≈(-?[\d.]+) dB/);
      if (!vm || Math.abs(parseFloat(vm[2]) - parseFloat(vm[1]) - 2) > 0.3) throw new Error("T-Force volume +2: " + (vm && vm[0]));
      // "תוריד את <effect> מ<synth channel>" takes the effect off, not a synth setting (live: Serum's "A Vol" went down)
      await sayWait("תוריד את ה-MainVol ב-T-Force Alpha Plus x64", /MainVol ב-T-Fo\d+/);
      await sayWait(`תוסיף ValhallaDelay ל-${tfo}`, /(?:פתחתי|הוספתי) ValhallaDelay/);
      await sayWait(`תוריד את הוולהאלה מ-${tfo}`, /הסרתי את ValhallaDelay/);
      await sayWait(`תוסיף ValhallaDelay ל-${tfo}`, /(?:פתחתי|הוספתי) ValhallaDelay/);
      await sayWait(`תוריד את ValhallaDelay מ-${tfo}`, /הסרתי את ValhallaDelay/);
      // Serum's Quick Control "A Vol" sounds like "וולה" (live: it went 75% → 69% instead of the effect coming off)
      // live, Cubase's search lists the VST2 "Serum_x64" first, so the track is "Serum_x64 01": the live bug needs that name
      await page.evaluate(() => { window.__mcu.S.searchFirst = { serum: "Serum_x64", "serum_x64": "Serum_x64" }; });
      await sayWait("תפתח Serum_x64", /(?:פתחתי|הוספתי) Serum_x64/);
      await page.evaluate(() => { window.__mcu.S.searchFirst = null; });
      const sr = await page.evaluate(() => { const c = P.channels.filter((x) => /^serum_x64/i.test(nameOf(x))).pop(); return c ? nameOf(c) : null; });
      if (!sr) throw new Error("no Serum_x64 track");
      if (sr) {
        await sayWait(`תוסיף ValhallaDelay ל-${sr}`, /(?:פתחתי|הוספתי) ValhallaDelay/);
        await sayWait(`תוריד את הוולהאלה מ-${sr}`, /הסרתי את ValhallaDelay/);
        // "ה-A Vol" is Serum's Quick Control by its name, not the fader ("Vol") and not an effect to remove (live)
        await sayWait(`תוסיף ValhallaDelay ל-${sr}`, /(?:פתחתי|הוספתי) ValhallaDelay/);
        await sayWait(`תוריד את ה-A Vol ב-${sr}`, /A Vol ב-Serum(_x64)? \d+: 75 → /);
        await sayWait(`תעלה את ה-A Vol ב-${sr}`, /A Vol ב-Serum(_x64)? \d+: \d+ → /);
        // the change of a b() value ("<bdi>") reads left to right: old value left of the new one (tester: it was reversed)
        { const ok = await page.evaluate(() => { const m = [...document.querySelectorAll(".msg.bot")].reverse().find((x) => /A Vol/.test(x.textContent)); const c = m && m.querySelector(".chg"); if (!c) return "no .chg"; const mm = c.textContent.match(/^(\S+) → (\S+)/); const tw = document.createTreeWalker(c, NodeFilter.SHOW_TEXT); const xs = []; let n; while ((n = tw.nextNode())) { const r = document.createRange(); r.selectNodeContents(n); if (n.textContent.trim() && n.textContent.trim() !== "→") xs.push(r.getBoundingClientRect().x); } return xs.length >= 2 && xs[0] < xs[xs.length - 1] ? "ok" : "order " + JSON.stringify(xs) + " " + (mm && mm[0]); });
          if (ok !== "ok") throw new Error("A Vol change not left to right: " + ok); }
        await sayWait(`תסיר את ValhallaDelay מ-${sr}`, /הסרתי את ValhallaDelay/);
        // "הוולהאלה" with only ValhallaRoom loaded is that one (live: "לא מצאתי ValhallaDelay")
        await sayWait(`תוסיף ValhallaRoom ל-${sr}`, /(?:פתחתי|הוספתי) ValhallaRoom/);
        await sayWait(`תוריד את הוולהאלה מ-${sr}`, /הסרתי את ValhallaRoom/);
        // "תשים ValhallaRoom על <synth> 01" is an insert even when a learned parameter word matches the line
        // (tester, build 84176c3: "לא מצאתי ValhallaRoom ב-Retrologue 01")
        await page.evaluate(() => { window.__lph = learnedParamHit; learnedParamHit = () => ({ name: "Room" }); });
        try { await sayWait(`תשים ValhallaRoom על ${sr}`, /(?:פתחתי|הוספתי) ValhallaRoom/); }
        finally { await page.evaluate(() => { learnedParamHit = window.__lph; }); }
        await sayWait(`תוריד את הוולהאלה מ-${sr}`, /הסרתי את ValhallaRoom/);
      }
      // the change reads left to right inside the Hebrew line
      if (!(await page.evaluate(() => !!document.querySelector('.msg.bot span[dir="ltr"].chg')))) throw new Error("no LTR change span"); }
    await sayWait("תעלה את ה-LFO2Fre ב-T-Force Alpha Plus x64", /LFO2Fre ב-T-Fo\d+/);
    await sayWait("תוריד את ה-MainVol ב-T-Force Alpha Plus x64", /MainVol ב-T-Fo\d+/);
    // "גלייד" is a synth's portamento by its own short name (Serum: PortTim, VST2 sweep)
    await sayWait("תעלה את הגלייד ב-T-Force Alpha Plus x64", /PortTim ב-T-Fo\d+/);
    await sayWait("תעלה את ה-Porta ב-T-Force Alpha Plus x64", /PortTim ב-T-Fo\d+/);
    // "לערוץ" isn't read as part of "RareSE" (VST2 sweep)
    await sayWait("תוסיף RareSE לערוץ 1", /(?:פתחתי|הוספתי) RareSE/);
    await sayWait("תסיר את RareSE מערוץ 1", /הסרתי את RareSE/);
    // only Bypass is no settings
    await sayWait("תוסיף TR5 One לערוץ 5", /(?:פתחתי|הוספתי) TR5 One/);
    await sayWait("מה אפשר לשנות ב-TR5 One?", /לא חושף/);
    await sayWait("תסיר את TR5 One מערוץ 5", /הסרתי את TR5 One/);
    // the selector's top row isn't the exact name (Ampeg for Distortion): said plainly, and taken out on request
    await page.evaluate(() => { window.__mcu.S.selectorRows = { distortion: ["Ampeg SVTVR Classic", "Distortion"] }; });
    // live: Down doesn't move the selector's highlight, so the wrong one is taken out and the user clicks the row
    await sayWait("תוסיף Distortion לערוץ 5", /צריך ללחוץ על Distortion/);
    if ((await S()).tracks.some((t) => (t.inserts || []).includes("Ampeg SVTVR Classic"))) throw new Error("Ampeg left in a slot");
    await page.evaluate(() => { window.__mcu.S.selector.down = 1; return window.__copilotNative("key", { key: "enter" }); });   // the user's click
    await until(`document.body.innerText.includes("Distortion נטען ב-Insert")`, 20000);
    await page.evaluate(() => { window.__mcu.S.selectorRows = null; });
    await sayWait("תסיר את Distortion מערוץ 5", /הסרתי את Distortion/);
    // "Input" in a plug-in's name isn't the channel's input (Steinberg built-ins batch 2)
    await sayWait("תוסיף Input Filter לערוץ 5", /(?:פתחתי|הוספתי) Input Filter/);
    await sayWait("תסיר את Input Filter מערוץ 5", /הסרתי את Input Filter/);
  });
  await check("hardware engine: the sound card and its ASIO driver (Cubase on the generic one), a keyboard with a DAW port, 'the keyboard doesn't work', a device plugged in and out is said once; 'קיצורי מקלדת' isn't hardware", async () => {
    await page.evaluate(() => { window.__mcu.S.hw = null; });
    await sayWait("איזה כרטיס קול מחובר?", /לא מצאתי כרטיס קול חיצוני/);
    await page.evaluate(() => { window.__mcu.S.hw = { midiIn: ["KeyLab mkII 61", "MIDIIN2 (KeyLab mkII 61)", "Focusrite USB MIDI"], audioOut: ["Speakers (Focusrite USB Audio)"], asio: ["Focusrite USB ASIO"] }; });
    await sayWait("מה מחובר למחשב?", /כרטיס קול: Focusrite, עם הדרייבר Focusrite USB ASIO.*ASIO Driver = Focusrite USB ASIO.*KeyLab mkII 61 \(Arturia\)/);
    await sayWait("המקלדת לא עובדת", /All MIDI Inputs/);
    if (await page.evaluate(() => !!hardwareRequest(" תראה לי את קיצורי המקלדת "))) throw new Error("key commands taken for hardware");
    // plugged in: said by the 5 s watch, once
    const k = await page.locator(".msg.bot").count();
    await page.evaluate(() => { window.__mcu.S.hw = { midiIn: ["X-Touch", "Focusrite USB MIDI"], audioOut: ["Speakers (Focusrite USB Audio)"], asio: ["Focusrite USB ASIO"] }; });
    await page.waitForFunction((n) => [...document.querySelectorAll(".msg.bot")].slice(n).some((m) => /זיהיתי שחיברת X-Touch.*Mackie Control/.test(m.textContent) && /KeyLab mkII 61 התנתק/.test(m.textContent)), k, { timeout: 15000 });
    await page.waitForTimeout(6000);
    const said = await page.evaluate((n) => [...document.querySelectorAll(".msg.bot")].slice(n).filter((m) => /X-Touch/.test(m.textContent)).length, k);
    if (said !== 1) throw new Error(`said ${said} times`);
    // Daniel's setup (2026-12-06): Scarlett on its own driver, an Alesis V49 left out of All MIDI Inputs, Bome and a Bluetooth headset aside
    await page.evaluate(() => { window.__mcu.S.hw = { midiIn: ["V49", "MIDIIN2 (V49)", "Bome MIDI Translator 1", "Focusrite USB MIDI"], audioOut: ["Speakers (Focusrite USB Audio)", "Headset (BT Hands-Free AG Audio)"], asio: ["Focusrite USB ASIO"], driver: "Focusrite USB ASIO", notInAllMidi: ["V49"] }; });
    const before = await page.locator(".msg.bot").count();
    await sayWait("מה מחובר למחשב?", /Cubase כבר עובד עם Focusrite USB ASIO.*V49 \(Alesis\).*Track Quick Controls.*V49 לא מסומן/);
    const txt = await page.evaluate((n) => [...document.querySelectorAll(".msg.bot")].slice(n).map((m) => m.textContent).join(" "), before);
    if (/Bome|Hands-Free|MIDIIN2/.test(txt)) throw new Error("a port that isn't a device was listed: " + txt.slice(0, 300));
    // hardware round, live: the card's own MIDI in is named; a device by its Windows name; "אין סאונד"; the fix leads
    await sayWait("איזה כרטיס קול מחובר?", /כניסת MIDI: Focusrite USB MIDI/);
    // first thing, before any scan (live: "את זה עוד לא למדתי")
    await page.evaluate(() => { hwSeen.last = null; hwSeen.snap = null; });
    await sayWait("איך אני מחבר את V49?", /V49 \(Alesis\)/);
    if (!(await page.evaluate(() => !!hwSeen.timer))) throw new Error("the plug-in/unplug watch isn't running");
    await sayWait("אין סאונד", /Cubase כבר עובד עם Focusrite USB ASIO.*Audio Connections/);
    await sayWait("המקלדת לא עובדת", /^אם היא מחוברת ולא מנגנת.*V49 \(Alesis\)/);
    // a card unplugged: its driver stays installed, Windows doesn't see it
    await page.evaluate(() => { const h = window.__mcu.S.hw; window.__mcu.S.hw = { ...h, audioOut: ["Headset (BT Hands-Free AG Audio)"] }; });
    await sayWait("איזה כרטיס קול מחובר?", /Windows לא רואה עכשיו את ה-Focusrite/);
    // a headset plugged in is not said (a Bluetooth name may be a person's); the card back is
    { const k2 = await page.locator(".msg.bot").count();
      await page.evaluate(() => { const h = window.__mcu.S.hw; window.__mcu.S.hw = { ...h, audioOut: ["Headset (BT Hands-Free AG Audio)", "Headphones (WH-1000XM4)", "Speakers (Focusrite USB Audio)"] }; });
      await page.waitForFunction((n) => [...document.querySelectorAll(".msg.bot")].slice(n).some((m) => /כרטיס הקול Focusrite \(Speakers\) התחבר/.test(m.textContent)), k2, { timeout: 15000 });
      const t2 = await page.evaluate((n) => [...document.querySelectorAll(".msg.bot")].slice(n).map((m) => m.textContent).join(" "), k2);
      if (/WH-1000XM4/.test(t2)) throw new Error("a headset was announced: " + t2.slice(0, 200)); }
    await page.evaluate(() => { window.__mcu.S.hw = null; hwSeen.snap = null; });   // back as before, said to no one
  });
  await check("capability map MIX-03/14/34: a channel's Channel Settings and an insert's editor open and close (no new track); phase invert is the event's phase switch, not Reverse", async () => {
    const S = () => page.evaluate(() => ({ eds: window.__mcu.S.editors.slice(), n: window.__mcu.S.tracks.length }));
    const before = (await S()).n;
    await sayWait("תפתח את ההגדרות של הקיק", /פתחתי את Channel Settings של Kick/);
    await sayWait("תשים ולהאלה דיליי על הבס", /(?:פתחתי|הוספתי) ValhallaDelay/);
    await sayWait("תסגור את החלון של הוולהאלה", /סגרתי את החלון של ValhallaDelay/);
    if ((await S()).eds.some((e) => /ValhallaDelay/.test(e))) throw new Error("editor still open");
    await sayWait("תפתח את הוולהאלה בבס", /פתחתי את החלון של ValhallaDelay/);
    await sayWait("תפתח את הוולהאלה בבס", /כבר פתוח/);
    if (!(await S()).eds.some((e) => /: Ins\. \d+ - ValhallaDelay/.test(e))) throw new Error("editor not open");
    if ((await S()).n !== before) throw new Error("a track was added");
    await sayWait("תוריד את הוולהאלה מהבס", /הסרתי את ValhallaDelay/);
    await sayWait("תהפוך פאזה", /Invert Phase On\/Off/);
    await sayWait("תהפוך את הקטע", /Reverse/);
  });
  await check("live run 33: a narrow project window (no tempo in its bar) and a covered bar use the Transport Panel; the Click reads ON at 124", async () => {
    const S = () => page.evaluate(() => { const s = window.__mcu.S; return { m: s.metronome, t: s.tempo, p: s.panel, ms: s.metronomeSetup, opens: s.panelOpens || 0 }; });
    await page.evaluate(() => { window.__mcu.S.projW = 1382; window.__mcu.S.projH = 991; window.__mcu.S.panelOpens = 0; });
    await sayWait("תשנה את הטמפו ל-123", /הטמפו: 120 → 123 BPM/);
    let st = await S(); if (st.t !== 123 || st.p || st.ms || st.opens !== 1) throw new Error("narrow (the panel opens once per request): " + JSON.stringify(st));
    await page.evaluate(() => { const s = window.__mcu.S; s.projW = 1902; s.projH = 1051; s.coverBar = true; });
    await sayWait("תשנה את הטמפו ל-120", /הטמפו: 123 → 120 BPM/);
    st = await S(); if (st.t !== 120 || st.p) throw new Error("covered: " + JSON.stringify(st));
    // the Click's corner reads 124 in such a window (live run 33 read it as OFF at a line of 140)
    await page.evaluate(() => { window.__mcu.S.clickOn = 0x7C7C7C; });
    await sayWait("תכבה את המטרונום", /המטרונום כבוי/);
    await page.evaluate(() => { const s = window.__mcu.S; s.clickKeyDeaf = true; });
    await sayWait("תדליק את המטרונום", /המטרונום דולק/);   // C doesn't work, the bar is covered: the panel's Click
    st = await S(); if (!st.m || st.p) throw new Error("panel click: " + JSON.stringify(st));
    await page.evaluate(() => { const s = window.__mcu.S; s.clickKeyDeaf = false; s.coverBar = false; s.projW = 3440; s.projH = 1389; delete s.clickOn; });
  });
  await check("Daniel 4: automation and Splice get a named 'not yet' answer; automation opens no Add Track", async () => {
    const n = await page.evaluate(() => window.__mcu.S.tracks.length);
    await sayWait("תפתח אוטמציה לווליום של האפקט ווקאל", /אוטומציה עוד לא נתמך/);
    if (await page.evaluate(() => window.__mcu.S.dialog)) throw new Error("Add Track opened");
    if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n) throw new Error("a track was added");
    await sayWait("תכנס לספלייס", /Splice/);
  });
  await check("Daniel 5: 'תצודד את המאסטר 30 ימינה' (typo) pans Stereo Out to R30; the strips come back", async () => {
    await say("תצודד את המאסטר 30 ימינה");
    await page.waitForFunction(() => window.__mcu.S.io[1].pan === 30 && window.__mcu.S.view === "all", null, { timeout: 40000 });
    await say("בטל"); await page.waitForFunction(() => window.__mcu.S.io[1].pan === 0 && window.__mcu.S.view === "all", null, { timeout: 40000 });
  });
  await check("Daniel 6: 'תוסיך אפקט דילאי לערוץ הנבחר' (typos, the selected channel) puts StereoDelay on it", async () => {
    await say("תבחר את ערוץ 7");   // FX Riser: no StereoDelay on it yet
    await page.waitForFunction(() => window.__mcu.S.tracks[6].sel === true, null, { timeout: 15000 });
    await say("תוסיך אפקט דילאי לערוץ הנבחר");
    await until(`S.tracks[6].inserts.includes("StereoDelay")`, 40000);
    await say("בטל"); await until(`!S.tracks[6].inserts.includes("StereoDelay")`, 30000);
  });
  await check("Daniel 7: 'תשים ריווהרב על ערוץ 6' (misspelled reverb) loads RoomWorks", async () => {
    await say("תשים ריווהרב על ערוץ 6");
    await until(`S.tracks[5].inserts.includes("RoomWorks")`, 40000);
    await say("בטל"); await until(`!S.tracks[5].inserts.includes("RoomWorks")`, 30000);
  });
  await check("Daniel 8: a dialog Copilot can't fill is cancelled at once, and the next request is answered (it waited 2 minutes, silent)", async () => {
    await page.evaluate(() => { window.__mcu.S.noSelector = true; });
    await sayWait("תפתח סינת סרום", /לא הצלחתי למלא את חלון Add Track/, 30000);
    await page.evaluate(() => { window.__mcu.S.noSelector = false; });
    if (await page.evaluate(() => window.__mcu.S.dialog)) throw new Error("the dialog was left open");
    await sayWait("אילו ערוצים יש?", /ערוצים:/, 20000);
  });
  await check("live run 30: two StereoDelays, 'תטען עליו 40% פנינג' changes the one just placed; then the limiter is still found after delays", async () => {
    await say("תשים דיליי על ערוץ 8"); await until(`S.tracks[7].inserts.filter((x) => x === "StereoDelay").length === 1`, 30000);
    await say("תשים דיליי על ערוץ 8"); await until(`S.tracks[7].inserts.filter((x) => x === "StereoDelay").length === 2`, 30000);
    await say("תטען עליו 40% פנינג");
    await page.waitForFunction(() => { const t = window.__mcu.S.tracks[7], slots = t.inserts.map((x, i) => (x === "StereoDelay" ? i : -1)).filter((i) => i >= 0); const pan = (i) => t.params && t.params[i] ? t.params[i].list.filter((p) => /^Pan/.test(p.n)).map((p) => p.v) : [-100, 100];
      const a = pan(slots[0]), b = pan(slots[1]); return a[0] === -100 && a[1] === 100 && Math.abs(b[0] + 40) <= 1.6 && Math.abs(b[1] - 40) <= 1.6; }, null, { timeout: 120000 });
    await say("תשים לימיטר על הסטריאו אאוט"); await until(`S.master.includes("Brickwall Limiter")`, 40000);
    await say("תוריד 3 dB בלימיטר של המאסטר");
    await page.locator(".msg.bot", { hasText: /Brickwall Limiter ב-Stereo Out: Threshold -3\.0 dB → -[56]\.\d dB/ }).last().waitFor({ timeout: 60000 });
    await say("תוריד את הלימיטר מהמאסטר"); await until(`!S.master.includes("Brickwall Limiter")`, 40000);
    for (let k = 0; k < 2; k++) { await say("תוריד את הדיליי מערוץ 8"); await page.waitForTimeout(200); }
    await until(`!S.tracks[7].inserts.includes("StereoDelay")`, 60000);
  });
  await check("an effect's preset (live run 30): 'תשים דיליי על ערוץ 8', then 'תטען עליו את הפריסט \"Ping Pong\"'", async () => {
    await say("תשים דיליי על ערוץ 8"); await until(`S.tracks[7].inserts.includes("StereoDelay")`, 30000);
    await page.evaluate(() => { window.__mcu.S.resultsStayOpen = true; });   // live run 32: Results stayed open after loading
    await say('תטען עליו את הפריסט "Ping Pong"');
    await page.waitForFunction(() => Object.entries(window.__mcu.S.loaded || {}).some(([k, v]) => /StereoDelay/.test(k) && v === "Ping Pong"), null, { timeout: 40000 });
    await page.locator(".msg.bot", { hasText: "טענתי ב-StereoDelay את הפריסט Ping Pong" }).last().waitFor({ timeout: 15000 });
    await page.evaluate(() => { window.__mcu.S.resultsStayOpen = false; });
    if (await page.evaluate(() => window.__mcu.S.results)) throw new Error("Results was left open");
    await say("תוריד את הדיליי מערוץ 8"); await until(`!S.tracks[7].inserts.includes("StereoDelay")`, 30000);
  });
  await check("live run 32: the effect named is the one placed last ('הולהאלה' after two ValhallaDelays)", async () => {
    await say("תשים ולהאלה דיליי על ערוץ 4"); await until(`S.tracks[3].inserts.includes("ValhallaDelay")`, 30000);
    await say("תשים ולהאלה דיליי על ערוץ 5"); await until(`S.tracks[4].inserts.includes("ValhallaDelay")`, 30000);
    await sayWait("תגביר את הפידבק של הולהאלה ל-80", /ValhallaDelay ב-Hats: Feedback/, 60000);
    await say("בטל"); await new Promise((r) => setTimeout(r, 3000));
    await say("תוריד את הולהאלה מערוץ 5"); await until(`!S.tracks[4].inserts.includes("ValhallaDelay")`, 30000);
    await say("תוריד את הולהאלה מערוץ 4"); await until(`!S.tracks[3].inserts.includes("ValhallaDelay")`, 30000);
  });
  await check("live run 32: a typed 'ערוץ 2' answers 'על איזה ערוץ…?'; 'תשלח את הליון לרוורב' finds HALion", async () => {
    const k = await page.evaluate(() => window.__mcu.S.tracks.findIndex((t, i) => i < 12 && !t.mute));   // one that isn't muted yet
    await sayWait("תשתיק", /על איזה ערוץ/);
    await say(`ערוץ ${k + 1}`); await until(`S.tracks[${k}].mute === true`);
    await say("בטל"); await until(`S.tracks[${k}].mute === false`);
    await sayWait("תשלח את הליון לרוורב", /HALion Sonic SE 01 נשלח אל|Send \d של HALion/, 60000);
    await say("בטל"); await new Promise((r) => setTimeout(r, 3000));
  });
  await check("live run 32: 'תעיף את ערוץ הריוורב' deletes the reverb FX channel (asks first); the delete is seen even when Cubase is slow", async () => {
    const n = await page.evaluate(() => window.__mcu.S.tracks.length);
    await say("תפתח ערוץ אפקט ריוורב"); await page.waitForFunction((k) => window.__mcu.S.tracks.length === k + 1, n, { timeout: 30000 });
    await page.locator(".msg.bot", { hasText: /(?:פתחתי|הוספתי) RoomWorks בערוץ האפקט/ }).last().waitFor({ timeout: 30000 });
    const made = await page.evaluate(() => window.__mcu.S.tracks[window.__mcu.S.tracks.length - 1].name);
    await page.evaluate(() => { window.__mcu.S.removeDelayMs = 1500; window.__mcu.S.staleDelete = true; window.__mcu.S.askOnData = true; });   // live runs 32, 34, 37 (Cubase asks: the FX channel has data)
    await sayWait("תעיף את ערוץ הריוורב", /(למחוק את FX|איזה ערוץ למחוק)/);
    // several reverb FX channels by now: the one just made is the last option
    if (await page.locator(".msg.bot", { hasText: "איזה ערוץ למחוק" }).count()) { await page.locator(".msg.bot", { hasText: "איזה ערוץ למחוק" }).last().locator("button.btn", { hasNotText: "ביטול" }).last().click(); await page.locator(".msg.bot", { hasText: "למחוק את FX" }).last().waitFor({ timeout: 10000 }); }
    await page.locator("button.btn.danger", { hasText: "מחיקה" }).last().click();
    await page.waitForFunction(([k, m]) => window.__mcu.S.tracks.length === k && !window.__mcu.S.tracks.some((t) => t.name === m), [n, made], { timeout: 20000 });
    await page.locator(".msg.bot", { hasText: "נמחק." }).last().waitFor({ timeout: 15000 });
    if (await page.evaluate(() => window.__mcu.S.modal)) throw new Error("Cubase's question was left open");
    await page.evaluate(() => { window.__mcu.S.removeDelayMs = 0; window.__mcu.S.staleDelete = false; window.__mcu.S.askOnData = false; });
    await say("תשים ולהאלה דיליי על ערוץ הבס"); await until(`S.tracks[1].inserts.includes("ValhallaDelay")`, 60000);   // live run 34 read "דיליי" as the channel
    await say("בטל"); await until(`!S.tracks[1].inserts.includes("ValhallaDelay")`, 30000);
  });
  await check("'תעיף את ערוץ 3' deletes the track after a confirmation; 'בטל' brings it back", async () => {
    const n = await page.evaluate(() => window.__mcu.S.tracks.length);
    await say("תעיף את ערוץ 3");
    await page.locator(".msg.bot button:not([disabled])", { hasText: "מחיקה" }).last().click();
    await page.waitForFunction((k) => window.__mcu.S.tracks.length === k - 1, n, { timeout: 20000 });
    await say("בטל");
    await page.waitForFunction((k) => window.__mcu.S.tracks.length === k, n, { timeout: 20000 });
  });
  await check("an answer typed instead of clicked (a channel's name to 'which channel?') is taken as that choice", async () => {
    const k = await page.locator(".msg.bot").count();
    await say("תשתיק את הגיטרה");   // no such channel: Copilot asks which one, with the channels as buttons
    await page.waitForFunction((n) => [...document.querySelectorAll(".msg.bot")].slice(n).some((m) => m.textContent.includes("על איזה ערוץ להשתיק")), k, { timeout: 15000 });
    // an option whose channel isn't muted yet (an earlier check left "בס עמוק" muted)
    const { opt, idx } = await page.evaluate(() => {
      const btns = [...document.querySelectorAll(".msg.bot")].pop().querySelectorAll("button");
      for (const btn of btns) { const name = btn.textContent.trim(); const i = window.__copilot.P.channels.findIndex((c) => (window.__copilot.P.alias[c.idx] || c.title) === name); if (i >= 0 && !window.__mcu.S.tracks[i].mute) return { opt: name, idx: i }; }
      return { opt: null, idx: -1 };
    });
    if (idx < 0) throw new Error("no unmuted channel among the options");
    const full = await page.evaluate((i) => window.__mcu.S.tracks[i].name, idx);   // Cubase's full name, not the button's short one (live run 29)
    await say(full);
    await page.waitForFunction((i) => window.__mcu.S.tracks[i].mute === true, idx, { timeout: 20000 });
    if ((await page.locator(".msg.bot").last().innerText()).includes("את זה עוד לא למדתי")) throw new Error("typed answer not understood");
    await say("בטל");
    await page.waitForFunction((i) => window.__mcu.S.tracks[i].mute === false, idx, { timeout: 20000 });
  });
  await check("never turned V-Pot 3 (loads plugins) and never sent EDIT with SHIFT held", async () => {
    const S = await page.evaluate(() => ({ vpot3: window.__mcu.S.vpot3, shiftEdit: window.__mcu.S.shiftEdit }));
    if (S.vpot3 || S.shiftEdit) throw new Error(JSON.stringify(S));
  });
  await check("a click into the chat while Copilot's window isn't active brings it to the front", async () => {
    const n = await page.evaluate(() => window.__raised || 0);
    await page.evaluate(() => { document.hasFocus = () => false; });
    await page.click("#input");
    await page.waitForFunction((k) => (window.__raised || 0) === k + 1, n, { timeout: 5000 });
    await page.evaluate(() => { delete document.hasFocus; });
  });
  await check("Cubase takes the focus right after a click into the chat: Copilot takes it back", async () => {
    await page.click("#input");   // the page has focus: no raise for the click itself
    const n = await page.evaluate(() => window.__raised || 0);
    await page.evaluate(() => { document.hasFocus = () => false; window.dispatchEvent(new Event("blur")); });
    await page.waitForFunction((k) => (window.__raised || 0) === k + 1, n, { timeout: 5000 });
    await page.evaluate(() => { delete document.hasFocus; });
  });
  await check("unknown request is saved through the plugin (requests-to-teach.jsonl)", async () => {
    await say("תעשה לי משהו מוזר"); await page.waitForFunction(() => (window.__logged || []).some((l) => l.includes("תעשה לי משהו מוזר")), null, { timeout: 10000 });
  });
  await check("closing and reopening the Copilot window keeps the chat and the log; old questions are switched off", async () => {
    const lastUser = await page.locator(".msg.user").last().innerText();
    await page.waitForTimeout(1200);   // the saves are debounced
    await page.reload();
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("Mackie"), null, { timeout: 15000 });
    if ((await page.locator(".msg.user").last().innerText()) !== lastUser) throw new Error("chat not restored");
    if (await page.locator(".msg button[data-pend]:not([disabled])").count()) throw new Error("an old question is still clickable");
    if (!(await page.evaluate(() => window.__copilot.LOG.some((l) => l.includes("Copilot נפתח מחדש"))))) throw new Error("log not restored");
    await page.locator(".msg.bot", { hasText: "מחובר שוב" }).last().waitFor({ timeout: 15000 });
  });
  await check("live run 38: with another channel still selected (SELECT adds), deleting one removes only it; 'בטל' is one undo", async () => {
    await page.waitForTimeout(3500);
    const n = await page.evaluate(() => window.__mcu.S.tracks.length);
    await page.evaluate(() => { const S = window.__mcu.S; S.selectAdds = true; S.tracks.forEach((t) => (t.sel = false)); S.tracks[0].sel = true; window.__mcu.feedback(); });
    await page.waitForTimeout(1000);
    const target = await page.evaluate(() => window.__mcu.S.tracks[2].name);
    await sayWait("תעיף את ערוץ 3", /למחוק את/);
    const k0 = await page.locator(".msg.bot").count();
    await page.locator("button.btn.danger", { hasText: "מחיקה" }).last().click();
    await page.waitForFunction((k) => [...document.querySelectorAll(".msg.bot")].slice(k).some((m) => /נמחק\.|לא מחקתי|יותר ערוצים/.test(m.textContent)), k0, { timeout: 20000 });
    const st = await page.evaluate(() => ({ n: window.__mcu.S.tracks.length, names: window.__mcu.S.tracks.map((t) => t.name) }));
    if (st.n !== n - 1 || st.names.includes(target) || !st.names.includes(await page.evaluate(() => window.__mcu.S.tracks[0].name))) throw new Error(JSON.stringify(st));
    const undos = await page.evaluate(() => window.__mcu.S.undo.length);
    await sayWait("בטל", /ביטלתי: מחיקת ערוץ/, 30000);
    if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n) throw new Error("not back");
    if ((await page.evaluate(() => window.__mcu.S.undo.length)) !== undos - 1) throw new Error("more than one undo");
    await page.evaluate(() => { const S = window.__mcu.S; S.selectAdds = false; S.tracks.forEach((t) => (t.sel = false)); window.__mcu.feedback(); });
  });
  await check("live runs 39–40: a selected folder track takes the FX channels with the target: undone at once, nothing lost, the user is told", async () => {
    const n = await page.evaluate(() => window.__mcu.S.tracks.length);
    await page.evaluate(() => { window.__mcu.S.folderSel = true; });
    await sayWait("תעיף את ערוץ 2", /למחוק את/);
    const k0 = await page.locator(".msg.bot").count();
    await page.locator("button.btn.danger", { hasText: "מחיקה" }).last().click();
    await page.waitForFunction((k) => [...document.querySelectorAll(".msg.bot")].slice(k).some((m) => /יותר ערוצים ממה שביקשת/.test(m.textContent)), k0, { timeout: 30000 });
    if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n) throw new Error("not all back");
    await page.evaluate(() => { window.__mcu.S.folderSel = false; });
  });
  await check("Cubase's menu (probe P41): Hebrew requests run the right items; channel-scoped ones select first; undo; danger asks", async () => {
    const runs = () => page.evaluate(() => (window.__mcu.S.menuRuns || []).slice());
    const ran = async (text, path, re) => { const k = (await runs()).length; await sayWait(text, re || /בוצע|פתחתי|כבר פתוח|החלפתי מצב|הוספתי|עכשיו (דלוק|כבוי)|כבר היה/); const r = (await runs()).slice(k); if (!r.includes(path)) throw new Error(`${text}: ran ${JSON.stringify(r)}, not ${path}`); };
    await ran("תייצא את השיר", "File > Export > Audio Mixdown...");
    await ran("תפתח את הגדרות הפרויקט", "Project > Project Setup...");
    await ran("תפתח את המדיה ביי", "Media > MediaBay");
    await ran("תעשה זום אאוט", "Edit > Zoom > Zoom Out");
    await ran("תפעיל פרי רול", "Transport > Pre-roll & Post-roll > Use Pre-roll");
    await ran("תפעיל Fill Loop", "Edit > Functions > Fill Loop");
    await ran("תפתח את הקי אדיטור", "MIDI > Open Key Editor", /פתחתי|לא נפתח חלון. כנראה צריך לסמן קודם קטע מידי/);   // no part selected in the mock: said (live batch J13)
    const k = (await runs()).length;
    await sayWait("תעשה קוונטייז לערוץ 2", /בוצע: Edit ← Quantize ב-/);
    const q = (await runs()).slice(k);
    if (JSON.stringify(q) !== JSON.stringify(["Edit > Select > All on Selected Tracks", "Edit > Quantize"])) throw new Error("quantize: " + JSON.stringify(q));
    if (!(await page.evaluate(() => window.__mcu.S.tracks[1].sel))) throw new Error("channel 2 wasn't selected first");
    // Cubase's own Undo asks first: Copilot can't see whether Quantize changed anything (live run 42)
    autoYes = false; await sayWait("בטל", /לבטל את Quantize\?/); autoYes = true;
    await page.locator("button.btn.danger", { hasText: "לבטל ב-Cubase" }).last().click();
    await page.waitForFunction(() => (window.__mcu.S.menuRuns || []).slice(-1)[0] === "Edit > Undo", null, { timeout: 10000 });
    // an Add Track item opens Cubase's dialog: its Add Track button is pressed, and the folder is there
    const sp = ((await page.evaluate(() => window.__mcu.S.special)) || []).length;
    await sayWait("תפתח תיקייה", /הוספתי: Project ← Add Track ← Folder/);
    if (((await page.evaluate(() => window.__mcu.S.special)) || []).length !== sp + 1) throw new Error("folder not added");
    const k2 = (await runs()).length;
    await sayWait("פרויקט חדש", /להריץ ב-Cubase את File ← New Project/);
    if ((await runs()).length !== k2) throw new Error("ran before asking");
    await page.locator("button.btn", { hasText: "ביטול" }).last().click();
    // the existing handlers still win: mute and the mixer
    await say("תשתיק את הקיק"); await until(`T("Kick").mute === true`); await say("בטל"); await until(`T("Kick").mute === false`);
    await page.evaluate(() => { window.__mcu.S.openWindows = []; });
  });
  await check("Mackie master buttons: Cycle/Punch by LED (twice = no change), marker, locators, automation Read/Write per channel and for all; undo", async () => {
    const S = (k) => page.evaluate((x) => window.__mcu.S[x], k);
    await sayWait("תדליק את הלופ", /Cycle \(לופ\): דלוק/); if (!(await S("cycle"))) throw new Error("cycle off");
    await sayWait("תדליק את הלופ", /כבר דלוק/); if (!(await S("cycle"))) throw new Error("toggled off");
    await sayWait("בטל", /ביטלתי/); if (await S("cycle")) throw new Error("undo");
    await sayWait("תפעיל פאנץ אין", /Punch In: דלוק/); await sayWait("תכבה את הפאנץ אין", /Punch In: כבוי/);
    const m = ((await S("markers")) || []).length; await sayWait("תוסיף מרקר", /הוספתי מרקר/); if (((await S("markers")) || []).length !== m + 1) throw new Error("marker");
    await sayWait("תפעיל כתיבת אוטומציה לבס", /Write .* ב-.*: דלוק/);
    if (!(await page.evaluate(() => window.__mcu.S.tracks[1].autoWrite))) throw new Error("write not on Bass");
    await sayWait("בטל", /ביטלתי/); if (await page.evaluate(() => window.__mcu.S.tracks[1].autoWrite)) throw new Error("write undo");
    await sayWait("תשים את הלוקייטור השמאלי כאן", /הלוקייטור השמאלי נקבע/);
  });
  await check("key commands (layer 2): this computer's keys from Key Commands.xml, sent to the project window in front", async () => {
    const keys = () => page.evaluate(() => (window.__mcu.S.keys || []).slice());
    const sent = async (text, key, re) => { const k = (await keys()).length; await sayWait(text, re); const r = (await keys()).slice(k); if (!r.includes(key)) throw new Error(`${text}: sent ${JSON.stringify(r)}, not ${key}`); };
    await sent("תבחר את כלי העיפרון", "8", /כלי העיפרון/);
    await sent("תכבה את הסנאפ", "j", /Snap/);
    await sent("תזיז קצת שמאלה", "ctrl+left", /Nudge שמאלה/);
    await sent("תעבור למרקר 3", "pad3", /עברתי למרקר 3/);
    await sent("תסתיר את האינספקטור", "ctrl+alt+l", /האזור השמאלי/);
    await sent("וורקספייס 1", "alt+pad1", /Workspace 1/);
    // overnight sweep 2026-12-09: a tool said with ל before it; "מחק" alone isn't the Erase tool
    await sent("תעבור לכלי הבחירה", "1", /כלי הבחירה/);
    { const k = (await keys()).length; await sayWait("מחק", /.+/); if ((await keys()).slice(k).includes("5")) throw new Error("'מחק' picked the Erase tool"); }
  });
  await check("Project Setup (layer 3, probe P43): sample rate / bit depth / file type picked in the native popup, read back, OK; undo; already", async () => {
    const ps = () => page.evaluate(() => Object.assign({}, window.__mcu.S.ps));
    await sayWait("תשנה את קצב הדגימה ל-48", /קצב הדגימה: 44.100 kHz → 48.000 kHz/);
    if ((await ps()).sampleRate !== "48.000 kHz") throw new Error(JSON.stringify(await ps()));
    if ((await page.evaluate(() => window.__mcu.S.openWindows || [])).includes("Project Setup")) throw new Error("left open");
    await sayWait("תשנה את קצב הדגימה ל-48", /כבר 48.000 kHz/);
    await sayWait("בטל", /ביטלתי/); if ((await ps()).sampleRate !== "44.100 kHz") throw new Error("undo: " + JSON.stringify(await ps()));
    await sayWait("תשנה את עומק הביטים ל-32 float", /32 Bit Float/); if ((await ps()).bitDepth !== "32 Bit Float") throw new Error("bit");
    await sayWait("תשנה את סוג הקובץ ל-aiff", /AIFF File/); if ((await ps()).fileType !== "AIFF File") throw new Error("type");
    await sayWait("תשנה את קצב הדגימה ל-50", /אין 50 kHz/);
  });
  await check("Preferences > Editing checkboxes: the page is clicked and recognised by its boxes, the box read, clicked, read again, OK; already; undo", async () => {
    const pref = (t) => page.evaluate((x) => window.__mcu.S.pref[x], t);
    await page.evaluate(() => { window.__mcu.S.prefPage = "Transport"; window.__mcu.S.openWindows = []; });
    await sayWait("שלא ישאל אותי כשמוחקים טרק", /Display Warning before Deleting Non-Empty Tracks: לא מסומן/);
    if ((await pref(136)) !== false) throw new Error("not unchecked");
    if ((await page.evaluate(() => window.__mcu.S.openWindows)).includes("Preferences")) throw new Error("left open");
    await sayWait("שלא ישאל אותי כשמוחקים טרק", /כבר לא מסומן/);
    await sayWait("בטל", /ביטלתי/); if ((await pref(136)) !== true) throw new Error("undo");
    await sayWait("שיסמן אוטומטית מה שמתחת לסמן", /Auto Select Events under Cursor: מסומן/); if ((await pref(200)) !== true) throw new Error("auto select");
    // live run 57: "לא" inside a "ש…" phrase asks for it off
    await page.evaluate(() => { window.__mcu.S.pref[461] = true; });
    await sayWait("שהאוטומציה לא תזוז עם הקליפים", /Automation Follows Events: לא מסומן/);
    if ((await pref(461)) !== false) throw new Error("automation follows: not unchecked");
    await sayWait("שהאוטומציה תזוז עם הקליפים", /Automation Follows Events: מסומן/);
    await page.evaluate(() => { window.__mcu.S.openWindows = []; });
  });
  await check("a plug-in installed after Copilot opened (Diva) is found: Cubase's list is read again before a request", async () => {
    await page.evaluate(() => { const S = window.__mcu.S; S.newInstruments = ["Diva"]; window.__mcu.addInstrument && window.__mcu.addInstrument("Diva"); installedAt = 0; });
    await sayWait("תפתח סינת דיווה", /(?:פתחתי|הוספתי) Diva|Diva/, 40000);
    await page.evaluate(() => { window.__mcu.S.newInstruments = []; });
  });
  await check("Daniel's preset request 'תטען בלהיון גיטרה חשמלית': HALion's track found, its window opened from Channel Settings, a Guitar preset loaded", async () => {
    await page.evaluate(() => { window.__mcu.S.editors = window.__mcu.S.editors.filter((e) => !/HALion/.test(e)); });
    if (!(await page.evaluate(() => window.__mcu.S.tracks.some((t) => t.instrument === "HALion Sonic SE")))) { await say("תפתח סינת הליון"); await page.waitForFunction(() => window.__mcu.S.tracks.some((t) => t.instrument === "HALion Sonic SE"), null, { timeout: 30000 }); await page.waitForTimeout(3000); }
    await page.evaluate(() => { window.__mcu.S.editors = window.__mcu.S.editors.filter((e) => !/HALion/.test(e)); });
    await sayWait("תטען בלהיון גיטרה חשמלית", /טענתי ב-HALion Sonic SE את הפריסט הראשון שמתאים ל-Guitar/, 60000);
    if (!(await page.evaluate(() => Object.entries(window.__mcu.S.loaded || {}).some(([k, v]) => /HALion/.test(k) && /Guitar/.test(v))))) throw new Error("not loaded");
  });
  await check("live run 46 presets: a lone synth window is used (Copilot's own window doesn't count, NN is the rack slot), not toggled closed; another open synth is tried; 'תטען ברטרולוג את Tiger Blood' loads, adds no track", async () => {
    await page.evaluate(() => { window.__mcu.S.copilotWindow = true; });
    try {
      if (!(await page.evaluate(() => window.__mcu.S.tracks.some((t) => t.instrument === "HALion Sonic SE")))) { await say("תפתח סינת הליון"); await page.waitForFunction(() => window.__mcu.S.tracks.some((t) => t.instrument === "HALion Sonic SE"), null, { timeout: 30000 }); await page.waitForTimeout(3000); }
      if (!(await page.evaluate(() => window.__mcu.S.tracks.some((t) => t.instrument === "Retrologue")))) { await say("תפתח סינת רטרולוג"); await page.waitForFunction(() => window.__mcu.S.tracks.some((t) => t.instrument === "Retrologue"), null, { timeout: 30000 }); await page.waitForTimeout(3000); }
      const eds = () => page.evaluate(() => window.__mcu.S.editors.slice());
      const retro = async () => (await eds()).find((e) => /^\d+ - Retrologue$/.test(e));
      const loadedIn = (re) => page.evaluate((src) => Object.entries(window.__mcu.S.loaded || {}).filter(([k]) => new RegExp(src).test(k)).map(([, v]) => v).join("|"), re);
      // only the Retrologue window open (HALion's closed)
      await page.evaluate(() => { const S = window.__mcu.S; S.editors = S.editors.filter((e) => !/HALion/.test(e)); if (!S.editors.some((e) => /Retrologue$/.test(e))) S.editors.push(S.tracks.filter((t) => t.type === "instrument").findIndex((t) => t.instrument === "Retrologue") + 1 > 9 ? "10 - Retrologue" : "0" + (S.tracks.filter((t) => t.type === "instrument").findIndex((t) => t.instrument === "Retrologue") + 1) + " - Retrologue"); S.loaded = {}; });
      const w0 = await retro(); if (!w0) throw new Error("no Retrologue window: " + JSON.stringify(await eds()));
      await sayWait("פריסט Tiger Blood", /טענתי ב-Retrologue את הפריסט Tiger Blood/, 60000);
      if (!(await retro())) throw new Error("the Retrologue window was closed");
      // both open, the HALion one used last: not there → Retrologue
      await sayWait("תטען בלהיון גיטרה חשמלית", /טענתי ב-HALion/, 60000);
      await page.evaluate(() => { window.__mcu.S.loaded = {}; });
      await sayWait("פריסט Tiger Blood", /טענתי ב-Retrologue את הפריסט Tiger Blood/, 60000);
      if (!/Tiger Blood/.test(await loadedIn("Retrologue"))) throw new Error("not in Retrologue");
      // the synth glued to ב and a Latin name: a preset, not a new track
      const n0 = await page.evaluate(() => window.__mcu.S.tracks.length);
      await page.evaluate(() => { window.__mcu.S.loaded = {}; });
      await sayWait("תטען ברטרולוג את Tiger Blood", /טענתי ב-Retrologue את הפריסט Tiger Blood/, 60000);
      if (await page.evaluate(() => window.__mcu.S.tracks.length) !== n0) throw new Error("a track was added");
      // live run 47: the preset already loaded is said so, not "not found"; a preset named after the synth is a preset
      await sayWait("פריסט Tiger Blood", /Tiger Blood כבר טעון ב-Retrologue/, 60000);
      await sayWait("תטען ברטרולוג את Init Retrologue 2", /טענתי ב-Retrologue את הפריסט Init Retrologue 2/, 60000);
      if (await page.evaluate(() => window.__mcu.S.tracks.length) !== n0) throw new Error("a track was added for 'Init Retrologue 2'");
      await sayWait("פריסט Nothing Here", /לא מצאתי ב-Retrologue פריסט/, 60000);
    } finally { await page.evaluate(() => { window.__mcu.S.copilotWindow = false; }); }
  });
  await check("live run 47: 'באודיו 1' / 'ב-Audio 01' name Audio 01 (add, switch on, all off); 'בטל' after a request that changed nothing asks before undoing the one before", async () => {
    const was = await page.evaluate(() => window.__mcu.S.tracks[0].name);
    await page.evaluate(() => { window.__mcu.S.tracks[0].name = "Audio 01"; });
    try {
      await sayWait("אילו ערוצים יש?", /Audi01/, 30000);
      await sayWait("תוסיף StereoDelay באודיו 1", /StereoDelay ב-Insert \d של Audi01/, 60000);
      await sayWait("תכבה את הדיליי ב-Audio 01", /StereoDelay ב-Audi01: כבוי/, 60000);
      await sayWait("תדליק את הדיליי ב-Audio 01", /StereoDelay ב-Audi01: דלוק/, 60000);
      // one effect there: said in the singular (tester Y13)
      await sayWait("תעקוף את כל האפקטים באודיו 1", /האפקט ב-Audi01 כבוי: StereoDelay/, 60000);
      await sayWait("בטל", /ביטלתי: StereoDelay כבוי ב-Audi01/, 60000);
      await sayWait("תעקוף את כל האפקטים באודיו 7", /באיזה ערוץ/, 30000);
      await sayWait("בטל", /לא שינתה משהו ש-Copilot יכול לבטל.*לבטל את הפעולה שלפניה: StereoDelay דלוק/, 30000);
      await page.locator(".msg.bot button", { hasText: "לא" }).last().click();
      await page.waitForFunction(() => [...document.querySelectorAll(".msg.bot")].slice(-2).some((m) => /לא ביטלתי כלום/.test(m.textContent)), null, { timeout: 15000 });
      if (!(await page.evaluate(() => window.__mcu.S.tracks[0].inserts.some((x) => x && /StereoDelay/.test(x.name || x))))) throw new Error("StereoDelay was removed");
      await sayWait("תמחק את הדיליי מאודיו 1", /מחקתי|הסרתי את StereoDelay/, 60000);
      // a record mode: "בטל" asks which mode to go back to (it doesn't undo the inserts before it)
      await sayWait("שכל הקלטה תחליף את הקודמת", /Audio Record Mode ← Replace/, 30000);
      await sayWait("בטל", /לאיזה מצב להחזיר/, 30000);
      await page.locator(".msg.bot button", { hasText: "Keep History" }).last().click();
      await page.waitForFunction(() => [...document.querySelectorAll(".msg.bot")].slice(-2).some((m) => /החזרתי: Transport ← Audio Record Mode ← Keep History/.test(m.textContent)), null, { timeout: 15000 });
    } finally { await page.evaluate((n) => { window.__mcu.S.tracks[0].name = n; }, was); }
  });
  await check("channel EQ over SHIFT+EQ (probe P48): read, cut at a frequency (band switched on), boost by band, to a value, low cut → Channel Settings, reset; undo restores", async () => {
    const eq = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__mcu.S.tracks[1].eq || [])));
    await page.evaluate(() => { delete window.__mcu.S.tracks[1].eq; });
    await sayWait("מה ה-EQ של הבס", /בנד 4: כבוי, 12 kHz/, 60000);
    await sayWait("תוריד 3 דציבל ב-800 הרץ בבס", /בנד 2:[\s\S]* → On · 800 Hz · -(2\.8|3\.2) dB/, 60000);
    if (!(await eq())[1].on) throw new Error("band 2 not on");
    await sayWait("בטל", /ביטלתי: EQ/); { const e = await eq(); if (e[1].on || Math.abs(e[1].g) > 0.01) throw new Error("undo " + JSON.stringify(e[1])); }
    await sayWait("תעלה את הבנד השני ב-2 דציבל בבס", /\+2\.0 dB/, 60000);
    await sayWait("תשנה את הבנד השני ל--6 דציבל בבס", /-6\.0 dB/, 60000);
    await sayWait("בוסט של 2 דציבל ב-5 קילו בבס", /בנד 4:[\s\S]* → On · 5 kHz · \+2\.0 dB/, 60000);
    await sayWait("תעשה לואו קאט ב-100 בבס", /לא נגישים דרך Mackie/, 60000);
    await page.evaluate(() => { window.__mcu.S.chs = null; });
    await sayWait("תאפס את האקווליזר של הבס", /איפסתי את ה-EQ/, 90000);
    if ((await eq()).some((x) => x.on || Math.abs(x.g) > 0.01)) throw new Error("reset " + JSON.stringify(await eq()));
    await sayWait("בטל", /ביטלתי: EQ/, 90000); { const e = await eq(); if (Math.abs(e[3].g - 2) > 0.01 || !e[3].on) throw new Error("reset undo " + JSON.stringify(e)); }
    await page.evaluate(() => { delete window.__mcu.S.tracks[1].eq; });
  });
  await check("a synth's parameters through its Quick Controls (probe P48): cutoff down (never the volume), resonance by 4, DCF attack read, undo; an audio channel has none", async () => {
    const tb = () => page.evaluate(() => { const t = window.__mcu.S.tracks.find((x) => /^TB-30/.test(x.name)); return { qc: JSON.parse(JSON.stringify(t.qc || [])), fader: t.fader }; });
    const f0 = (await tb()).fader;
    await sayWait("תוריד את הקאטאוף בטיבי", /FilterC ב-.*: 22000 → /, 60000);
    const a = await tb(); if (!(a.qc[0].v < 22000)) throw new Error("cutoff " + JSON.stringify(a.qc[0])); if (a.fader !== f0) throw new Error("the volume moved");
    await sayWait("בטל", /ביטלתי: FilterC/); if ((await tb()).qc[0].v !== 22000) throw new Error("undo");
    await sayWait("תעלה את הרזוננס בטיבי ב-4", /FilterR ב-.*: 0 → 4/, 60000);
    await sayWait("בטל", /ביטלתי: FilterR/);
    await sayWait("מה האטאק של הפילטר בטיבי", /DCFAtta ב-/, 60000);
    await sayWait("תוריד את הקאטאוף בבס", /אין Quick Controls/, 60000);
    // "תשים את <parameter> ב-<plug-in> על N" is that parameter set to N (tester, build 06d8684: it was a fader level,
    // "לא מצאתי אפקט", or "על איזה ערוץ"); the fader never moves
    const f1 = (await tb()).fader;
    await sayWait("תשים את הקאטאוף בטיבי על 50", /FilterC ב-.*: 22000 → .*בהרץ \(\d+ Hz\)/, 60000);   // a cutoff number is Hz, and said so (build 10b4694)
    await sayWait("בטל", /ביטלתי: FilterC/);
    await sayWait("תשים את הרזוננס בטיבי על 5", /FilterR ב-.*: 0 → [45]/, 60000);
    await sayWait("בטל", /ביטלתי: FilterR/);
    if ((await tb()).fader !== f1) throw new Error("the volume moved");
    await sayWait("תוסיף ValhallaRoom לבס", /(?:פתחתי|הוספתי) ValhallaRoom/, 60000);
    await sayWait("תשים את ה-Mix ב-ValhallaRoom על 5", /ValhallaRoom ב-Bass: mix 100 → [45]/, 60000);
    await sayWait("תוריד את הוולהאלה מהבס", /הסרתי את ValhallaRoom/, 60000);
  });
  await check("Channel Strip over DYN/FX (probe P48): a compressor module loaded, its type changed, threshold to -30 and undo, read, removed and undo; no word 'סטריפ' = an insert", async () => {
    const st = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__mcu.S.tracks[1].strip || { mods: {} })));
    await page.evaluate(() => { delete window.__mcu.S.tracks[1].strip; });
    await sayWait("תשים קומפרסור בסטריפ של הבס", /הוספתי Standard Compressor ל-Channel Strip/, 60000);
    await sayWait("תשנה את הקומפרסור בסטריפ של הבס לווינטג'", /Standard Compressor → VintageCompressor/, 60000);
    // live run 48: Cubase shows the parameter page only right after a module was loaded; for one loaded before,
    // Channel Settings is opened and page 1 is never read as parameters
    // P50: after the type change the parameter page is refreshed (V-Pot 3 back and forth), so it is the new module's
    await sayWait("תוריד את הת'רשהולד של הקומפרסור בסטריפ של הבס ל--30", /של VintageCompressor .*-20\.0 → -30\.0/, 60000);
    await sayWait("בטל", /ביטלתי: THRES/); if ((await st()).mods.Comp.params[0].v !== -20) throw new Error("threshold undo");
    // a page left from another module (a type changed by hand): not read; Channel Settings instead
    await page.evaluate(() => { window.__mcu.S.tracks[1].strip.mods.Comp.shown = "Tube Compressor"; });
    await sayWait("תוריד את הת'רשהולד של הקומפרסור בסטריפ של הבס ל--30", /עוד מציג את המודול הקודם/, 60000);
    await page.evaluate(() => { const S = window.__mcu.S; S.chs = null; delete S.tracks[1].strip.mods.Comp.shown; });
    await sayWait("מה הקומפרסור בסטריפ של הבס", /VintageCompressor/, 60000);
    await sayWait("תוריד את הקומפרסור מהסטריפ של הבס", /הורדתי את VintageCompressor/, 60000); if ((await st()).mods.Comp) throw new Error("not removed");
    await sayWait("בטל", /ביטלתי: Channel Strip/, 60000); if (!/Vintage/.test(((await st()).mods.Comp || {}).name)) throw new Error("removal undo");
    await page.evaluate(() => { delete window.__mcu.S.tracks[1].strip; });
    // live run 48: "ב-Audio 01" names the channel (its number isn't taken for an amount)
    const was = await page.evaluate(() => window.__mcu.S.tracks[0].name);
    await page.evaluate(() => { window.__mcu.S.tracks[0].name = "Audio 01"; delete window.__mcu.S.tracks[0].strip; });
    try {
      await sayWait("אילו ערוצים יש?", /Audi01/, 30000);
      await sayWait("תשים קומפרסור בסטריפ ב-Audio 01", /הוספתי Standard Compressor ל-Channel Strip של Audi01/, 60000);
      await sayWait("מה הקומפרסור בסטריפ של אודיו 1", /Standard Compressor/, 60000);
      await sayWait("תוריד את הקאטאוף ב-Audio 01", /לא ערוץ של סינת|אין Quick Controls/, 60000);
    } finally { await page.evaluate((n) => { const t = window.__mcu.S.tracks[0]; t.name = n; delete t.strip; }, was); }
  });
  await check("routing (probe P47): monitor on/off, input bus by name (missing name: back as it was), input gain, output; undo", async () => {
    const tr = (i) => page.evaluate((k) => Object.assign({}, window.__mcu.S.tracks[k]), i);
    await sayWait("תדליק מוניטור בערוץ 2", /Monitor של .*: Off → On/); if (!(await tr(1)).monitor) throw new Error("monitor");
    await sayWait("בטל", /ביטלתי/); if ((await tr(1)).monitor) throw new Error("monitor undo");
    await sayWait("תשנה את הכניסה של ערוץ 1 ל-No Bus", /Input של .*: Stereo → No Bus/); if ((await tr(0)).input !== "No Bus") throw new Error("input");
    await sayWait("תשנה את הכניסה של ערוץ 1 ל-Mic 7", /לא מצאתי Mic 7/); if ((await tr(0)).input !== "No Bus") throw new Error("not restored: " + (await tr(0)).input);
    await sayWait("תשנה את הכניסה של ערוץ 1 ל-Stereo", /No Bus → Stereo/);
    await sayWait("תוריד את הגיין של הכניסה בערוץ 2 ב-4", /Input Gain של .*: 0.0dB → -3.8dB/);
    await sayWait("בטל", /ביטלתי/); if ((await tr(1)).gain !== 0) throw new Error("gain undo " + (await tr(1)).gain);
    // live run 46: "ל-0" is a value, not a change of 0
    await sayWait("תוריד את הגיין של הכניסה בערוץ 2 ב-4", /-3.8dB/);
    await sayWait("תשנה את הגיין של הכניסה בערוץ 2 ל-0", /→ 0.0dB/); if ((await tr(1)).gain !== 0) throw new Error("gain to 0: " + (await tr(1)).gain);
    // live run 46: a MIDI input is taken only once the header is back; the answer is what Cubase took, not what it showed
    const t3 = await page.evaluate(() => { const t = window.__mcu.S.tracks[2], was = t.type; t.type = "midi"; return was; });
    try {
      await sayWait("תשנה את הכניסה של ערוץ 3 ל-V49", /AllMID → .*V49/, 60000);
      const t = await tr(2); if (String(t.input).trim() !== "V49" || t.browse != null) throw new Error("MIDI input not taken: " + JSON.stringify([t.input, t.browse]));
      if (await page.evaluate(() => window.__mcu.S.page) !== 1) throw new Error("routing page left at " + (await page.evaluate(() => window.__mcu.S.page)));
      await sayWait("בטל", /ביטלתי/); if (String((await tr(2)).input).trim() !== "AllMID") throw new Error("MIDI input undo " + (await tr(2)).input);
    } finally { await page.evaluate((was) => { const t = window.__mcu.S.tracks[2]; t.type = was; delete t.input; delete t.browse; }, t3); }
  });
  await check("an existing send: level by 3 dB, off, pre-fader, each read back from Mackie; undo", async () => {
    const sd = () => page.evaluate(() => { const t = window.__mcu.S.tracks[1]; return t.sends.filter((x) => x.bus).map((x) => ({ level: x.level, on: x.on, pre: !!x.pre })); });
    if (!(await sd()).length) await sayWait("תשלח מהבס לרוורב", /נשלח אל/, 60000);
    const lv0 = parseFloat((await sd())[0].level) || 0;
    await sayWait("תוריד את הסנד של הבס ב-3", /Level .* → /, 60000);
    if (Math.abs(parseFloat((await sd())[0].level) - (lv0 - 3)) > 0.6) throw new Error("level " + JSON.stringify(await sd()));
    await sayWait("תכבה את הסנד של הבס", /→ Off/, 60000); if ((await sd())[0].on) throw new Error("still on");
    await sayWait("בטל", /ביטלתי/); if (!(await sd())[0].on) throw new Error("undo off");
    await sayWait("תעשה את הסנד של הבס פרי פיידר", /Post → Pre/, 60000); if (!(await sd())[0].pre) throw new Error("pre");
    // regression pass: "תסיר את הסנד ..." set a send up instead, or asked "מאיזה ערוץ לאיזה ערוץ"
    await sayWait("תסיר את הסנד מהבס לרוורב", /הסרתי את Send 1 של Bass/, 60000); if ((await sd()).length) throw new Error("send left " + JSON.stringify(await sd()));
    await sayWait("בטל", /ביטלתי/, 60000); if ((await sd()).length !== 1) throw new Error("undo remove");
    await sayWait("תסיר את הסנד של הבס", /הסרתי את Send 1/, 60000); if ((await sd()).length) throw new Error("only send left");
    await sayWait("תסיר את הסנד של הבס", /אין Sends ב-/, 60000);
  });
  await check("an insert switched off and on (PLUG-INS V-Pot 2), read back; already; undo", async () => {
    const off = () => page.evaluate(() => { const t = window.__mcu.S.tracks[1]; return !!(t.off && t.off[0]); });
    await sayWait("תשים קומפרסור על ערוץ 2", /Insert 1/, 60000);
    await sayWait("תכבה את הקומפרסור בבס", /כבוי \(Insert 1\)/, 60000); if (!(await off())) throw new Error("not off");
    await sayWait("תכבה את הקומפרסור בבס", /כבר כבוי/, 60000);
    await sayWait("בטל", /ביטלתי/); if (await off()) throw new Error("undo");
    await sayWait("תעקוף את הקומפרסור בבס", /כבוי/, 60000); await sayWait("תדליק את הקומפרסור בבס", /דלוק/, 60000); if (await off()) throw new Error("on");
    // regression pass: "תבטל bypass ל-X" said "כבר כבוי"
    await sayWait("תעשה bypass לקומפרסור בבס", /כבוי \(Insert 1\)/, 60000); if (!(await off())) throw new Error("bypass");
    await sayWait("תבטל bypass לקומפרסור בבס", /דלוק \(Insert 1\)/, 60000); if (await off()) throw new Error("cancel bypass");
    // regression pass: "תשים את Audio 01 על -6" looked for an effect named "audio"
    await sayWait("תשים את הבס על -6", /Bass: .* → ≈-6\.0 dB/, 60000);
    await sayWait("תשים את הבס על מינוס 10", /→ ≈-10\.0 dB/, 60000);
    // a plug-in named but not installed (Wolf Shaper, deleted) is said missing first, not "several fit 'shaper'"
    await sayWait("תוסיף Wolf Shaper על הבס", /לא מצאתי "Wolf Shaper" בפלאגינים שמותקנים אצלך/, 60000);
    await sayWait("ביטול", /לא שיניתי כלום/);
    await sayWait("תעקוף את כל האפקטים בבס", /(כל האפקטים ב-.*כבויים|האפקט ב-.*כבוי)/, 60000); if (!(await off())) throw new Error("all off");
    await sayWait("בטל", /ביטלתי/); if (await off()) throw new Error("all undo");
  });
  await check("🟢 rows (tester on 857143c): a request next to a command Copilot has gets its own command or an honest 'not yet', never the neighbour (tempo, new track, Reverse, metronome, a channel's volume or mute)", async () => {
    const st = () => page.evaluate(() => { const S = window.__mcu.S; return { tempo: S.tempo, n: S.tracks.length, met: S.metronome, f: S.tracks.map((t) => t.fader), m: S.tracks.map((t) => !!t.mute), runs: (S.menuRuns || []).length }; });
    const runs = () => page.evaluate(() => (window.__mcu.S.menuRuns || []).slice());
    const s0 = await st();
    const honest = [["מתיבה 33 טמפו 140", /Tempo Track/], ["תמתח את הקליפ ל-128 BPM", /מתיחה של קליפ/], ["הלופ הזה הוא 124 BPM", /מתיחה של קליפ/],
      ["תוסיף ערוץ אוזניות", /Control Room/], ["תפתח את הסינת' של הטרק", /Edit Instrument/], ["תהפוך CC לאוטומציה", /CC לאוטומציה/],
      ["תסמן את זה בחמישה כוכבים", /דירוג בכוכבים/], ["תעלה את הקליפ ב-3 דציבל", /קליפ בודד/], ["תוריד את הווליום של הקליפ", /קליפ בודד/],
      ["תעלה את Bass מעל Kick", /הסדר של ערוצים/], ["תזיז את הסמן קצת", /הסמן/], ["תזיז את התוכן בתוך האירוע", /התוכן בתוך אירוע/],
      ["תזיז הקלטות ב-50 דגימות", /Record Shift/], ["תעבור לטמפו קבוע", /Tempo Track/], ["אני אקיש ותמצא את הטמפו", /Tap Tempo/],
      ["שהטמפו ישתנה בהדרגה", /Tempo Track/], ["תעשה מאקרו: נרמל ואז פייד אאוט", /פקודה אחת בכל פעם/]];
    for (const [say, re] of honest) await sayWait(say, re);
    { const s1 = await st(); if (JSON.stringify({ ...s1, runs: 0 }) !== JSON.stringify({ ...s0, runs: 0 }) || s1.runs !== s0.runs) throw new Error("something changed: " + JSON.stringify([s0, s1])); }
    for (const [say, path] of [["תהפוך את הבחירה", "Edit > Select > Invert"], ["תסמן מהסמן עד הסוף", "Edit > Select > From Cursor to End"],
      ["תעתיק את הקליפ", "Edit > Copy"], ["תשתיק את הקליפ הזה", "Edit > Mute"], ["תזהה את הטמפו", "Project > Tempo Detection..."], ["תנמיך את הקליק", "Transport > Metronome Setup..."]]) {
      const k = (await runs()).length; await sayWait(say, /בוצע|פתחתי|כבר פתוח/);
      const r = (await runs()).slice(k); if (!r.includes(path) || r.some((x) => /Reverse|Processes/.test(x))) throw new Error(say + " ran " + JSON.stringify(r));
    }
    // second batch: Control Room's Enable question, scale, combined tool said; a track found is selected; panic runs at once
    for (const [say, re] of [["תפעיל קונטרול רום", /Cubase שואל לאשר/], ["תוסיף סולם לטרק האקורדים", /סולם/], ["תשלב את כלי הבחירה והטווח", /Combine Selection Tools/]]) await sayWait(say, re);
    await sayWait("תמצא את הטרק Bass", /Bass: select = On/);
    { const k = (await runs()).length; await sayWait("פאניק מידי", /בוצע: MIDI ← Reset/); if (!(await runs()).slice(k).includes("MIDI > Reset")) throw new Error("panic not run"); }
    { const k = (await runs()).length; await sayWait("סווינג 55 אחוז", /Swing \(55%\)/); if (!(await runs()).slice(k).includes("Edit > Quantize Panel")) throw new Error("swing: no Quantize Panel"); }
    { const k = (await runs()).length; await sayWait("תשכפל את הטרק", /Duplicate Tracks/); if ((await runs()).slice(k).includes("Edit > Functions > Duplicate")) throw new Error("duplicated events, not the track");
      // the copy is listed as Cubase names it, "<name> (D)", not Mackie's short name (tester)
      await sayWait("אילו ערוצים יש?", /ערוצים:/); const last = await page.evaluate(() => [...document.querySelectorAll(".msg.bot")].pop().textContent);
      if (!/\(D\)/.test(last)) throw new Error("the copy's name: " + last.slice(0, 300)); }
    // audio batch: each to its own command; Direct Offline Processing said as applied, a value asked for named as not entered
    for (const [say, path, re] of [["תוריד DC אופסט", "Audio > Processes > Remove DC Offset", /שלחתי/], ["תפתח את העורך של האודיו", "Audio > Open Sample Editor", /Sample Editor/],
      ["תחתוך את השקט מהווקאל", "Audio > Advanced > Detect Silence...", /Detect Silence/], 
      ["תעשה פייד אאוט קצר", "Audio > Fade Out to Cursor", /Fade Out to Cursor/], ["תעשה פייד אין לאירוע", "Audio > Fade In to Cursor", /Fade In to Cursor/], ["תנעל את האירוע", "Edit > Lock...", /בוצע/]]) {
      const k = (await runs()).length; await sayWait(say, re);
      const r = (await runs()).slice(k); if (!r.some((x) => x.replace(/\.\.\.$/, "") === path.replace(/\.\.\.$/, ""))) throw new Error(say + " ran " + JSON.stringify(r));
    }
    // MIDI batch: a note or CC deletion asks first and is never a channel's removal; every question has ביטול
    { const n = (await st()).n; await sayWait("תמחק את כל ה-CC", /Delete Continuous Controllers\?/); await sayWait("ביטול", /לא הרצתי כלום/);
      await sayWait("תמחק תווים קצרים מדי", /Delete Notes/); if ((await st()).n !== n) throw new Error("a channel was removed"); }
    await sayWait("תשתיק", /על איזה ערוץ להשתיק/); await sayWait("ביטול", /בסדר, לא שיניתי כלום/);
    { const m = await st(); if (m.m.filter(Boolean).length !== s0.m.filter(Boolean).length) throw new Error("a channel muted after ביטול"); }   // the copy made above adds a track
    for (const [say, path] of [["תהפוך את המלודיה", "MIDI > Functions > Reverse"], ["תהפוך פדל לאורכי תווים", "MIDI > Functions > Pedals to Note Length"],
      ["תצרוב את המודיפיירים לפארט", "MIDI > Freeze MIDI Modifiers"], ["תפתח תווים", "Scores > Open Score Editor"], ["קליק בשמיניות", "Transport > Metronome Setup..."]]) {
      const k = (await runs()).length; await sayWait(say, /בוצע|פתחתי|כבר פתוח|שלחתי.*לא נפתח חלון/);
      const r = (await runs()).slice(k); if (!r.some((x) => x.replace(/\.\.\.$/, "") === path.replace(/\.\.\.$/, "")) || r.some((x) => /Audio > Processes/.test(x))) throw new Error(say + " ran " + JSON.stringify(r));
    }
    for (const [say, re] of [["תסמן את כל הדו", /Equal Pitch/], ["שקליק ימני יפתח כלים", /Right Click/], ["תוסיף לטולבר כפתור מטרונום", /סרגל הכלים/],
      ["תזיז פורמנטים למטה", /פורמנטים/], ["תזיז את המרקר לתיבה 49", /מרקר/], ["תוריד את המילה הזאת חצי טון", /VariAudio/], ["תשמור תצוגת מיקסר רק לתופים", /MixConsole/]]) await sayWait(say, re);
    { const k = (await runs()).length; await sayWait("תעתיק את הקליפ", /Edit ← Copy על מה שמסומן/); if ((await runs()).slice(k).includes("Edit > Select > All on Selected Tracks")) throw new Error("'הקליפ' taken for a channel"); }
    // Normalize (and the processes with values) ask first: Cubase applies the window's last values (-50 dB, tester)
    { const k = (await runs()).length; await sayWait("תנרמל ל-מינוס 1", /עם הערכים שנשארו בחלון/); await sayWait("ביטול", /לא הרצתי כלום/);
      if ((await runs()).slice(k).some((x) => /Normalize/.test(x))) throw new Error("Normalize ran before the answer"); }
    await sayWait("ביטול", /אין עכשיו שאלה פתוחה/);
    await sayWait("לך לתיבה 2", /הסמן עבר לתיבה 2/); await sayWait("בטל", /ביטלתי: הזזת הסמן/);
    const s2 = await st(); if (s2.tempo !== s0.tempo || s2.met !== s0.met || s2.f.filter((x) => x !== undefined).length < s0.f.length || s2.m.filter(Boolean).length !== s0.m.filter(Boolean).length || JSON.stringify(s2.f.slice(0, 2)) !== JSON.stringify(s0.f.slice(0, 2))) throw new Error("state changed: " + JSON.stringify([s0, s2]));
  });
  await check("Daniel 2026-12-08: several channels in one request (delete, mute, add N, add mixed) and English understood like Hebrew", async () => {
    const st = () => page.evaluate(() => { const S = window.__mcu.S; return { n: S.tracks.length, names: S.tracks.map((t) => t.name), m: S.tracks.map((t) => !!t.mute), f: S.tracks.map((t) => t.fader) }; });
    const s0 = await st();
    // two names joined by "ו": both muted, nothing else
    await sayWait("תשתיק את הקיק והסנר", /Kick: mute = On[\s\S]*Snare: mute = On/);
    await sayWait("unmute the kick and the snare", /Kick: mute = Off[\s\S]*Snare: mute = Off/);
    // a delete of two asks once, names both, and ביטול deletes nothing
    await sayWait("תמחק את הקיק והסנר", /למחוק את Kick, Snare\?/);
    await page.locator(".msg.bot button:not([disabled])", { hasText: "ביטול" }).last().click();
    await page.waitForFunction(() => /לא מחקתי כלום/.test([...document.querySelectorAll(".msg.bot")].pop().textContent));
    await sayWait("תמחק ערוצים 2 עד 4", /למחוק את Bass, .+\?/);
    await page.locator(".msg.bot button:not([disabled])", { hasText: "ביטול" }).last().click();
    if ((await st()).n !== s0.n) throw new Error("a channel went: " + JSON.stringify(await st()));
    // two requests joined are not one target: "תעלה את X ותוריד את Y" never mutes or deletes both
    // add N: three Add Track runs, one "בטל" for all of them
    await sayWait("תפתח 3 ערוצי אודיו", /נוספו 3 ערוצים/, 90000);
    if ((await st()).n !== s0.n + 3) throw new Error("not 3 tracks: " + JSON.stringify((await st()).names));
    if ((await st()).names.slice(s0.n).some((x) => !/^Audio/i.test(x))) throw new Error("an FX channel was made: " + JSON.stringify((await st()).names));
    await sayWait("בטל", /ביטלתי: הוספת 3 ערוצים/, 60000);
    if ((await st()).n !== s0.n) throw new Error("undo left: " + JSON.stringify((await st()).names));
    await sayWait("add an audio track and a midi track", /נוספו 2 ערוצים/, 90000);
    { const nm = (await st()).names.slice(-2).join(","); if (!/audio/i.test(nm) || !/midi/i.test(nm)) throw new Error("kinds: " + nm); }
    // "כל ערוצי המידי": only MIDI tracks, after a question
    await sayWait("תמחק את כל ערוצי המידי", /למחוק את MIDI 01\?/);
    await page.locator(".msg.bot button:not([disabled])", { hasText: "ביטול" }).last().click();
    // English in other word orders, each to its Hebrew route
    const f0 = (await st()).f[1];
    await sayWait("turn the bass down 3 db", /Bass: .* → ≈?-?\d/);
    if (!((await st()).f[1] < f0)) throw new Error("bass not lower");
    await sayWait("what can you do", /אני מבצע ב-Cubase/);
    await sayWait("which tracks are there", /ערוצים:/);
    await sayWait("go to the start", /Go to Project Start/);
    await sayWait("delete track 3", /למחוק את [^,]+\?/);
    await page.locator(".msg.bot button:not([disabled])", { hasText: "ביטול" }).last().click();
    await sayWait("close the mixer", /MixConsole כבר סגור|סגרתי את ה-MixConsole|MIXER/);
    // the mic follows the language of the request
    if ((await page.evaluate(() => [voiceLang, !!document.querySelector("#langBtn")].join())) !== "en-US,false") throw new Error("voice language not English, or a language button shown");
    await sayWait("תבטל מיוט לקיק", /Kick: mute = Off|כבר/);
    if ((await page.evaluate(() => voiceLang)) !== "he-IL") throw new Error("voice language not back to Hebrew");
    // a menu item's whole English name is that item, before a route that takes one of its words
    for (const [say, path] of [["Use Tempo Track", "Transport > Use Tempo Track"], ["Convert to Real Copy", "Edit > Functions > Convert to Real Copy"], ["Go to Project End", "Transport > Transport Commands > Go to Project End"]]) {
      const k = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length); await sayWait(say, /בוצע|החלפתי מצב/);
      const r = await page.evaluate((k) => (window.__mcu.S.menuRuns || []).slice(k), k); if (!r.includes(path)) throw new Error(say + " ran " + JSON.stringify(r));
    }
    // Hebrew as spoken, numbered channels joined, and a description instead of a command
    await sayWait("אפשר בבקשה להשתיק את הקיק", /Kick: mute = On/);
    await sayWait("תשתיק את ערוץ 1 ו-2", /Kick: mute = (On|כבר)[\s\S]*Bass: mute = On|Bass: mute = On/);
    await sayWait("תבטל מיוט לכל הערוצים", /Kick: mute = Off[\s\S]*Bass: mute = Off/);
    { const f1 = (await st()).f[0]; await sayWait("הקיק חזק מדי", /Kick: .* → /); if (!((await st()).f[0] < f1)) throw new Error("'הקיק חזק מדי' didn't lower the kick"); }
    { const f1 = (await st()).f[0]; await sayWait("I can't hear the kick", /Kick: .* → /); if (!((await st()).f[0] > f1)) throw new Error("'I can't hear the kick' didn't raise it"); }
    // spoken numbers become digits (the recognizer writes words)
    const sn = await page.evaluate(() => ["תנמיך את הבס בשלוש", "טמפו מאה עשרים ושמונה", "turn the bass down three db", "set tempo one hundred twenty eight"].map(spokenNumbers));
    if (sn.join("|") !== "תנמיך את הבס ב-3|טמפו 128|turn the bass down 3 db|set tempo 128") throw new Error("spoken numbers: " + sn.join("|"));
  });
  await check("QA run 61: yes/cancel as answers, one undo per request, rename to a parameter's name, English UI, plug-in card", async () => {
    const st = () => page.evaluate(() => { const S = window.__mcu.S; return { n: S.tracks.length, names: S.tracks.map((t) => t.name) }; });
    const s0 = await st();
    // "cancel" and "yes" answer the open question
    await sayWait("תמחק את הקיק והסנר", /למחוק את Kick, Snare\?/);
    await sayWait("cancel", /לא מחקתי כלום/);
    if ((await st()).n !== s0.n) throw new Error("a channel went");
    await sayWait("אילו ערוצים יש", /ערוצים:/);
    await sayWait("תשים רוורב על הקיק והסנר", /Insert \d של Snare/, 60000);
    // "לא" and "כן" answer "לבטל את הפעולה שלפניה?"; one undo takes back what the request did on both channels
    await sayWait("אילו ערוצים יש", /ערוצים:/);
    await sayWait("בטל", /לבטל את הפעולה שלפניה: .*Kick.*Snare/);
    await sayWait("לא", /לא ביטלתי כלום/);
    await sayWait("בטל", /לבטל את הפעולה שלפניה/);
    await sayWait("כן", /ביטלתי: .*Kick.*Snare/, 60000);
    const left = await page.evaluate(() => window.__mcu.S.tracks.filter((t) => /^(Kick|Snare)$/.test(t.name) && (t.inserts || []).some((x) => /RoomWorks/.test(x || ""))).length);
    if (left) throw new Error("an effect stayed: " + left);
    // a new name that is also a word Copilot knows ("Bass") is still a rename
    await sayWait("rename the clap to Bass", /השם שונה: Clap → Bass/);
    await sayWait("בטל", /ביטלתי: שינוי שם/);
    // the plug-in list is a card of buttons
    await sayWait("what plugins do I have", /מותקנים \d+ סינתים/);
    if (!(await page.locator(".msg.bot .card button.chip", { hasText: "Serum" }).count())) throw new Error("no Serum button");
    // English mode: left-to-right box, English suggestions; Hebrew back
    await page.evaluate(() => setVoiceLang("en-US", "button"));
    const en = await page.evaluate(() => [document.querySelector("#input").dir, document.querySelector("#suggest").textContent].join("|"));
    if (!/^ltr\|.*mute the kick/.test(en)) throw new Error("English UI: " + en);
    // after a short Hebrew word sent in English mode the empty box still reads left to right (QA run 61, small)
    await sayWait("בטל", /./); const dir = await page.evaluate(() => [voiceLang, document.querySelector("#input").dir].join("|"));
    if (dir !== "en-US|ltr") throw new Error("after בטל: " + dir);
    await page.evaluate(() => setVoiceLang("he-IL", "button"));
    const he = await page.evaluate(() => [document.querySelector("#input").dir, document.querySelector("#suggest").textContent].join("|"));
    if (!/^rtl\|.*תשתיק את הקיק/.test(he)) throw new Error("Hebrew UI: " + he);
    // the to-teach list keeps what was typed, not a rewrite of it
    await sayWait("אפשר בבקשה להכין לי קפה", /מחוץ למה ש-Copilot עושה/);
    const tt = await page.evaluate(() => JSON.parse(localStorage.getItem("copilot.toTeach") || "[]").map((x) => x.text).pop());
    if (tt !== "אפשר בבקשה להכין לי קפה") throw new Error("to-teach kept: " + tt);
  });
  await check("names that carry markup stay text: no script from a track, plug-in or file name runs in the chat, now or after a restart", async () => {
    const out = await page.evaluate(() => window.__copilot.safeHtml('<b>ok</b><img src=x onerror="window.__pwned=1"><svg onload="window.__pwned=2"></svg><a href="javascript:window.__pwned=3">x</a><button data-pend="1" onclick="window.__pwned=4">y</button><script>window.__pwned=5<\/script>'));
    if (/onerror|onload|onclick|javascript:|<img|<svg|<script/i.test(out) || !/<b>ok<\/b>/.test(out) || !/data-pend="1"/.test(out)) throw new Error("not cleaned: " + out);
    await sayWait('<img src=x onerror="window.__pwned=6">', /עוד לא למדתי|לא בטוח|מחוץ/);
    await page.waitForTimeout(300);
    if (await page.evaluate(() => window.__pwned)) throw new Error("script ran: " + (await page.evaluate(() => window.__pwned)));
    const csp = await page.evaluate(() => (document.querySelector('meta[http-equiv="Content-Security-Policy"]') || {}).content || "");
    if (!/connect-src 'none'/.test(csp)) throw new Error("no CSP: " + csp);
  });
  await check("content security policy: the app runs under it in the plug-in (connects, lists tracks, mutes), with no violation", async () => {
    const p2 = await browser.newPage();   // no bypassCSP: the page's own rules apply
    const errs = [];
    p2.on("pageerror", (e) => errs.push(e.message));
    p2.on("console", (m) => { if (/Content Security Policy/i.test(m.text())) errs.push(m.text()); });
    await p2.addInitScript({ content: "document.addEventListener('securitypolicyviolation', (e) => (window.__cspv = window.__cspv || []).push(e.violatedDirective + ' ' + e.blockedURI));" });
    await p2.addInitScript({ content: "window.__keyCommands = " + fs.readFileSync(path.join(ROOT, "test/fixtures/key-commands.json"), "utf8") + ";" });
    await p2.addInitScript({ content: "window.__cubaseMenu = " + fs.readFileSync(path.join(ROOT, "test/fixtures/cubase-menu.json"), "utf8") + ";" });
    await p2.addInitScript({ content: mockSrc + "\n" + fakeBackend + "\n" + shim });
    await p2.goto("file://" + path.join(ROOT, "app/Copilot.html"));
    const poll = async (fn, arg, ms = 20000) => { for (const end = Date.now() + ms; Date.now() < end; await p2.waitForTimeout(200)) if (await p2.evaluate(fn, arg)) return; throw new Error("timed out: " + fn); };
    await poll(() => window.__copilot && window.__copilot.P.channels.length === 13);
    await p2.fill("#input", "תשתיק את הקיק"); await p2.press("#input", "Enter");
    await poll(() => window.__mcu.byName("Kick").mute === true);
    await p2.fill("#input", "תבטל מיוט לקיק"); await p2.press("#input", "Enter");
    await poll(() => window.__mcu.byName("Kick").mute === false);
    const v = await p2.evaluate(() => window.__cspv || []);
    await p2.close();
    if (v.length || errs.length) throw new Error("CSP: " + [...v, ...errs].join(" | ").slice(0, 300));
  });
  await check("the user teaches Copilot in the chat: a phrase for a request, steps joined by 'ואז' (said with no quotes), forgetting it, and learning a rephrasing", async () => {
    await sayWait('כשאני אומר "תהרוג את הקיק" תעשה "תשתיק את הקיק"', /למדתי/);
    await sayWait("תהרוג את הקיק", /Kick: mute = On/);
    await sayWait("תבטל מיוט לקיק", /Kick: mute = Off/);
    await sayWait("כשאני אומר שקט בסנר תעשה תשתיק את הסנר ואז סולו לקיק", /למדתי/);
    await sayWait("שקט בסנר", /Kick: solo = On/);
    await until(`T("Snare").mute === true && T("Kick").solo === true`);
    await sayWait('תשכח את "תהרוג את הקיק"', /שכחתי/);
    if (!(await page.evaluate(() => !JSON.parse(localStorage.getItem("copilot.intentMemo") || "{}")["תהרוג את הקיק"]))) throw new Error("not forgotten");
    await sayWait("תבטל סולו לקיק", /Kick: solo = Off/);   // first: a mute isn't touched under a solo (live, 799af98)
    await sayWait("תבטל מיוט לסנר", /Snare: mute = Off/);
    // not understood, then said another way that works: asked once whether to learn it, and then it runs
    await sayWait("זרבובית פלמינגו לקיק", /עוד לא למדתי|לא בטוח שהבנתי/);
    if (await page.locator(".msg.bot button", { hasText: "לא, משהו אחר" }).count()) { const b = page.locator(".msg.bot button", { hasText: "לא, משהו אחר" }).last(); if (await b.isEnabled()) await b.click(); }
    await sayWait("תשתיק את הקיק", /ללמוד ש-/);
    await page.locator(".msg.bot button", { hasText: "כן, ללמוד" }).last().click();
    await sayWait("תבטל מיוט לקיק", /Kick: mute = Off/);
    await sayWait("זרבובית פלמינגו לקיק", /Kick: mute = On/);
    await sayWait("תבטל מיוט לקיק", /Kick: mute = Off/);
    // already off: said so, and nothing to undo (live, 2026-12-09)
    await sayWait("תבטל את המיוט של הקיק", /Kick כבר לא מושתק/);
    await page.evaluate(() => localStorage.removeItem("copilot.intentMemo"));
  });
  await check("local voice: the model comes in the background with nothing asked, then the mic records here, whisper says Hebrew or English, and the request runs", async () => {
    await page.evaluate(() => {
      const M = window.__speechState = { ready: false, downloads: 0, said: [], prompts: [] };
      window.__speechMock = (o, reply) => {
        if (o.action === "status") return reply({ ok: true, ready: M.ready, downloading: false, progress: 0, cpu: true, mb: 252 });
        if (o.action === "download") { M.downloads++; return setTimeout(() => { M.ready = true; reply({ ok: true }); }, 200); }
        if (o.action === "transcribe") { M.prompts.push(o.prompt); M.bytes = atob(o.pcm).length; const s = M.said.shift(); return reply(Object.assign({ ok: true, ms: 650 }, s)); }
      };
      // a mic that plays a tone for half a second, then silence: recording stops by itself after the pause
      navigator.mediaDevices.getUserMedia = async () => {
        const ctx = new AudioContext(), osc = ctx.createOscillator(), g = ctx.createGain(), dst = ctx.createMediaStreamDestination();
        g.gain.value = 0.5; osc.connect(g); g.connect(dst); osc.start(); g.gain.setValueAtTime(0, ctx.currentTime + 0.5);
        return dst.stream;
      };
    });
    // the model missing (the installer couldn't fetch it): fetched once, and the chat shows nothing
    const m0 = await page.locator(".msg").count();
    await page.evaluate(() => window.__copilot.ensureSpeechModel());
    await page.evaluate(() => window.__copilot.ensureSpeechModel());
    const st0 = await page.evaluate(() => ({ ready: window.__speechState.ready, n: window.__speechState.downloads }));
    if (!st0.ready || st0.n !== 1) throw new Error("model not fetched once: " + JSON.stringify(st0));
    if ((await page.locator(".msg").count()) !== m0) throw new Error("the background download showed something in the chat");
    // English, detected from the speech: runs, and the mic language follows
    await page.evaluate(() => window.__speechState.said.push({ text: "mute the kick", lang: "en", he: 0.08, en: 0.9 }));
    await page.click("#mic");
    await until(`T("Kick").mute === true`, 12000);
    const st = await page.evaluate(() => ({ lang: localStorage.getItem("copilot.voiceLang"), prompt: window.__speechState.prompts[0], bytes: window.__speechState.bytes }));
    if (!/en-US/.test(st.lang || "")) throw new Error("voice language not English: " + st.lang);
    if (!/Kick/.test(st.prompt || "")) throw new Error("prompt lacks track names: " + st.prompt);
    if (!(st.bytes > 16000 * 2 * 0.5)) throw new Error("too little audio sent: " + st.bytes);
    // Hebrew next, with no button pressed in between
    await page.evaluate(() => window.__speechState.said.push({ text: "תבטל את המיוט של הקיק", lang: "he", he: 0.93, en: 0.04 }));
    await page.click("#mic");
    await until(`T("Kick").mute === false`, 12000);
    if (!/he-IL/.test(await page.evaluate(() => localStorage.getItem("copilot.voiceLang")) || "")) throw new Error("voice language not Hebrew");
    // Daniel's mic test 2026-12-09: a short English clip whisper took for Hebrew, decoded both ways, runs in English;
    // Hebrew misheard as sound-alikes ("תוותלת המיוח שלקיק") is put right before it runs
    await page.evaluate(() => window.__speechState.said.push({ text: "מוט קיק", lang: "he", he: 0.04, en: 0.02, alt: "mute the kick", altLang: "en" }));
    await page.click("#mic");
    await until(`T("Kick").mute === true`, 12000);
    await page.evaluate(() => window.__speechState.said.push({ text: "תוותלת המיוח שלקיק.", lang: "he", he: 0.9, en: 0.02 }));
    await page.click("#mic");
    await until(`T("Kick").mute === false`, 12000);
    // second mic run: numbers made up before short English, "un" heard only in the Hebrew decode, כ for ק, "עמיות"
    await page.evaluate(() => window.__speechState.said.push({ text: "6, Kick", lang: "en", he: 0.01, en: 0.06, alt: "תשתיק את הכיק", altLang: "he" }));
    await page.click("#mic");
    await until(`T("Kick").mute === true`, 12000);
    await page.evaluate(() => window.__speechState.said.push({ text: "64, Mute the Kick, Mute the", lang: "en", he: 0.03, en: 0.11, alt: "ומוטו קיקה", altLang: "he" }));
    await page.click("#mic");
    await until(`T("Kick").mute === false`, 12000);
    await page.evaluate(() => window.__speechState.said.push({ text: "Mute the kick.", lang: "en", he: 0.0, en: 0.02, alt: "מוטו קיקה", altLang: "he" }));
    await page.click("#mic");
    await until(`T("Kick").mute === true`, 12000);
    await page.evaluate(() => window.__speechState.said.push({ text: "תבטל את עמיות של הכיק.", lang: "he", he: 1.0, en: 0.0 }));
    await page.click("#mic");
    await until(`T("Kick").mute === false`, 12000);
    // nothing heard: said so, nothing runs
    await page.evaluate(() => window.__speechState.said.push({ text: "", lang: "he", he: 0.5, en: 0.5 }));
    const m1 = await page.locator(".msg.bot").count();
    await page.click("#mic");
    await page.waitForFunction((m) => [...document.querySelectorAll(".msg.bot")].slice(m).some((x) => /לא שמעתי/.test(x.textContent)), m1, { timeout: 10000 });
    await page.evaluate(() => { window.__speechMock = null; });
  });
  await check("Daniel's mic test 2026-12-09: two requests in one sentence run in order (with the wait said), 'תחזיר … למה שהיה לפני כן' undoes, a menu item said in Hebrew letters is offered", async () => {
    await sayWait("תשתיק את הקיק ואז סולו לסנר", /Snare: solo = On/);
    await until(`T("Kick").mute === true && T("Snare").solo === true`);
    const t0 = Date.now();
    await sayWait("תבטל סולו לסנר ואחרי שתי שניות תבטל מיוט לקיק", /Kick: mute = Off/);   // solo first: no mute under a solo
    if (Date.now() - t0 < 2000) throw new Error("no wait between the two");
    await until(`T("Kick").mute === false && T("Snare").solo === false`);
    await sayWait("תשנה את הטמפו ל-128", /→ 128 BPM/);
    await sayWait("תחזיר את ה-BPM למשהו שהיה לפני כן.", /ביטלתי/);
    if ((await page.evaluate(() => window.__mcu.S.tempo)) !== 120) throw new Error("tempo not back: " + (await page.evaluate(() => window.__mcu.S.tempo)));
    const runs = () => page.evaluate(() => (window.__mcu.S.menuRuns || []).slice());
    await sayWait("תפתח לי את הביט קלקיולטר", /התכוונת/);
    const k = (await runs()).length;
    await page.locator(".msg.bot button", { hasText: /Beat Calculator/ }).last().click();
    await page.waitForFunction((k) => (window.__mcu.S.menuRuns || []).slice(k).includes("Project > Beat Calculator..."), k, { timeout: 15000 });
    await sayWait("תפתח את החלון Xport", /התכוונת/);
    if (!(await page.locator(".msg.bot").last().locator("button", { hasText: /Audio Mixdown/ }).count())) throw new Error("Export's items not offered");
    await page.locator(".msg.bot button", { hasText: "ביטול" }).last().click();
    // a test sweep left Enlarge Selected Track on (2026-12-09): "תגדיל את הטרק" says how, and the mode itself is asked first
    const k2 = (await runs()).length;
    await sayWait("תגדיל את הטרק", /גוררים את הקצה התחתון/);
    // overnight sweep 2026-12-09: "the compressor's window on X" opens the insert's own editor, no new FX channel
    await sayWait("תשים קומפרסור על הקיק", /Compressor/);
    const n0 = await page.evaluate(() => window.__mcu.S.tracks.length);
    await sayWait("תפתח את החלון של הקומפרסור בקיק", /Compressor/);
    if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n0) throw new Error("a channel was added");
    // Read for all channels said without the word אוטומציה: Mackie READ with SHIFT
    await sayWait("תדליק את הריד לכל הערוצים", /Read/);
    if (!(await page.evaluate(() => window.__mcu.S.tracks.every((x) => x.autoRead)))) throw new Error("Read not on for all");
    await sayWait("תכבה את הריד לכל הערוצים", /Read/);
    // overnight sweep 2026-12-09: a question reads and changes nothing; arm words arm; "תבטל X" for an unknown X never unmutes
    await sayWait("תשתיק את הקיק", /Kick: mute = On/);
    await sayWait("האם הקיק מושתק?", /Kick: מושתק/);
    await sayWait("האם הקיק בסולו?", /Kick: (לא בסולו|לא ידוע)/);
    if (!(await page.evaluate(() => window.__mcu.byName("Kick").mute)) || (await page.evaluate(() => window.__mcu.byName("Kick").solo))) throw new Error("a question changed the Kick");
    await sayWait("תחזיר את ה-EQ של הקיק לאפס", /איפסתי את ה-EQ של Kick/);
    if (!(await page.evaluate(() => window.__mcu.byName("Kick").mute))) throw new Error("the EQ request unmuted the Kick");
    await sayWait("תבטל מיוט לקיק", /Kick: mute = Off/);
    await sayWait("תחמש את הקיק להקלטה", /Kick: rec = On/);
    await sayWait("תבטל חימוש לקיק", /Kick: rec = Off/);
    // overnight sweep E22/E23: the start of the loop is a place, not the Cycle switch; a cycle marker opens Markers
    const cyc0 = await page.evaluate(() => window.__mcu.S.cycle);
    await sayWait("תקפוץ לתחילת הלופ", /תחילת הלופ/);
    if ((await page.evaluate(() => window.__mcu.S.cycle)) !== cyc0) throw new Error("the Cycle was switched");
    { const k = (await runs()).length; await sayWait("תוסיף מרקר מחזור", /Add Cycle Marker/); if (!(await runs()).slice(k).includes("Project > Markers")) throw new Error("Markers not opened"); }
    // the toolbar's Snap Type and quantize grid are Cubase key commands, never Edit > Quantize
    const k3 = (await runs()).length;
    await sayWait("תשנה את הקוונטייז לרבעיים", /Set Quantize to 4th/);
    await sayWait("תשנה את הסנפטייפ לאיבנטס", /Snap Type: Events/);
    if ((await runs()).slice(k3).length) throw new Error("a menu item ran: " + (await runs()).slice(k3));
    await sayWait("תפעיל Enlarge Selected Track", /מצב כללי של Cubase/);
    await page.locator(".msg.bot button", { hasText: "ביטול" }).last().click();
    if ((await runs()).slice(k2).some((x) => /Enlarge Selected Track/.test(x))) throw new Error("Enlarge Selected Track was run");
  });
  await check("live batch F: a send's level said with it, 'תשכפל את הבס' duplicates the track, 'בצע שוב' redoes, volume reset and 'תחזיר … ל-N דציבל'", async () => {
    const runs = () => page.evaluate(() => (window.__mcu.S.menuRuns || []).slice());
    await sayWait("תשלח מהקיק לריוורב במינוס 10 דציבל", /Level של ה-Send: -10/);
    if (!(await page.evaluate(() => window.__mcu.S.tracks.find((t) => t.name === "Kick").sends.some((x) => x.bus && x.on && Math.abs(parseFloat(x.level) + 10) < 0.6)))) throw new Error("send level not -10");
    await sayWait("בטל", /ביטלתי/);
    // the route only: a duplicated track would make later names ambiguous ("Snare (D)")
    { const d = await page.evaluate(async () => [(await menuRequest(norm(" תשכפל את הסנר "), "תשכפל את הסנר")).path, (await menuRequest(norm(" תשכפל את האירוע "), "תשכפל את האירוע")).path]);
      if (d[0] !== "Project > Duplicate Tracks" || d[1] !== "Edit > Functions > Duplicate") throw new Error("duplicate routes: " + d); }
    await sayWait("תשתיק את הקיק", /Kick: mute = On/);
    await sayWait("בטל", /ביטלתי: מיוט/);
    await until(`T("Kick").mute === false`);
    await sayWait("בצע שוב", /Kick: mute = On/);
    await until(`T("Kick").mute === true`);
    await sayWait("בטל", /ביטלתי: מיוט/);
    await sayWait("בצע שוב", /Kick: mute = On/);
    await sayWait("בצע שוב", /אין פעולה של Copilot שביטלתי/);
    await sayWait("תבטל מיוט לקיק", /Kick: mute = Off/);
    await sayWait("תוריד את הקיק ב-4 דציבל", /Kick: .*→/);
    await sayWait("תאפס את הווליום של הקיק", /Kick: \S+ → ≈0\.0 dB/);
    await sayWait("תוריד את הסנר ב-3 דציבל", /Snare: .*→/);
    await sayWait("תחזיר את הסנר ל-0 דציבל", /Snare: \S+ → ≈0\.0 dB/);
    await sayWait("תוריד את ההיי האטס ב-2 דציבל", /Hats: .*→/);
    await sayWait("תחזיר את הווליום של ההיי האטס לאפס", /Hats: \S+ → ≈0\.0 dB/);
    // the cursor to a bar through the Transport Bar's position field, read back; "בטל" puts it back
    await sayWait("תזיז את הסמן לתיבה 9", /הסמן עבר לתיבה 9 \(9\.1\.1\.0\)/);
    if (JSON.stringify(await page.evaluate(() => window.__mcu.S.pos)) !== "[9,1,1,0]") throw new Error("cursor not at 9.1.1.0");
    await sayWait("בטל", /ביטלתי: הזזת הסמן/);
    if (JSON.stringify(await page.evaluate(() => window.__mcu.S.pos)) !== "[1,1,1,0]") throw new Error("cursor not back");
    // pan words with a plug-in parameter learned before stay the channel's pan (live: "לא מצאתי Tape MELLO-FI")
    await sayWait("תזיז את ההיי האטס 30 אחוז שמאלה", /Hats: Pan .*→ שמאלה 30/);
    await sayWait("תחזיר את הפאן של ההיי האטס למרכז", /Hats: Pan/);
  });
  await check("live batch G: questions never add (presets), how-to offers the command, Zoom Full, a marker at bar N, output to a group by name, the routing read", async () => {
    const runs = () => page.evaluate(() => (window.__mcu.S.menuRuns || []).slice());
    const ins0 = await page.evaluate(() => JSON.stringify(window.__mcu.S.tracks.map((t) => t.inserts)));
    await sayWait("אילו פריסטים יש לקומפרסור בבס?", /רשימת הפריסטים/);
    await sayWait("איזה ריוורב כדאי לשים על הווקאל?", /זו שאלה, אז לא הוספתי כלום/);
    if ((await page.evaluate(() => JSON.stringify(window.__mcu.S.tracks.map((t) => t.inserts)))) !== ins0) throw new Error("a question changed the inserts");
    await sayWait("איך משתיקים את הקיק?", /אפשר פשוט לבקש ממני: תשתיק את הקיק/);
    await page.locator(".msg.bot button", { hasText: "כן, לעשות" }).last().click();
    await until(`T("Kick").mute === true`);
    await sayWait("תבטל מיוט לקיק", /Kick: mute = Off/);
    { const k = (await runs()).length; await sayWait("תעשה זום על כל הפרויקט", /Zoom Full/); if (!(await runs()).slice(k).includes("Edit > Zoom > Zoom Full")) throw new Error("no Zoom Full"); }
    await sayWait("תוסיף מרקר בתיבה 5", /הוספתי מרקר בתחילת תיבה 5/);
    if ((await page.evaluate(() => window.__mcu.S.pos || [1])) [0] !== 5) throw new Error("cursor not at bar 5");
    await sayWait("תזיז את הסמן לתיבה 1", /תיבה 1/);
    await sayWait("לאן הקיק מנותב?", /Output של Kick: Stereo/);
    await sayWait("תנתב את הקיק לגרופ Group1", /Output של Kick: Stereo → Group1/);
    await sayWait("תחזיר את הקיק ל-Stereo Out", /Output של Kick: Group1 → Stereo/);
  });
  await check("live batch H: master volume (relative, absolute, undo), Stereo Out inserts, a settings question asks first, exact name over a word of a Hebrew name, EQ by range words, several renames, select", async () => {
    const mf = () => page.evaluate(() => window.__mcu.S.io[1].fader);
    const f0 = await mf();
    await sayWait("תוריד את המאסטר ב-3 דציבל", /Stereo Out: .* → ≈/);
    if (!((await mf()) < f0)) throw new Error("master fader didn't go down");
    await sayWait("תחזיר את המאסטר ל-0 דציבל", /Stereo Out: .* → ≈0\.0 dB/);
    await sayWait("בטל", /ביטלתי/); await sayWait("בטל", /ביטלתי/);
    if (Math.abs((await mf()) - f0) > 2) throw new Error("master fader not restored: " + f0 + " → " + (await mf()));
    await sayWait("אילו אפקטים יש על הסטריאו אאוט?", /Stereo Out: .*Copilot/);
    { const k = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
      await sayWait("מה הווליום של המטרונום?", /זו שאלה.*Metronome Setup.*לפתוח/);
      await page.locator(".msg.bot button", { hasText: "לא" }).last().click();
      if ((await page.evaluate(() => (window.__mcu.S.menuRuns || []).length)) !== k) throw new Error("a question opened a window"); }
    await sayWait("תשנה את השם של הקיק לקיק עם סנר", /Kick → קיק עם סנר/);
    await sayWait("תשתיק את הסנר", /Snare: mute = On/);
    if (await page.evaluate(() => (window.__mcu.byName("קיק עם סנר") || {}).mute)) throw new Error("the Kick was muted");
    await sayWait("בטל", /ביטלתי: מיוט/); await sayWait("בטל", /ביטלתי: שינוי שם/);
    await sayWait("תבטל את המיוט של הסנר", /Snare כבר לא מושתק/);
    if (await page.evaluate(() => /mute = Off/.test([...document.querySelectorAll(".msg.bot")].pop().innerText))) throw new Error("the already-off card was shown too");
    await sayWait("תוריד את ה-high בקיק", /EQ של Kick, בנד 4/);
    await sayWait("בטל", /ביטלתי/);
    await sayWait("תשנה את השמות של Kick ל-Kick1 ואת Snare ל-Snare1", /Snare → Snare1/);
    await until(`T("Kick1") && T("Snare1")`);
    await sayWait("תשנה את השמות של Kick1 ל-Kick ואת Snare1 ל-Snare", /Snare1 → Snare/);
    await until(`T("Kick") && T("Snare")`);
    await sayWait("תבחר את הסנר", /Snare: select = On/);
  });
  await check("live batch I: disarm phrasings never start recording, all channels except one, all faders reset, volume and parameter questions, an effect taken off, a send level with a trailing minus, a loop over bars, channel phase guided", async () => {
    const T = (n) => page.evaluate((x) => window.__mcu.byName(x), n);
    await sayWait("תעשה arm להקלטה לסנר", /Snare: rec = On/);
    await sayWait("תבטל את ה-arm של הסנר", /Snare: rec = Off/);
    await sayWait("תעשה arm להקלטה לסנר", /Snare: rec = On/);
    await sayWait("תכבה את ההקלטה בסנר", /Snare: rec = Off/);
    if (await page.evaluate(() => window.__mcu.S.recording)) throw new Error("recording started");
    await sayWait("מה הווליום של הסנר?", /Snare: ≈-?\d/);
    const kick0 = (await T("Kick")).fader;
    await sayWait("תוריד את כל הערוצים ב-2 דציבל חוץ מהקיק", /Snare: .* → ≈/);
    if ((await T("Kick")).fader !== kick0) throw new Error("the Kick changed");
    await sayWait("תאפס את כל הפיידרים", /Kick: .* → ≈0\.0 dB/);
    await sayWait("תחזיר את כל הערוצים ל-0 דציבל", /Snare: .* → ≈0\.0 dB/);
    await sayWait("תוסיף קומפרסור לסנר", /Compressor/);
    await sayWait("מה ה-attack של הקומפרסור בסנר?", /Attack ב-Compressor של Snare: /);
    await sayWait("תוסיף דיליי לסנר", /StereoDelay/);
    await sayWait("תוריד את הדיליי מהסנר", /הסרתי את StereoDelay/);
    await sayWait("תסיר את הקומפרסור מהסנר", /הסרתי את Compressor/);
    await sayWait("תפעיל לופ מתיבה 1 עד תיבה 5", /הלופ עכשיו מתיבה 1 עד סוף תיבה 5/);
    { const S = await page.evaluate(() => ({ l: window.__mcu.S.leftLoc, r: window.__mcu.S.rightLoc, c: window.__mcu.S.cycle }));
      if (!(Array.isArray(S.l) && S.l[0] === 1 && Array.isArray(S.r) && S.r[0] === 6 && S.c)) throw new Error("locators/cycle: " + JSON.stringify(S)); }
    await sayWait("תכבה את הלופ", /כבוי/);
    await sayWait("תהפוך את הפאזה של הסנר", /Phase/);
  });
  await check("live batch J: events by the Edit menu (select all, mute, unmute, glue, copy to a bar), a beat in a cursor move, an ordinal channel, a trailing minus on a level, editors and the MixConsole closed as windows", async () => {
    const runs = () => page.evaluate(() => (window.__mcu.S.menuRuns || []).slice());
    const ran = async (say, path, re) => { const k = (await runs()).length; await sayWait(say, re || /Edit/); if (!(await runs()).slice(k).includes(path)) throw new Error(`"${say}" didn't run ${path}: ${(await runs()).slice(k)}`); };
    await ran("תבחר את כל האירועים", "Edit > Select > All");
    await ran("תשתיק את האירועים הנבחרים", "Edit > Mute");
    await ran("תבטל את ההשתקה של האירועים", "Edit > Unmute");
    await ran("תדביק את החלקים בחזרה", "Edit > Glue");
    await ran("תעתיק את האירועים לתיבה 5", "Edit > Paste", /Paste/);
    if ((await page.evaluate(() => window.__mcu.S.pos || [1]))[0] !== 5) throw new Error("cursor not at bar 5");
    await sayWait("לך לתיבה 2 פעמה 3", /הסמן עבר לתיבה 2 פעמה 3/);
    if ((await page.evaluate(() => window.__mcu.S.pos || [1]))[1] !== 3) throw new Error("not on beat 3");
    await sayWait("לך לתיבה 1", /תיבה 1/);
    await sayWait("תשים את הסנר על 6- דציבל", /Snare: .* → ≈-6\.0 dB/);
    await sayWait("בטל", /ביטלתי/);
    await sayWait("תשנה את השם של הערוץ השביעי ל-Piano", /→ Piano/);
    await sayWait("בטל", /ביטלתי: שינוי שם/);
    await sayWait("תסגור את העורך", /אין עורך פתוח|סגרתי/);
    await sayWait("תפתח את המיקסר", /MixConsole/);
    await sayWait("תסגור את המיקסר", /סגרתי את ה-MixConsole/);
  });
  await check("Channel Settings left on the Strip tab (live, 3a9ec2d: a Noise Gate went on): Copilot switches to Inserts first and never clicks a module", async () => {
    await page.evaluate(() => { window.__mcu.S.csTab = "strip"; window.__mcu.S.gateToggles = 0; });
    await sayWait("תוסיף קומפרסור לסנר", /הוספתי Compressor/);
    const st = await page.evaluate(() => ({ tab: window.__mcu.S.csTab, g: window.__mcu.S.gateToggles }));
    if (st.tab !== "inserts" || st.g) throw new Error("tab/gate: " + JSON.stringify(st));
    await page.evaluate(() => { window.__mcu.S.csTab = "strip"; });
    await sayWait("תסיר את הקומפרסור מהסנר", /הסרתי את Compressor/);
    if (await page.evaluate(() => window.__mcu.S.gateToggles)) throw new Error("a module was clicked");
  });
  await check("live batch K: everyday phrasings (more of a channel, stand out, play from the start, all but the drums, put everything back), channel status, named tracks added one by one, 'ושל' renames, a name with parentheses", async () => {
    const T = (n) => page.evaluate((x) => window.__mcu.byName(x), n);
    const ins0 = await page.evaluate(() => JSON.stringify(window.__mcu.S.tracks.map((t) => t.inserts)));
    await sayWait("מה הטמפו?", /טמפו/);   // a request that changed nothing: "put everything back" stops there
    await sayWait("תן לי קצת יותר סנר", /Snare: .* → ≈/);
    if ((await page.evaluate(() => JSON.stringify(window.__mcu.S.tracks.map((t) => t.inserts)))) !== ins0) throw new Error("an insert was added");
    await sayWait("תעשה שהקיק יבלוט יותר", /Kick: .* → ≈/);
    await sayWait("תחזיר הכל כמו שהיה", /להחזיר 2 פעולות/);
    await page.locator(".msg.bot button", { hasText: "להחזיר" }).last().click();
    await sayWait("מה הטמפו?", /טמפו/);
    await sayWait("תשתיק לי את הכל חוץ מהתופים", /mute = On/);
    if ((await T("Kick")).mute || (await T("Snare")).mute || !(await T("Bass")).mute) throw new Error("drums muted or Bass not");
    await sayWait("תבטל את כל המיוטים", /ביטלתי את כל ההשתקות/);
    await sayWait("תנגן מההתחלה", /ניגון/); await sayWait("עצור", /עצרתי/);
    await sayWait("מה המצב של הערוצים?", /Kick: ≈/);
    await sayWait("תוסיף 2 ערוצי אודיו בשמות Gtr, Keys", /נוצר ערוץ Keys/);
    if (!(await T("Gtr")) || !(await T("Keys"))) throw new Error("named tracks missing");
    await sayWait("תשנה את השם של Gtr ל-Gtr1 ושל Keys ל-Keys1", /Keys → Keys1/);
    if (!(await T("Gtr1"))) throw new Error("Gtr not renamed");
    await sayWait("תשנה את השם של Keys1 ל-Keys (D)", /Keys \(D\)/);
    await sayWait("תמחק את הערוץ Keys (D)", /למחוק את Keys \(D\)\?/);
    await page.locator(".msg.bot button", { hasText: "ביטול" }).last().click();
    await sayWait("תוריד את הווילוסיטי של התווים ב-10", /Velocity/);
  });
  await check("live batch L: the pre-count never records, monitor is a guide, solo off with no channel, 'דריכה' disarms, a channel moved 'a bit left' is its pan, put everything back really undoes, mute under a solo is said, tone words are a said EQ move, a synth track's volume question, a reverb send, deleting a short name that reads as a plug-in", async () => {
    const T = (n) => page.evaluate((x) => window.__mcu.byName(x), n);
    await sayWait("מה הטמפו?", /טמפו/);
    await sayWait("תפעיל ספירה לפני הקלטה", /Precount/);
    await sayWait("תכבה את הספירה", /Precount/);
    if (await page.evaluate(() => window.__mcu.S.recordPresses || 0)) throw new Error("record was pressed");
    await sayWait("תדליק מוניטור על הבס", /Monitor/);
    await sayWait("סולו לסנר", /Snare: solo = On/);
    await sayWait("תשתיק את הקיק", /ערוץ בסולו[\s\S]*לא שיניתי כלום/);
    if ((await T("Kick")).mute) throw new Error("Kick muted under a solo");
    await sayWait("תבטל את הסולו", /ביטלתי את כל הסולו/);
    if ((await T("Snare")).solo) throw new Error("Snare still soloed");
    await sayWait("תחמש את הסנר", /Snare: rec = On/);
    await sayWait("תוריד את הדריכה מהסנר", /Snare: rec = Off/);
    await sayWait("תזיז את הקיק קצת שמאלה", /Kick: Pan מרכז → שמאלה 20/);
    await sayWait("תחזיר את הפאן של הקיק למרכז", /Kick: Pan/);
    await sayWait("מה הטמפו?", /טמפו/);   // a boundary: "put everything back" stops at a request that changed nothing
    const f0 = (await T("Hats")).fader, c0 = (await T("Clap")).fader;
    await sayWait("תגביר את ההיי האטס ב-2", /Hats: .* → ≈/);
    await sayWait("תנמיך את הקלאפ ב-3", /Clap: .* → ≈/);
    await sayWait("תחזיר הכל כמו שהיה", /להחזיר 2 פעולות/);
    await page.locator(".msg.bot button", { hasText: "להחזיר" }).last().click();
    await page.waitForFunction((a) => window.__mcu.byName("Hats").fader === a[0] && window.__mcu.byName("Clap").fader === a[1], [f0, c0], { timeout: 30000 }).catch(async () => { throw new Error(`not put back: Hats ${(await T("Hats")).fader}/${f0}, Clap ${(await T("Clap")).fader}/${c0}`); });
    await sayWait("תן לסנר צליל יותר חם", /250 Hz|252 Hz/);
    await sayWait("בטל", /ביטלתי/);
    await sayWait("מה הווליום של ה-TB-303 01?", /TB-30.*dB/);
    await sayWait("Add a reverb send to the clap", /Clap נשלח אל FX/);
    await sayWait("בטל", /ביטלתי/);
    await sayWait("תוסיף ערוץ אודיו בשם Gtr", /נוצר ערוץ Gtr/);
    await sayWait("תמחק את הערוץ Gtr", /למחוק את Gtr\?/);
    await page.locator(".msg.bot button", { hasText: "מחיקה" }).last().click();
    await page.waitForFunction(() => !window.__mcu.byName("Gtr"), null, { timeout: 30000 });
  });
  await check("batch M ahead: 'what is on the Kick' lists its inserts, 'lower the reverb' is the reverb FX channel's fader, a vague 'fix the sound' changes nothing and says what to ask", async () => {
    await sayWait("מה יש על הקיק?", /Kick:[\s\S]*ווליום: [\s\S]*אפקטים: /);
    const f0 = await page.evaluate(() => window.__mcu.S.tracks.find((t) => t.type === "fx" && /RoomWorks/.test(t.name)).fader);
    await sayWait("תוריד את הריוורב ב-3 דציבל", /FX ?1-R.*→ ≈/);
    if ((await page.evaluate(() => window.__mcu.S.tracks.find((t) => t.type === "fx" && /RoomWorks/.test(t.name)).fader)) >= f0) throw new Error("the reverb channel's fader didn't go down");
    await sayWait("בטל", /ביטלתי/);
    await sayWait("תסדר לי את הסאונד של הקיק", /רחב מדי/);
    { const k = (await page.evaluate(() => (window.__mcu.S.menuRuns || []).length));
      await sayWait("תצבע את הקיק באדום", /Track Color/);
      if ((await page.evaluate(() => (window.__mcu.S.menuRuns || []).length)) !== k) throw new Error("a menu item ran for a track color"); }
  });
  await check("live batch N: compound requests split (English and Hebrew), a bare negative send level, 'אנדו', the pan question reads only, 'open the synth' opens the one there, the drums as a group, a Group for the drums with routing, record says what is armed", async () => {
    const T = (n) => page.evaluate((x) => window.__mcu.byName(x), n);
    await sayWait("mute the snare and solo the kick", /Kick: solo = On/);
    if (!(await T("Snare")).mute || !(await T("Kick")).solo) throw new Error("not both: " + JSON.stringify([(await T("Snare")).mute, (await T("Kick")).solo]));
    await sayWait("בטל", /ביטלתי/);
    await until(`!T("Kick").solo && !T("Snare").mute`);
    await sayWait("תשתיק את הסנר ותעשה סולו לקיק", /Kick: solo = On/);
    if (!(await T("Snare")).mute) throw new Error("the snare wasn't muted");
    await sayWait("בטל", /ביטלתי/);
    await until(`!T("Kick").solo && !T("Snare").mute`);
    await sayWait("תשלח את הסנר לריוורב ב-10-", /-10\.00/);
    await sayWait("בטל", /ביטלתי/);
    await sayWait("תשתיק את הקיק", /Kick: mute = On/);
    await sayWait("תעשה אנדו", /ביטלתי/);
    await until(`!T("Kick").mute`);
    { const p0 = (await T("Hats")).pan; await sayWait("מה הפאן של ההיי האטס?", /הפאן של Hats: /); if ((await T("Hats")).pan !== p0) throw new Error("the pan question moved the pan"); }
    { const n = await page.evaluate(() => window.__mcu.S.tracks.length), k = await page.locator(".msg.bot").count();
      await say("תפתח את הסינת");
      await page.waitForFunction((m) => [...document.querySelectorAll(".msg.bot")].slice(m).some((x) => /החלון של .* פתוח|כמה סינתים/.test(x.textContent)), k, { timeout: 30000 });
      if (await page.evaluate((m) => [...document.querySelectorAll(".msg.bot")].slice(m).some((x) => /כמה סינתים/.test(x.textContent)), k)) {
        await page.locator(".msg.bot button", { hasText: "TB-30" }).last().click();
        await page.waitForFunction((m) => [...document.querySelectorAll(".msg.bot")].slice(m).some((x) => /החלון של TB-303 .* פתוח/.test(x.textContent)), k, { timeout: 30000 });
      }
      if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n) throw new Error("a track was added");
      await sayWait("תסגור אותו", /סגרתי את החלון של TB-303/); }
    await sayWait("תעשה סולו לתופים", /Snare: solo = On/);
    for (const x of ["Kick", "Snare", "Hats", "Clap"]) if (!(await T(x)).solo) throw new Error(x + " not soloed");
    await sayWait("תבטל את הסולו", /ביטלתי את כל הסולואים/);
    await until(`!S.tracks.some((t) => t.solo)`);
    { const n = await page.evaluate(() => window.__mcu.S.tracks.length);
      await sayWait("תעשה ערוץ קבוצה לתופים", /ניתבתי ל-Drums: /, 60000);
      for (const x of ["Kick", "Snare", "Hats"]) if ((await T(x)).out !== "Drums") throw new Error(x + " goes to " + (await T(x)).out);
      // the dialog keeps the last Configuration, Mono after a mono audio track (live batch R7/M1): set to Stereo
      if ((await T("Drums")).config !== "Stereo") throw new Error("the group is " + (await T("Drums")).config);
      if (await page.locator(".msg.bot", { hasText: "ייתכן שערוץ הקבוצה" }).count()) throw new Error("said the group may be mono");
      await sayWait("בטל", /ביטלתי: ערוץ קבוצה Drums/, 60000);
      await until(`S.tracks.length === ${n} && !S.tracks.some((t) => t.out === "Drums")`, 40000); }
    { const r0 = await page.evaluate(() => window.__mcu.S.recordPresses || 0);
      await sayWait("תקליט", /להתחיל הקלטה\?/);
      await page.locator(".msg.bot button", { hasText: "ביטול" }).last().click();
      await sayWait("מה הטמפו?", /הטמפו/);
      if ((await page.evaluate(() => window.__mcu.S.recordPresses || 0)) !== r0) throw new Error("record was pressed"); }
  });
  await check("live batch O: which channels are muted (read only), a mono request answered, the EQ of a channel is its Channel Settings (no plug-in added) and 'it' is that window, a limiter off 'the master', pan said in words, the cursor back after a loop, both locators at a bar", async () => {
    const T = (n) => page.evaluate((x) => window.__mcu.byName(x), n);
    await sayWait("תשתיק את ההיי האטס", /Hats: mute = On/);
    await sayWait("איזה ערוצים מושתקים?", /מושתקים: Hats/);
    await sayWait("what is muted?", /מושתקים: Hats/);
    await sayWait("תבטל את המיוט של ההיי האטס", /Hats: mute = Off/);
    await sayWait("תעשה את הבס מונו", /Stereo Dual Panner/);
    // the Clap: a full run has a copy of the Bass, and "הבס" then asks which
    { const ins0 = JSON.stringify((await T("Clap")).inserts);
      await sayWait("תפתח את האקולייזר של הקלאפ", /פתחתי את Channel Settings של Clap/);
      if (JSON.stringify((await T("Clap")).inserts) !== ins0) throw new Error("a plug-in was added: " + JSON.stringify((await T("Clap")).inserts));
      await sayWait("תסגור אותו", /סגרתי את Channel Settings של Clap/);
      await sayWait("תסגור אותו", /לא ברור לי איזה חלון לסגור/); }
    await sayWait("תשים לימיטר על המאסטר", /Brickwall Limiter/);
    await sayWait("תוריד את הלימיטר מהמאסטר", /הסרתי את Brickwall Limiter/);
    if ((await page.evaluate(() => window.__mcu.S.master)).includes("Brickwall Limiter")) throw new Error("the limiter is still on the master");
    await sayWait("תזיז את הסנר 10 ימינה", /Snare: Pan מרכז → ימינה 10/);
    await sayWait("תחזיר את הפאן של הסנר למרכז", /→ מרכז/);
    await sayWait("תזיז את הסמן לתיבה 3", /תיבה 3/);
    await sayWait("תעשה לופ מתיבה 5 עד 9", /הסמן חזר ל-3\.1\.1\.0/);
    if ((await page.evaluate(() => window.__mcu.S.pos))[0] !== 3) throw new Error("the cursor isn't back at bar 3");
    await sayWait("תכבה את הלופ", /כבוי/);
    await sayWait("תשים את שני הלוקייטורים בתיבה 1", /שני הלוקייטורים עכשיו בתחילת תיבה 1/);
    { const S = await page.evaluate(() => ({ l: window.__mcu.S.leftLoc, r: window.__mcu.S.rightLoc }));
      if (!(S.l && S.l[0] === 1 && S.r && S.r[0] === 1)) throw new Error("locators: " + JSON.stringify(S)); }
    await sayWait("תזיז את הסמן לתיבה 1", /תיבה 1/);
  });
  await check("live batch P: a swap is answered with nothing changed, a channel at -inf is left out of a relative change, 'the EQ of' a missing channel asks which (no FX channel), which channel is selected, the pan back to centre, a loop says one line", async () => {
    const T = (n) => page.evaluate((x) => window.__mcu.byName(x), n);
    const faders = () => page.evaluate(() => JSON.stringify(window.__mcu.S.tracks.map((t) => [t.name, t.fader, t.pan, t.inserts])));
    { const f0 = await faders(), n0 = await page.evaluate(() => window.__mcu.S.tracks.length);
      await sayWait("תחליף את הקיק בסנר", /להחליף ערוצים זה בזה אני לא יודע, אז לא שיניתי כלום/);
      await sayWait("swap the kick with the snare", /להחליף ערוצים זה בזה אני לא יודע/);
      await sayWait("תחליף את הרוורב בדיליי על הבס", /להחליף אפקט באפקט אחר אני עוד לא עושה/);
      await sayWait("תפתח את האקולייזר של הכינור", /על איזה ערוץ/);
      await page.locator(".msg.bot button", { hasText: "ביטול" }).last().click();
      await sayWait("תפתח את הרוורב של הכינור", /על איזה ערוץ/);
      await page.locator(".msg.bot button", { hasText: "ביטול" }).last().click();
      if ((await faders()) !== f0) throw new Error("a fader, pan or insert changed");
      if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n0) throw new Error("a channel was added"); }
    await sayWait("תבחר את ערוץ הסנר", /Snare: select = On/);
    await sayWait("איזה ערוץ נבחר?", /נבחר: Snare/);
    await sayWait("which track is selected?", /נבחר: Snare/);
    { const f0 = (await T("Clap")).fader, b0 = (await T("Hats")).fader;
      await page.evaluate(() => { window.__mcu.byName("Clap").fader = 0; window.__mcu.feedback(true); });
      try {
        await sayWait("תוריד את ההיי האטס והקלאפ ב-3", /Clap על ‎-∞[\s\S]*לא הנמכתי/);
        if ((await T("Clap")).fader !== 0) throw new Error("the Clap at -inf moved: " + (await T("Clap")).fader);
        if (!((await T("Hats")).fader < b0)) throw new Error("the Hats didn't go down");
        await sayWait("בטל", /ביטלתי/);
      } finally { await page.evaluate((v) => { window.__mcu.byName("Clap").fader = v; window.__mcu.feedback(true); }, f0); } }
    await sayWait("תזיז את הקיק 20 שמאלה", /Kick: Pan מרכז → שמאלה 20/);
    await sayWait("תחזיר את הקיק למרכז", /Kick: Pan שמאלה 20 → מרכז/);
    await sayWait("תזיז את הקיק 20 שמאלה", /→ שמאלה 20/);
    await sayWait("תשים את הקיק במרכז", /→ מרכז/);
    { const m0 = await page.locator(".msg.bot").count();
      await sayWait("תעשה לופ מתיבה 5 עד 9", /הלופ עכשיו מתיבה 5/);
      const said = await page.evaluate((n) => [...document.querySelectorAll(".msg.bot")].slice(n).map((m) => m.innerText).join(" | "), m0);
      if (/הסמן עבר/.test(said)) throw new Error("cursor lines on the way: " + said);
      await sayWait("תכבה את הלופ", /כבוי/); }
  });
  await check("live batch T: 'open <channel>' opens that channel (no synth or effect guessed, a name Mackie cut without its space too), 'make it louder' raises, 'how many muted' counts, the selected channel's number counts from 1", async () => {
    const T = (n) => page.evaluate((x) => window.__mcu.byName(x), n);
    const n0 = await page.evaluate(() => window.__mcu.S.tracks.length);
    await sayWait("תפתח את הקיק", /פתחתי את Channel Settings של Kick \(ערוץ 1\)/);
    await sayWait("תסגור אותו", /סגרתי את Channel Settings של Kick/);
    await page.evaluate(() => { window.__mcu.S.tracks.push(window.__mcu.mk("HSSE Main", "audio")); window.__mcu.feedback(true); });
    try {
      await sayWait("אילו ערוצים יש בפרויקט?", /HSSEMa/);
      await sayWait("תפתח את HSSE Main", /פתחתי את Channel Settings של HSSE Main/);
      await sayWait("תסגור אותו", /סגרתי את Channel Settings/);
      await sayWait("תשתיק את HSSE Main", /HSSEMa: mute = On/);
      await sayWait("כמה ערוצים מושתקים?", /ערוץ אחד מושתק: HSSEMa/);
      await sayWait("תבטל מיוט ל-HSSE Main", /HSSEMa: mute = Off/);
    } finally {
      await page.evaluate(() => { const S = window.__mcu.S; const i = S.tracks.findIndex((t) => t.name === "HSSE Main"); if (i >= 0) S.tracks.splice(i, 1); window.__mcu.feedback(true); });
      await sayWait("אילו ערוצים יש בפרויקט?", /Kick/);
    }
    if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n0) throw new Error("a track was added");
    { const f0 = (await T("Snare")).fader;
      await sayWait("תעשה את הסנר יותר חזק", /Snare: .*→/);
      if (!((await T("Snare")).fader > f0)) throw new Error("the Snare didn't go up");
      await sayWait("בטל", /ביטלתי/); }
    await sayWait("תבחר את ערוץ הסנר", /Snare: select = On/);
    { const k = await page.evaluate(() => window.__copilot.P.channels.findIndex((c) => c.title === "Snare") + 1);
      await sayWait("איזה ערוץ נבחר?", new RegExp(`נבחר: Snare \\(ערוץ ${k}\\)`)); }
  });
  await check("live batch W: a cut below a frequency is a filter (never Split at Cursor), Stereo Out's window keeps the channel list and 'close it' brings the channels back, 'open the HALion' opens the one there, all volumes, 'how many tracks are muted?'", async () => {
    const n0 = await page.evaluate(() => window.__mcu.S.tracks.length);
    const splits = () => page.evaluate(() => (window.__mcu.S.menuRuns || []).filter((x) => /Split/i.test(x)).length);
    { const s0 = await splits();
      // the Kick: a full run has a copy of the Bass, and "בבס" then asks which
      await sayWait("תחתוך מתחת ל-200 הרץ בקיק", /(Low Cut|פילטר|EQ)/);
      const r = await page.evaluate(() => [...document.querySelectorAll(".msg.bot")].pop().textContent);
      if (/Split/i.test(r)) throw new Error("a frequency cut went to Split: " + r);
      if ((await splits()) !== s0) throw new Error("Split at Cursor was run"); }
    await sayWait("תסגור אותו", /סגרתי|כבר סגור/);
    await sayWait("תפתח את המאסטר", /פתחתי את Channel Settings של Stereo Out/);
    await sayWait("אילו ערוצים יש בפרויקט?", /Kick[\s\S]*Snare/);
    await sayWait("תסגור אותו", /סגרתי את Channel Settings של Stereo Out/);
    if ((await page.evaluate(() => window.__mcu.S.view)) !== "all") throw new Error("the strips stayed on the I/O busses");
    await sayWait("תפתח את המאסטר", /פתחתי את Channel Settings של Stereo Out/);
    { const m0 = await page.evaluate(() => window.__mcu.S.io[1].fader), b0 = (await page.evaluate(() => window.__mcu.byName("Kick"))).fader;
      await sayWait("תוריד את הקיק ב-2", /Kick: .*→/);
      if ((await page.evaluate(() => window.__mcu.windows().filter((w) => /^Channel Settings/.test(w)))).length) throw new Error("a Channel Settings window was left open (it follows the selection)");
      if ((await page.evaluate(() => window.__mcu.S.io[1].fader)) !== m0) throw new Error("Stereo Out's fader moved");
      if (!((await page.evaluate(() => window.__mcu.byName("Kick"))).fader < b0)) throw new Error("the Kick didn't go down");
      await sayWait("בטל", /ביטלתי/); }
    await sayWait("תפתח את הקיק", /פתחתי את Channel Settings של Kick/);
    await sayWait("תבחר את ערוץ הסנר", /Snare: select = On/);
    await sayWait("תסגור אותו", /סגרתי את Channel Settings\. ב-Cubase החלון עבר בינתיים לערוץ Snare/);
    if ((await page.evaluate(() => window.__mcu.windows().filter((w) => /^Channel Settings/.test(w)))).length) throw new Error("Channel Settings left open");
    await page.evaluate(() => { window.__mcu.S.tracks.push(window.__mcu.mk("HALion Sonic SE 01", "instrument", { instrument: "HALion Sonic SE" })); window.__mcu.S.tracks.find((t) => t.name === "Hats").mute = true; window.__mcu.feedback(true); });
    try {
      await sayWait("אילו ערוצים יש בפרויקט?", /HALi01/);
      const n1 = await page.evaluate(() => window.__mcu.S.tracks.length);
      await sayWait("תפתח את HALion", /לא הוספתי ערוץ חדש/);
      if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n1) throw new Error("'open the HALion' added a track");
      await sayWait("תסגור אותו", /סגרתי את החלון של HALion/);
      await sayWait("how many tracks are muted?", /ערוץ אחד מושתק: Hats/);
      await sayWait("מה הווליום של כל הערוצים?", /הווליום של \d+ הערוצים[\s\S]*Kick[\s\S]*dB/);
    } finally {
      await page.evaluate(() => { const S = window.__mcu.S; S.tracks.find((t) => t.name === "Hats").mute = false; const i = S.tracks.findIndex((t) => t.name === "HALion Sonic SE 01"); if (i >= 0) S.tracks.splice(i, 1); S.editors = S.editors.filter((e) => !/HALion/.test(e)); window.__mcu.feedback(true); });
      await sayWait("אילו ערוצים יש בפרויקט?", /Kick/);
    }
    if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n0) throw new Error("a track was added");
  });
  await check("folders: 'put all the drums in a folder' selects just the drums together and runs Move Selected Tracks to New Folder, undone by Cubase's Undo; when SELECT can't hold several channels nothing is moved", async () => {
    const F = () => page.evaluate(() => (window.__mcu.S.folders || []).length);
    const f0 = await F();
    await page.evaluate(() => { window.__mcu.S.selectAdds = false; });
    await sayWait("תשים את הקיק והסנר בתיקייה", /לא הצלחתי לסמן ב-Cubase את Kick, Snare יחד \(דרך Mackie Control נבחר ערוץ אחד בכל פעם\), אז לא העברתי כלום/);
    if ((await F()) !== f0) throw new Error("a folder was made with the selection unchecked");
    await page.evaluate(() => { window.__mcu.S.selectAdds = true; });
    try {
      await sayWait("תשים את כל התופים בתיקייה", /העברתי לתיקייה חדשה: Kick, Hats, Snare, Clap/);
      const f = await page.evaluate(() => window.__mcu.S.folders.slice(-1)[0].tracks);
      if (f.includes("Bass") || !f.includes("Kick") || !f.includes("Snare")) throw new Error("folder: " + JSON.stringify(f));
      await sayWait("בטל", /ביטלתי: העברה לתיקייה/);   // say() answers Cubase's-Undo question itself
      if ((await F()) !== f0) throw new Error("the folder wasn't undone");
    } finally { await page.evaluate(() => { window.__mcu.S.selectAdds = false; }); }
  });
  await check("undo through Cubase's own Undo: a track the user added since stops it (it would undo theirs), a duplicate asks first, the locators back to the start, one effect said in the singular", async () => {
    const n0 = await page.evaluate(() => window.__mcu.S.tracks.length);
    await sayWait("תפתח ערוץ אודיו", /נוצר ערוץ/);
    await page.evaluate(() => { window.__mcu.S.tracks.push(window.__mcu.mk("Imported", "midi")); window.__mcu.feedback(true); });
    try {
      await sayWait("בטל", /לא ביטלתי: מאז שהוספתי את הערוץ השתנו הערוצים/);
      if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n0 + 2) throw new Error("Cubase's Undo ran though the channels had changed");
    } finally {
      await page.evaluate((n) => { const S = window.__mcu.S; S.tracks.splice(n); S.undo = S.undo.filter((u) => !(u.type === "add" && S.tracks.indexOf(u.t) < 0)); window.__mcu.feedback(true); }, n0);
      await sayWait("אילו ערוצים יש בפרויקט?", /Kick/);
    }
    { const k = await page.locator(".msg.bot").count();
      await sayWait("תשכפל את ערוץ הסנר", /Duplicate Tracks/);
      await sayWait("בטל", /ביטלתי: Duplicate Tracks/);
      const asked = await page.evaluate((n) => [...document.querySelectorAll(".msg.bot")].slice(n).some((m) => /דרך ה-Undo של Cubase/.test(m.textContent)), k);
      if (!asked) throw new Error("the duplicate's undo didn't ask first");
      if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n0) throw new Error("the copy is still there"); }
    for (const q of ["תחזיר את הלוקייטורים ל-1.1.1.0", "תאפס את הלוקייטורים", "תחזיר את הלוקייטורים להתחלה"]) await sayWait(q, /שני הלוקייטורים עכשיו בתחילת תיבה 1 /);
    await sayWait("תכבה את כל האפקטים ב-FX 1-RoomWorks", /האפקט ב-FX[^:]*כבוי: RoomWorks/);
    await sayWait("בטל", /ביטלתי: RoomWorks כבוי ב-/);
  });
  await check("exploration AA: session words never match a channel (marker, loop, fade, clip), mud is an EQ cut, 'loop bars 17 to 24', a named marker to jump to, 'לואו-קאט', a sidechain question, 'louder than the bass'", async () => {
    const S = () => page.evaluate(() => { const s = window.__mcu.S; return { cyc: !!s.cycle, n: s.tracks.length, f: s.tracks.map((t) => t.fader), m: s.tracks.map((t) => !!t.mute), runs: (s.menuRuns || []).slice() }; });
    const s0 = await S();
    { await sayWait("תמחק את המרקר", /מחיקת מרקר Copilot עוד לא עושה, ולא מחקתי כלום/);
      const btns = await page.evaluate(() => [...[...document.querySelectorAll(".msg.bot")].pop().querySelectorAll("button")].map((b) => b.textContent));
      if (btns.some((b) => /Kick|Snare|Clap|Bass|Hats|Perc/.test(b))) throw new Error("a channel chooser for a marker: " + btns.join(", ")); }
    if ((await S()).n !== s0.n) throw new Error("a channel was deleted");
    // both locators at 1.1.1.0 (reset above): the Cycle isn't switched on around nothing unless asked again (tester AE10)
    await sayWait("תפעיל לופ", /לא הדלקתי את ה-Cycle: שני הלוקייטורים ב-1\.1\.1\.0/);
    if (await page.evaluate(() => !!window.__mcu.S.cycle)) throw new Error("the Cycle went on around nothing");
    { const k = await page.locator(".msg.bot").count();
      await page.locator(".msg.bot button", { hasText: "להדליק בכל זאת" }).last().click();
      await page.waitForFunction((n) => [...document.querySelectorAll(".msg.bot")].slice(n).some((m) => /ה-Cycle \(לופ\): דלוק/.test(m.textContent)), k, { timeout: 15000 }); }
    await sayWait("תמחק את הלופ", /ה-Cycle \(לופ\): כבוי/);
    { await sayWait("תוריד את הפייד מהקליפ", /Remove Fades/);
      const s1 = await S();
      if (s1.runs.slice(-1)[0] !== "Audio > Remove Fades") throw new Error("ran " + s1.runs.slice(-1)[0]);
      if (JSON.stringify(s1.f) !== JSON.stringify(s0.f)) throw new Error("a fader moved for a fade"); }
    await sayWait("תמחק את הקליפ", /מחיקת קליפ אני עוד לא עושה, ולא מחקתי כלום/);
    if ((await S()).n !== s0.n) throw new Error("a channel was deleted for a clip");
    { const c = (await S()).cyc;
      await sayWait("תשתיק את הפרק לופ", /PercLo: mute = On/);
      if ((await S()).cyc !== c) throw new Error("the Cycle changed for 'mute the perc loop'");
      await sayWait("בטל", /ביטלתי: מיוט/); }
    await sayWait("תוריד את הבוץ מהקיק", /EQ של Kick, בנד \d:[\s\S]* → On · \d{3} Hz · -\d/);
    await sayWait("בטל", /ביטלתי: EQ של Kick/);
    await sayWait("loop bars 17 to 24", /לוקייטורים 17\.1\.1\.0 – 25\.1\.1\.0/);
    await sayWait("תחזיר את הלוקייטורים להתחלה", /שני הלוקייטורים עכשיו בתחילת תיבה 1 /);
    const mk0 = await page.evaluate(() => (window.__mcu.S.markers || []).length);
    try {
      await sayWait("תוסיף מרקר בשם דרופ בתיבה 5", /זכרתי אותו: "תקפוץ לדרופ" יעביר את הסמן לתיבה 5/);
      await sayWait("תקפוץ לתיבה 9", /תיבה 9/);
      await sayWait("jump to the drop", /תיבה 5/);
      await sayWait("תקפוץ לברייק", /לא יודע איפה ברייק/);
    } finally { await page.evaluate((k) => { const s = window.__mcu.S; (s.markers || []).splice(k); s.undo = s.undo.filter((u) => u.type !== "marker"); }, mk0); }
    await sayWait("לואו-קאט ב-30 הרץ בקיק", /Low Cut/);
    await sayWait("תסגור אותו", /סגרתי|כבר סגור/);
    await sayWait("איך עושים סייד צ'יין לבס מהקיק?", /סייד-צ'יין עוד לא נעשה לבד/);
    await sayWait("how do I set up a sidechain from the kick?", /סייד-צ'יין עוד לא נעשה לבד/);
    { const k0 = (await page.evaluate(() => window.__mcu.byName("Kick"))).fader;
      await sayWait("תעשה את הקיק קצת יותר חזק מהבס", /Kick: .*→/);
      if (!((await page.evaluate(() => window.__mcu.byName("Kick"))).fader > k0)) throw new Error("the Kick didn't go up");
      await sayWait("בטל", /ביטלתי: שינוי ווליום/); }
    const s9 = await S();
    if (s9.cyc !== s0.cyc) await sayWait(s0.cyc ? "תפעיל לופ" : "תכבה את הלופ", /Cycle/);
    if (s9.n !== s0.n || JSON.stringify(s9.m) !== JSON.stringify(s0.m)) throw new Error("channels or mutes changed");
  });
  await check("exploration AA06/AA05/AA12: 'why is there no sound?' checks the project first (Play, a solo, mutes, Stereo Out's fader) with a fix to click, 'what's on the bass' is a short summary (no Mackie display text), a zoom to bars is said", async () => {
    const clickWait = async (label, re, ms = 30000) => { const k = await page.locator(".msg.bot").count();
      await page.locator(".msg.bot button", { hasText: label }).last().click();
      await page.waitForFunction(([n, s]) => [...document.querySelectorAll(".msg.bot")].slice(n).some((m) => new RegExp(s).test(m.textContent)), [k, re.source], { timeout: ms }); };
    const st0 = await page.evaluate(() => { const s = window.__mcu.S; return { play: s.playing, m: s.io[1].fader, hats: s.tracks.find((t) => t.name === "Hats").fader, n: s.tracks.length }; });
    try {
      // Play's light is sent when it changes: on, then off
      await page.evaluate(() => { const s = window.__mcu.S; s.playing = true; window.__mcu.feedback(true); });
      await page.waitForTimeout(300);
      await page.evaluate(() => { const s = window.__mcu.S; s.playing = false; s.tracks.find((t) => t.name === "Hats").solo = true; window.__mcu.feedback(true); });
      await sayWait("למה אין סאונד?", /בדקתי קודם בפרויקט, ומצאתי[\s\S]*Play כבוי[\s\S]*יש סולו על Hats[\s\S]*בדרך החוצה מ-Cubase/);
      await clickWait("לבטל את הסולו", /ביטלתי את כל הסולו/);
      if (await page.evaluate(() => window.__mcu.S.tracks.some((t) => t.solo))) throw new Error("the solo is still on");
      await page.evaluate(() => { const s = window.__mcu.S; s.playing = true; s.tracks.find((t) => t.name === "Kick").mute = true; s.io[1].fader = 0; window.__mcu.feedback(true); });
      await sayWait("אין סאונד", /מושתקים: Kick[\s\S]*Stereo Out למטה/);
      { const t = await page.evaluate(() => [...document.querySelectorAll(".msg.bot")].pop().textContent);
        if (/Play כבוי/.test(t)) throw new Error("Play said off while playing: " + t); }
      await clickWait("להחזיר את ה-Stereo Out ל-0 dB", /Stereo Out/);
      if (!(await page.evaluate(() => window.__mcu.S.io[1].fader)) ) throw new Error("Stereo Out's fader is still down");
      // the unmute button (tester AB05b)
      await sayWait("אין סאונד", /מושתקים: Kick/);
      await clickWait("לבטל את המיוט", /Kick: mute = Off/);
      if (await page.evaluate(() => window.__mcu.S.tracks.find((t) => t.name === "Kick").mute)) throw new Error("the Kick is still muted");
      // a MIDI track's "Off" fader reads -∞ (tester AB05c): a nameless track or "SysEx Data" isn't a reason; an audio channel at -∞ is said, not counted
      await page.evaluate(() => { const s = window.__mcu.S; s.tracks.push(window.__mcu.mk("", "midi"), window.__mcu.mk("SysEx Data", "midi")); s.tracks.slice(-2).forEach((t) => { t.fader = 0; }); window.__mcu.feedback(true); });
      await sayWait("אילו ערוצים יש בפרויקט?", /SysEx/);
      await sayWait("למה אין סאונד?", /בדקתי קודם בפרויקט ולא מצאתי סיבה: Cubase מנגן, אין סולו או מיוט/);
      { const t = await page.evaluate(() => [...document.querySelectorAll(".msg.bot")].pop().textContent);
        if (/-∞/.test(t)) throw new Error("a MIDI track's fader was said: " + t); }
      await page.evaluate(() => { const s = window.__mcu.S; s.tracks.find((t) => t.name === "Hats").fader = 0; window.__mcu.feedback(true); });
      await sayWait("למה אין סאונד?", /לא מצאתי סיבה: Cubase מנגן, אין סולו או מיוט, ואף פיידר אחר[\s\S]*הפיידר למטה לגמרי \(-∞\) ב-Hats\. אם זה ערוץ MIDI/);
    } finally {
      await page.evaluate((o) => { const s = window.__mcu.S; s.playing = o.play; s.io[1].fader = o.m; s.tracks.forEach((t) => { t.solo = false; }); s.tracks.find((t) => t.name === "Kick").mute = false;
        if (s.tracks.find((t) => t.name === "Hats").fader === 0) s.tracks.find((t) => t.name === "Hats").fader = o.hats;
        for (let i = s.tracks.length - 1; i >= 0; i--) if (s.tracks[i].type === "midi" && (s.tracks[i].name === "" || s.tracks[i].name === "SysEx Data") && i >= o.n) s.tracks.splice(i, 1);
        window.__mcu.feedback(true); }, st0);
      await sayWait("אילו ערוצים יש בפרויקט?", /Kick/);
    }
    { const k = await page.locator(".msg.bot").count();
      await sayWait("מה יש על הקיק?", /ווליום: [\s\S]*פאן: [\s\S]*אפקטים: /);
      const t = await page.evaluate((n) => [...document.querySelectorAll(".msg.bot")].slice(n).map((m) => m.textContent).join(" | "), k);
      if (/Page:|No Effect|IFX/.test(t)) throw new Error("the Mackie display's text in the answer: " + t); }
    await sayWait("what's on the snare?", /Snare:[\s\S]*ווליום: /);
    // the selection is put back after the reads (tester AB04)
    await sayWait("תבחר את ערוץ ההאטס", /Hats: select = On/);
    await sayWait("מה יש על הקיק?", /Kick:[\s\S]*אפקטים: /);
    // put back right after the answer
    await page.waitForFunction(() => (window.__mcu.S.tracks.find((t) => t.sel) || {}).name === "Hats", null, { timeout: 15000 })
      .catch(async () => { throw new Error("the selection moved to " + (await page.evaluate(() => (window.__mcu.S.tracks.find((t) => t.sel) || {}).name))); });
    // tester E6: "תכפיל" is duplicate, never a delete offered
    { const n0 = await page.evaluate(() => window.__mcu.S.tracks.length), k = await page.locator(".msg.bot").count();
      await sayWait("תכפיל את הערוץ של הסנר", /Duplicate Tracks/);
      const t = await page.evaluate((n) => [...document.querySelectorAll(".msg.bot")].slice(n).map((m) => m.textContent).join(" | "), k);
      if (/תמחק|למחוק/.test(t)) throw new Error("a delete was offered: " + t);
      if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n0 + 1) throw new Error("no copy was made");
      await sayWait("בטל", /ביטלתי: Duplicate Tracks/);
      if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n0) throw new Error("the copy is still there"); }
    // tester E3: "a little" of a send is a low level, said
    await sayWait("תשלח קצת מהסנר לריוורב", /Level של ה-Send: [\s\S]*"קצת" = -15 dB/, 60000);
    await sayWait("בטל", /ביטלתי/);
    { const n0 = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
      await sayWait("zoom in on bars 1 to 8", /זום לתיבות מסוימות אני עוד לא יודע לעשות, ולא שיניתי את התצוגה/);
      if ((await page.evaluate(() => (window.__mcu.S.menuRuns || []).length)) !== n0) throw new Error("a zoom ran"); }
  });
  await check("batch AC follow-ups: 'the first 8 bars' loop, 'תקרא להאטס HiHat' renames (and its undo leaves a list a select works on), a fade on a named clip asks first, English menu words beside an arrow are isolated", async () => {
    await sayWait("תעשה לופ על 8 התיבות הראשונות", /לוקייטורים 1\.1\.1\.0 – 9\.1\.1\.0/);
    await sayWait("loop the first four bars", /לוקייטורים 1\.1\.1\.0 – 5\.1\.1\.0/);
    await sayWait("תחזיר את הלוקייטורים להתחלה", /שני הלוקייטורים עכשיו בתחילת תיבה 1 /);
    await sayWait("תכבה את הלופ", /Cycle/);
    await sayWait("תקרא להאטס HiHat", /השם שונה: Hats → HiHat/);
    await sayWait("בטל", /ביטלתי: שינוי שם/);
    { const n0 = await page.evaluate(() => window.__mcu.S.tracks.length);
      await sayWait("תשכפל את הסנר", /בוצע: Project ← Duplicate Tracks ב-Snare/);
      await sayWait("בטל", /ביטלתי: Duplicate Tracks/);
      if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n0) throw new Error("the copy is still there"); }
    { const r0 = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
      await sayWait("תעשה פייד אין לקליפ של הטסטטון", /את הקליפ עצמו Copilot לא בוחר ב-Cubase[\s\S]*הקליפ שביקשת מסומן והסמן בתוכו\?/);
      const k = await page.locator(".msg.bot").count();
      await page.locator(".msg.bot button", { hasText: /^לא$/ }).last().click();
      await page.waitForFunction((n) => [...document.querySelectorAll(".msg.bot")].slice(n).some((m) => /לא הרצתי כלום/.test(m.textContent)), k, { timeout: 15000 });
      if ((await page.evaluate(() => (window.__mcu.S.menuRuns || []).length)) !== r0) throw new Error("a fade ran unasked"); }
    // "ב-Studio ← Audio Connections ← Outputs": each English part isolated
    await sayWait("איך מגדירים את המקלדת?", /./);
    { const iso = await page.evaluate(() => { const m = [...document.querySelectorAll(".msg.bot")].filter((x) => /←/.test(x.textContent)).pop(); return m ? [...m.querySelectorAll("bdi")].map((x) => x.textContent) : null; });
      if (iso && !iso.some((x) => /^[A-Za-z]/.test(x))) throw new Error("no English part isolated: " + JSON.stringify(iso)); }
  });
  await check("batch AD fixes: a loop 'between bars 5 and 13', each locator at its own bar (and left after right refused), 'where is the cursor?' alone and with the tempo, a question that points back, which markers, the next marker's bar, a named marker forgotten by its undo, closing Channel Settings by name, relative cursor moves, a Hebrew name's heads-up", async () => {
    const st0 = await page.evaluate(() => { const s = window.__mcu.S; return { cyc: !!s.cycle, n: (s.markers || []).length, l: s.leftLoc, r: s.rightLoc }; });
    const newMsgs = async (k) => page.evaluate((n) => [...document.querySelectorAll(".msg.bot")].slice(n).map((m) => m.textContent).join(" ‖ "), k);
    try {
      await sayWait("תשים את הלופ בין תיבה 5 ל-13", /לוקייטורים 5\.1\.1\.0 – 13\.1\.1\.0/);
      await sayWait("תשים לוקייטור שמאלי בתיבה 5 וימני בתיבה 13", /השמאלי בתחילת תיבה 5 \(5\.1\.1\.0\) והימני בתחילת תיבה 13 \(13\.1\.1\.0\)/);
      { const s = await page.evaluate(() => [window.__mcu.S.leftLoc, window.__mcu.S.rightLoc]);
        if (JSON.stringify(s) !== JSON.stringify([[5, 1, 1, 0], [13, 1, 1, 0]])) throw new Error("locators " + JSON.stringify(s)); }
      await sayWait("תשים לוקייטור שמאלי בתיבה 13 וימני בתיבה 5", /צריך להיות לפני הימני/);
      { const s = await page.evaluate(() => [window.__mcu.S.leftLoc, window.__mcu.S.rightLoc]);
        if (JSON.stringify(s) !== JSON.stringify([[5, 1, 1, 0], [13, 1, 1, 0]])) throw new Error("a refused request moved the locators " + JSON.stringify(s)); }
      await sayWait("תחזיר את הלוקייטורים להתחלה", /שני הלוקייטורים עכשיו בתחילת תיבה 1 /);
      // relative moves (tester AD Y7): from the position read now, clamped at bar 1; a clip's move moves nothing
      await sayWait("תקפוץ לתיבה 9", /תיבה 9/);
      await sayWait("תזיז את הסמן שתי תיבות אחורה", /הסמן עבר לתיבה 7 \(7\.1\.1\.0\)/);
      await sayWait("תקפוץ תיבה קדימה", /הסמן עבר לתיבה 8 /);
      await sayWait("go back 4 bars", /הסמן עבר לתיבה 4 /);
      await sayWait("תזיז את הקליפ שתי תיבות קדימה", /לא שיניתי כלום/);
      if ((await page.evaluate(() => (window.__mcu.S.pos || [])[0])) !== 4) throw new Error("a clip's move moved the cursor");
      await sayWait("תחזור עשר תיבות אחורה", /הסמן עבר לתיבה 1 /);
      await sayWait("תחזור תיבה אחורה", /הסמן כבר בתיבה 1, ואין תיבות לפניה/);
      await sayWait("תקפוץ לתיבה 2", /תיבה 2/);
      await sayWait("where is the cursor?", /הסמן בתחילת תיבה 2 \(2\.1\.1\.0\)/);
      { const k = await page.locator(".msg.bot").count();
        await sayWait("איפה הסמן עכשיו ומה הטמפו?", /הטמפו עכשיו/);
        if (!/הסמן בתחילת תיבה 2/.test(await newMsgs(k))) throw new Error("the cursor part was dropped: " + (await newMsgs(k))); }
      { const k = await page.locator(".msg.bot").count();
        await sayWait("מה הווליום של הסנר ומה הפאן שלו?", /הפאן של Snare/);
        if (!/Snare: ≈?-?[\d.]+ dB|Snare: -∞/.test(await newMsgs(k))) throw new Error("the volume part was dropped: " + (await newMsgs(k))); }
      await sayWait("אילו מרקרים יש?", /(המרקרים שהוספתי עם שם|את רשימת המרקרים Copilot לא קורא)[\s\S]*Project ← Markers/);
      { const k = await page.locator(".msg.bot").count();
        await page.locator(".msg.bot button", { hasText: "לא צריך" }).last().click();
        await page.waitForFunction((n) => [...document.querySelectorAll(".msg.bot")].slice(n).some((m) => /בסדר/.test(m.textContent)), k, { timeout: 15000 }); }
      await sayWait("תוסיף מרקר בשם ורס בתיבה 3", /זכרתי אותו: "תקפוץ לורס" יעביר את הסמן לתיבה 3/);
      await sayWait("תקפוץ לתיבה 2", /תיבה 2/);
      await sayWait("תקפוץ למרקר הבא", /עברתי למרקר הבא: הסמן בתחילת תיבה 3 \(3\.1\.1\.0\)\. זה המרקר ורס/);
      await sayWait("אילו מרקרים יש?", /המרקרים שהוספתי עם שם:[\s\S]*ורס \(תיבה 3\)/);
      { const k = await page.locator(".msg.bot").count();
        await page.locator(".msg.bot button", { hasText: "לא צריך" }).last().click();
        await page.waitForFunction((n) => [...document.querySelectorAll(".msg.bot")].slice(n).some((m) => /בסדר/.test(m.textContent)), k, { timeout: 15000 }); }
      // "בטל" until the marker's add is undone (a cursor move may be the last step before it)
      for (let i = 0; i < 3 && (await page.evaluate(() => Object.values(window.__copilot.P.markerNames).some((x) => x.name === "ורס"))); i++) await sayWait("בטל", /ביטלתי/);
      if ((await page.evaluate(() => (window.__mcu.S.markers || []).length)) !== st0.n) throw new Error("the marker's undo left it in Cubase");
      await sayWait("תקפוץ לורס", /לא יודע איפה ורס/);
      await sayWait("תפתח את הגדרות הערוץ של הבס", /פתחתי את Channel Settings של Bass/);
      await sayWait("תסגור את ה-Channel Settings", /סגרתי את Channel Settings של Bass/);
      await sayWait("תסגור את ה-Channel Settings", /אין חלון Channel Settings פתוח/);
      // a Hebrew name: Cubase 11 draws it reversed (tester AD Y5)
      await sayWait("תשנה את השם של ערוץ 3 לבדיקה", /השם שונה: [\s\S]*→ בדיקה\. ב-Cubase 11 שם בעברית מוצג באותיות הפוכות/);
      await sayWait("בטל", /ביטלתי: שינוי שם/);
    } finally {
      await page.evaluate((st) => { const s = window.__mcu.S; (s.markers || []).splice(st.n); s.undo = s.undo.filter((u) => u.type !== "marker"); s.leftLoc = st.l; s.rightLoc = st.r; s.pos = [1, 1, 1, 0]; }, st0);
      if ((await page.evaluate(() => !!window.__mcu.S.cycle)) !== st0.cyc) await sayWait(st0.cyc ? "תפעיל לופ" : "תכבה את הלופ", /Cycle/);
    }
  });
  await check("batch AE fixes: a loop on a named part asks its length, the loop moved by bars (no pan), back to the loop's start, play from a part (an unknown one plays nothing), 'jump there and play', the next 4 bars, the tempo doubled, the song's length, next marker past the last wraps, previous reaches the start, an arrow message isolates 'Cubase', no locating while it plays", async () => {
    const st0 = await page.evaluate(() => { const s = window.__mcu.S; const st = { cyc: !!s.cycle, mk: s.markers, l: s.leftLoc, r: s.rightLoc, pos: (s.pos || [1, 1, 1, 0]).slice(), bpm: s.tempo }; s.markers = []; return st; });
    const clickWait = async (label, re) => { const k = await page.locator(".msg.bot").count();
      await page.locator(".msg.bot button", { hasText: label }).last().click();
      await page.waitForFunction(([n, src]) => [...document.querySelectorAll(".msg.bot")].slice(n).some((m) => new RegExp(src).test(m.textContent)), [k, re.source], { timeout: 30000 }); };
    const pans0 = await page.evaluate(() => window.__mcu.S.tracks.map((t) => t.pan));
    try {
      await sayWait("תוסיף מרקר בשם פזמון בתיבה 17", /זכרתי אותו: "תקפוץ לפזמון"/);
      await sayWait("תעשה לופ על הפזמון", /פזמון מתחיל בתיבה 17\. על כמה תיבות לעשות לופ\?/);
      await clickWait("8 תיבות", /לוקייטורים 17\.1\.1\.0 – 25\.1\.1\.0/);
      await sayWait("תזיז את הלופ 4 תיבות קדימה", /הזזתי את הלופ 4 תיבות קדימה\. הלוקייטורים: השמאלי בתחילת תיבה 21 \(21\.1\.1\.0\) והימני בתחילת תיבה 29/);
      { const s = await page.evaluate(() => [window.__mcu.S.leftLoc, window.__mcu.S.rightLoc, window.__mcu.S.tracks.map((t) => t.pan)]);
        if (s[0][0] !== 21 || s[1][0] !== 29) throw new Error("locators " + JSON.stringify(s.slice(0, 2)));
        if (JSON.stringify(s[2]) !== JSON.stringify(pans0)) throw new Error("a pan changed"); }
      await sayWait("תחזור לתחילת הלופ", /תחילת הלופ \(הלוקייטור השמאלי\): תחילת תיבה 21 \(21\.1\.1\.0\)/);
      await sayWait("תנגן מהפזמון", /^ניגון/);
      if (!(await page.evaluate(() => window.__mcu.S.playing && window.__mcu.S.pos[0] === 17))) throw new Error("not playing from bar 17");
      // while it plays nothing locates the cursor to read (the playhead would jump)
      await sayWait("מה אורך השיר?", /את אורך השיר אני מודד כשהניגון עצור/);
      await sayWait("תזיז את הלופ 2 תיבות אחורה", /את הלופ אני מזיז כשהניגון עצור/);
      await sayWait("תעצור", /עצרתי/);
      // (a part no earlier check named: "דרופ" is remembered by the exploration AA check)
      await sayWait("תנגן מהאאוטרו", /לא יודע איפה אאוטרו[\s\S]*לא ניגנתי/);
      if (await page.evaluate(() => window.__mcu.S.playing)) throw new Error("it played from an unknown part");
      await sayWait("תקפוץ לתיבה 3", /תיבה 3/);
      await sayWait("תקפוץ לפזמון ותנגן", /^ניגון/);
      if (!(await page.evaluate(() => window.__mcu.S.playing && window.__mcu.S.pos[0] === 17))) throw new Error("'jump there and play' didn't");
      await sayWait("תעצור", /עצרתי/);
      await sayWait("תקפוץ לתיבה 3", /תיבה 3/);
      { const k = await page.locator(".msg.bot").count();
        await sayWait("תעשה לופ על 4 התיבות הבאות", /לוקייטורים 3\.1\.1\.0 – 7\.1\.1\.0/);
        if (/מחפש בספריית/.test(await page.evaluate((n) => [...document.querySelectorAll(".msg.bot")].slice(n).map((m) => m.textContent).join(" "), k))) throw new Error("a sound-library search"); }
      await sayWait("תכבה את הלופ", /Cycle \(לופ\): כבוי/);
      await sayWait("תכפיל את הטמפו", /הטמפו: 120 → 240 BPM/);
      await sayWait("בטל", /ביטלתי: טמפו/);
      await sayWait("מה אורך השיר?", /הפרויקט נגמר ב-9\.1\.1\.0 \(סוף הקליפ האחרון\): 8 תיבות, בערך 16 שניות ב-120 BPM\. הסמן חזר ל-3\.1\.1\.0/);
      await sayWait("תקפוץ לתיבה 20", /תיבה 20/);
      await sayWait("תקפוץ למרקר הבא", /אין מרקר אחרי תיבה 20, אז Cubase חזר למרקר הראשון: הסמן בתחילת תיבה 17 \(17\.1\.1\.0\), המרקר פזמון/);
      await sayWait("תקפוץ למרקר הקודם", /הגעתי לתחילת הפרויקט \(1\.1\.1\.0\): כנראה אין מרקר לפני תיבה 17/);
      await sayWait("אילו מרקרים יש?", /Project ← Markers/);
      { const iso = await page.evaluate(() => [...[...document.querySelectorAll(".msg.bot")].pop().querySelectorAll("bdi")].map((x) => x.textContent));
        if (!iso.includes("Cubase")) throw new Error("'Cubase' not isolated beside the arrow: " + JSON.stringify(iso)); }
      await clickWait("לא צריך", /בסדר/);
    } finally {
      await page.evaluate((st) => { const s = window.__mcu.S; s.markers = st.mk; s.undo = s.undo.filter((u) => u.type !== "marker"); s.leftLoc = st.l; s.rightLoc = st.r; s.pos = st.pos; s.playing = false;
        const P = window.__copilot.P; for (const k of Object.keys(P.markerNames)) if (P.markerNames[k].name === "פזמון") delete P.markerNames[k]; }, st0);
      if ((await page.evaluate(() => !!window.__mcu.S.cycle)) !== st0.cyc) await sayWait(st0.cyc ? "תפעיל לופ" : "תכבה את הלופ", /Cycle/);
    }
  });
  await check("mixing words (self-run on the simulated Cubase): levels against another channel's fader (same, N dB below, quieter/louder than), depth asks before lowering, a mix reset asks and undoes as one, the loudest fader and clipping said honestly (no meters), a plural group is all of it, width changes nothing", async () => {
    const fd = () => page.evaluate(() => Object.fromEntries(window.__mcu.S.tracks.map((t) => [t.name, t.fader])));
    const db = (name) => page.evaluate((n) => { const c = window.__copilot.P.channels.find((x) => x.title === n); return window.__copilot.drv.getVolume(c).then((v) => v.db); }, name);
    const clickWait = async (label, re) => { const k = await page.locator(".msg.bot").count();
      await page.locator(".msg.bot button", { hasText: label }).last().click();
      await page.waitForFunction(([n, src]) => [...document.querySelectorAll(".msg.bot")].slice(n).some((m) => new RegExp(src).test(m.textContent)), [k, re.source], { timeout: 30000 }); };
    const f0 = await fd(), pans0 = await page.evaluate(() => window.__mcu.S.tracks.map((t) => t.pan));
    try {
      await sayWait("מה הכי חזק עכשיו?", /הפיידר הכי גבוה: [\s\S]*את המטרים Copilot לא קורא/);
      await sayWait("יש קליפינג?", /את נוריות הקליפינג ואת המטרים Copilot לא קורא/);
      if (JSON.stringify(await fd()) !== JSON.stringify(f0)) throw new Error("a question moved a fader");
      // the vocal further: asked, then 2 dB down (it used to go up)
      { const v0 = await db("VocalC");
        await sayWait("תעשה את הווקאל יותר רחוק", /להרחיק את VocalC: להנמיך ב-2 dB\?/);
        if ((await db("VocalC")) !== v0) throw new Error("depth moved before the answer");
        await clickWait("להנמיך ב-2 dB", /VocalC: [-\d.]+ → ≈[-\d.]+ dB/);
        if (!((await db("VocalC")) < v0 - 1.5)) throw new Error("the vocal didn't go down");
        await sayWait("בטל", /ביטלתי: שינוי ווליום/); }
      await sayWait("תוריד את הסנר ב-2 דציבל ביחס לקיק", /Kick על [\s\S]*Snare על/);
      { const k = await db("Kick"), sn = await db("Snare"); if (Math.abs(sn - (k - 2)) > 0.6) throw new Error(`snare ${sn} vs kick ${k}`); }
      await sayWait("בטל", /ביטלתי: שינוי ווליום/);
      await sayWait("תשים את הקלאפ 4 דציבל מתחת לסנר", /Clap על/);
      { const c = await db("Clap"), sn = await db("Snare"); if (Math.abs(c - (sn - 4)) > 0.6) throw new Error(`clap ${c} vs snare ${sn}`); }
      await sayWait("בטל", /ביטלתי: שינוי ווליום/);
      await sayWait("תעשה את ההאטס שקטים יותר מהסנר", /Hats על [\s\S]*3 dB מתחתיו/);
      { const h = await db("Hats"), sn = await db("Snare"); if (!(h < sn - 2.4)) throw new Error(`hats ${h} vs snare ${sn}`); }
      await sayWait("make the hats quieter than the snare", /כבר נמוך מ-Snare/);
      await sayWait("בטל", /ביטלתי: שינוי ווליום/);
      // equal: asked which way, then the other matched
      // Clap, not Bass: earlier checks leave a "Bass (D)" duplicate, so "הבס" fairly asks which one
      await sayWait("תוריד את הקלאפ ב-4", /Clap: /);
      await sayWait("תעשה את הקיק והקלאפ באותה עוצמה", /לאיזה גובה להשוות\?/);
      await clickWait("Clap כמו Kick", /Clap: [-\d.]+ → ≈/);
      { const k = await db("Kick"), bs = await db("Clap"); if (Math.abs(k - bs) > 0.6) throw new Error(`kick ${k} clap ${bs}`); }
      await sayWait("בטל", /ביטלתי: שינוי ווליום/); await sayWait("בטל", /ביטלתי: שינוי ווליום/);
      // the drums as a group
      { const before = await fd();
        await sayWait("תעשה את התופים יותר חזקים", /Kick: [\s\S]*Snare: /);
        const after = await fd(); if (!["Kick", "Snare", "Clap", "Hats"].every((n) => after[n] > before[n])) throw new Error("not every drum went up");
        await sayWait("בטל", /ביטלתי: שינוי ווליום/); }
      await sayWait("תעשה את הסינת יותר רחב", /רוחב סטריאו[\s\S]*לא שיניתי/);
      // the reset: asked (danger), every fader at 0 dB and pan centred, one undo
      await page.evaluate(() => { window.__mcu.S.tracks.find((t) => t.name === "Hats").pan = -20; });
      await sayWait("תאפס את המיקס", /לאפס את המיקס\? כל הפיידרים ל-0 dB וכל הפאנים למרכז/);
      if (JSON.stringify(await fd()) !== JSON.stringify(f0)) throw new Error("the reset moved before the answer");
      await clickWait("לאפס", /Pan/);
      { const v = await db("Kick"); if (Math.abs(v) > 0.3) throw new Error("kick not at 0 dB: " + v); }
      await sayWait("בטל", /ביטלתי: איפוס המיקס/);
      if (JSON.stringify(await fd()) !== JSON.stringify(f0)) throw new Error("the reset's undo left faders moved: " + JSON.stringify(await fd()));
    } finally {
      await page.evaluate(([f, p]) => { window.__mcu.S.tracks.forEach((t, i) => { if (f[t.name] != null) t.fader = f[t.name]; t.pan = p[i]; }); window.__mcu.feedback(true); }, [f0, pans0]);
    }
  });
  await check("play the loop (self-run: it switched the Cycle off and played nothing): from the left locator with the Cycle on, so Cubase never plays the run-in before L (live run 62); an empty loop is said and nothing plays; while playing it jumps to L", async () => {
    const st = () => page.evaluate(() => { const S = window.__mcu.S; return { playing: S.playing, cycle: S.cycle, from: S.playFrom, runIn: S.cycleRunIn, L: S.leftLoc, R: S.rightLoc, pos: S.pos }; });
    const s0 = await page.evaluate(() => { const S = window.__mcu.S; return { L: S.leftLoc, R: S.rightLoc, cycle: S.cycle, pos: S.pos }; });
    try {
      await sayWait("תפעיל לופ מתיבה 5 עד תיבה 9", /הלופ עכשיו מתיבה 5 עד סוף תיבה 9/);
      await sayWait("תכבה את הלופ", /כבוי/);
      // the mock as Cubase: started at bar 1 with the Cycle on 5–10, playback runs in before it loops
      await sayWait("תדליק את הלופ", /דלוק/);
      await page.evaluate(() => { window.__mcu.S.pos = [1, 1, 1, 0]; });
      await sayWait("תנגן", /ניגון/);
      { const s = await st(); if (!(s.playing && s.runIn)) throw new Error("mock: no run-in from before L: " + JSON.stringify(s)); }
      await sayWait("עצור", /עצרתי/);
      await sayWait("תכבה את הלופ", /כבוי/);
      // stopped, Cycle off: it goes on, the cursor to L, then play
      await sayWait("תנגן את הלופ", /מנגן את הלופ מתיבה 5 עד סוף תיבה 9\. הדלקתי את ה-Cycle/);
      { const s = await st(); if (!(s.playing && s.cycle && s.from && s.from.join(".") === "5.1.1.0" && !s.runIn)) throw new Error("not played from L: " + JSON.stringify(s)); }
      // while playing: a jump to L, playback goes on
      await page.evaluate(() => { window.__mcu.S.pos = [7, 1, 1, 0]; window.__mcu.S.playFrom = [7, 1, 1, 0]; });
      await sayWait("תנגן מתחילת הלופ", /קפצתי לתחילת הלופ/);
      { const s = await st(); if (!(s.playing && s.cycle && s.from.join(".") === "5.1.1.0")) throw new Error("no jump to L: " + JSON.stringify(s)); }
      await sayWait("עצור", /עצרתי/);
      // English, Cycle already on: nothing said about switching it
      await sayWait("play the loop", /מנגן את הלופ מתיבה 5/);
      { const t = await page.evaluate(() => [...document.querySelectorAll(".msg.bot")].pop().innerText); if (/הדלקתי/.test(t)) throw new Error("said it switched the Cycle: " + t); }
      { const s = await st(); if (!(s.playing && s.cycle)) throw new Error("play the loop: " + JSON.stringify(s)); }
      await sayWait("עצור", /עצרתי/);
      // an empty loop: said, nothing plays, the Cycle is not switched
      await sayWait("תחזיר את הלוקייטורים להתחלה", /שני הלוקייטורים/);
      await sayWait("תכבה את הלופ", /כבוי/);
      await sayWait("תנגן את הלופ", /אין עכשיו לופ לנגן/);
      { const s = await st(); if (s.playing || s.cycle) throw new Error("played or switched an empty loop: " + JSON.stringify(s)); }
      // "בטל" after a play that switched the Cycle on turns it off again
      await sayWait("תפעיל לופ מתיבה 3 עד תיבה 4", /הלופ עכשיו מתיבה 3/);
      await sayWait("תכבה את הלופ", /כבוי/);
      await sayWait("תנגן את הלופ", /הדלקתי את ה-Cycle/);
      await sayWait("עצור", /עצרתי/);
      await sayWait("בטל", /ביטלתי: הדלקת ה-Cycle/);
      if ((await st()).cycle) throw new Error("the undo left the Cycle on");
    } finally {
      await page.evaluate((s) => { const S = window.__mcu.S; S.playing = false; S.leftLoc = s.L; S.rightLoc = s.R; S.cycle = s.cycle; S.pos = s.pos; window.__mcu.feedback(true); }, s0);
    }
  });
  await check("play only one channel (self-run: not understood, or the Cycle switched for 'הפרק לופ'): solo, then play; a solo left on another channel goes first; 'בטל' takes the solo off", async () => {
    const st = () => page.evaluate(() => { const S = window.__mcu.S; return { playing: S.playing, cycle: S.cycle, solos: S.tracks.filter((t) => t.solo).map((t) => t.name) }; });
    try {
      const c0 = (await st()).cycle;
      await sayWait("תנגן רק את הקיק", /מנגן רק את Kick \(סולו\)/);
      { const s = await st(); if (!(s.playing && s.solos.join() === "Kick")) throw new Error("kick only: " + JSON.stringify(s)); }
      await sayWait("עצור", /עצרתי/);
      await sayWait("תשמיע לי רק את הסנר", /מנגן רק את Snare \(סולו\)\. הסולו שהיה על ערוצים אחרים ירד/);
      { const s = await st(); if (!(s.playing && s.solos.join() === "Snare")) throw new Error("snare only: " + JSON.stringify(s)); }
      await sayWait("play only the hats", /הניגון כבר רץ, ועכשיו רק Hats נשמע/);
      { const s = await st(); if (s.solos.join() !== "Hats") throw new Error("while playing: " + JSON.stringify(s)); }
      await sayWait("עצור", /עצרתי/);
      await sayWait("תבטל את כל הסולואים", /ביטלתי את כל הסולואים/);
      await sayWait("תנגן את הפרק לופ", /מנגן רק את PercLo/);
      { const s = await st(); if (s.cycle !== c0) throw new Error("the Cycle was switched"); }
      await sayWait("עצור", /עצרתי/);
      // the last undoable step is the solo ("עצור" changes nothing)
      await sayWait("בטל", /לבטל את הפעולה שלפניה: סולו\?/);
      await page.locator(".msg.bot button", { hasText: /^לבטל אותה$/ }).last().click();
      await page.waitForFunction(() => /ביטלתי: סולו/.test([...document.querySelectorAll(".msg.bot")].pop().innerText), null, { timeout: 30000 });
      if ((await st()).solos.length) throw new Error("the undo left a solo: " + JSON.stringify(await st()));
    } finally {
      await page.evaluate(() => { const S = window.__mcu.S; S.playing = false; S.tracks.forEach((t) => { t.solo = false; }); window.__mcu.feedback(true); });
    }
  });
  await check("effect words (self-run): how much reverb is the send to the reverb FX channel, read; taking the reverb off a channel with none in its inserts offers its send; punch offers a compressor (no level change); fatter / duller are an EQ move; a delay's note value is said, not set", async () => {
    // one reverb FX channel (FX 1-RoomWorks), and the Hats with no sends; the rest put back after
    const saved = await page.evaluate(() => { const S = window.__mcu.S, out = [];
      for (let i = S.tracks.length - 1; i >= 0; i--) if (S.tracks[i].type === "fx" && S.tracks[i].name !== "FX 1-RoomWorks") out.unshift({ i, t: S.tracks.splice(i, 1)[0] });
      const h = S.tracks.find((t) => t.name === "Hats"); const sends = JSON.parse(JSON.stringify(h.sends)); h.sends.forEach((x) => { x.bus = null; x.on = false; x.level = "0.00"; });
      window.__mcu.feedback(true); window.__savedFx = out; return sends; });
    const fd = (n) => page.evaluate((n) => window.__mcu.byName(n).fader, n);
    const clickWait = async (label, re) => { const k = await page.locator(".msg.bot").count();
      await page.locator(".msg.bot button", { hasText: label }).last().click();
      await page.waitForFunction(([n, src]) => [...document.querySelectorAll(".msg.bot")].slice(n).some((m) => new RegExp(src).test(m.textContent)), [k, re.source], { timeout: 30000 }); };
    try {
      await sayWait("אילו ערוצים יש בפרויקט?", /Hats/);
      await sayWait("כמה רוורב יש על ההיי האטס?", /ל-Hats אין Send אל FX1-Ro/);
      await sayWait("תשלח את ההיי האטס לרוורב", /Send \d של Hats נשלח אל FX1-Ro/);
      await sayWait("כמה רוורב יש על ההיי האטס?", /Hats שולח ל-FX1-Ro ב-Send \d: Level -?[\d.]+ dB/);
      await sayWait("תוריד את הרוורב מההיי האטס", /אין רוורב ב-Inserts של Hats\. הרוורב שלו מגיע מ-Send \d אל FX1-Ro/);
      await clickWait("לכבות את ה-Send", /Send \d של Hats .*מצב .* → Off/);
      if (await page.evaluate(() => window.__mcu.byName("Hats").sends.some((x) => x.on))) throw new Error("the send is still on");
      await sayWait("בטל", /ביטלתי: Send של Hats/);
      if (!(await page.evaluate(() => window.__mcu.byName("Hats").sends.some((x) => x.on)))) throw new Error("the undo left the send off");
      // punch: asked, the fader untouched
      { const f0 = await fd("Kick");
        await sayWait("תעשה את הקיק יותר פאנצ'י", /פאנץ' מקבלים בדרך כלל מקומפרסור/);
        if ((await fd("Kick")) !== f0) throw new Error("punch moved the fader");
        await page.locator(".msg.bot button", { hasText: "לא עכשיו" }).last().click(); }
      // with a copy "Bass (D)" (as in a full run) it asks which one, then the EQ move on that one
      { const added = await page.evaluate(() => { const S = window.__mcu.S; if (S.tracks.some((t) => t.name === "Bass (D)")) return false; S.tracks.splice(S.tracks.findIndex((t) => t.name === "Bass") + 1, 0, window.__mcu.mk("Bass (D)", "audio")); window.__mcu.feedback(true); return true; });
        try {
          await sayWait("אילו ערוצים יש בפרויקט?", /Bass/);
          const f0 = await fd("Bass");
          await sayWait("תעשה את הבס יותר שמן", /יותר שמן[\s\S]*על איזה ערוץ\?/);
          await clickWait(/^Bass$/, /EQ של Bass, בנד 1[\s\S]*→[\s\S]*100 Hz[\s\S]*\+2\.0 dB/);
          if ((await fd("Bass")) !== f0) throw new Error("fatter moved the fader");
          await sayWait("בטל", /ביטלתי/);
        } finally { if (added) await page.evaluate(() => { const S = window.__mcu.S; S.tracks.splice(S.tracks.findIndex((t) => t.name === "Bass (D)"), 1); window.__mcu.feedback(true); }); }
        await sayWait("אילו ערוצים יש בפרויקט?", /Bass/); }
      await sayWait("תעשה את הפאד יותר עמום", /EQ של PadSyn, בנד 4[\s\S]*→[\s\S]*-[23]\.\d dB/);
      await sayWait("בטל", /ביטלתי/);
      // freeze and a channel's place in the list: said how, nothing changed (the vocal's pan stays)
      await sayWait("תקפיא את הסינת", /הקפאה \(Freeze\) של ערוץ אני עוד לא עושה[\s\S]*לא שיניתי כלום/);
      { const p0 = await page.evaluate(() => window.__mcu.byName("Vocal Chop").pan);
        await sayWait("תזיז את הווקאל למעלה ברשימה", /הזזה של ערוץ ברשימה אני עוד לא עושה/);
        if ((await page.evaluate(() => window.__mcu.byName("Vocal Chop").pan)) !== p0) throw new Error("the pan moved"); }
      await sayWait("תוסיף דיליי של רבע לליד", /הוספתי \S*Delay ב-Insert \d של LeadSy\. את זמן הדיליי \(רבע\) אני עוד לא קובע/);
      await sayWait("תסיר את הדיליי מהליד", /הסרתי את/);
    } finally {
      await page.evaluate((sends) => { const S = window.__mcu.S; (window.__savedFx || []).forEach(({ i, t }) => S.tracks.splice(i, 0, t));
        const h = S.tracks.find((t) => t.name === "Hats"); h.sends = sends; window.__mcu.feedback(true); }, saved);
    }
  });
  await check("recording and routing words (self-run): 'תכין את X להקלטה' arms (no record question), a negation does nothing, monitoring on/off, 'מאיפה X מקבל סאונד' reads the input, 'תוציא את X ל-Stereo Out' is the output (it asked to delete)", async () => {
    const rec0 = await page.evaluate(() => window.__mcu.S.recordPresses || 0);
    await sayWait("תכין את הווקאל להקלטה", /VocalC: rec = On/);
    if (!(await page.evaluate(() => window.__mcu.byName("Vocal Chop").rec))) throw new Error("the vocal is not armed");
    await sayWait("בטל", /ביטלתי: הכנה להקלטה/);
    if (await page.evaluate(() => window.__mcu.byName("Vocal Chop").rec)) throw new Error("the undo left it armed");
    await sayWait("אל תכין את הבס להקלטה", /לא הכנתי שום ערוץ להקלטה ולא הקלטתי/);
    await sayWait("אל תקליט", /לא הקלטתי/);
    if ((await page.evaluate(() => window.__mcu.S.recordPresses || 0)) !== rec0) throw new Error("record was pressed");
    if (await page.evaluate(() => window.__mcu.S.tracks.some((t) => t.rec))) throw new Error("a channel was armed");
    await sayWait("תפעיל ניטור לווקאל", /Monitor של VocalC: \S+ → On/);
    await sayWait("תכבה ניטור לווקאל", /Monitor של VocalC: \S+ → Off/);
    await sayWait("מאיפה הווקאל מקבל סאונד?", /Input של VocalC: \S+/);
    await sayWait("תוציא את הקיק ל-Stereo Out", /Output של Kick (כבר Stereo|: \S+ → Stereo)/);
    if (await page.evaluate(() => /למחוק/.test([...document.querySelectorAll(".msg.bot")].pop().innerText))) throw new Error("asked to delete");
  });
  await check("Copilot's own history (self-run: not learned): 'מה עשית עכשיו?' lists its steps newest first; 'תבטל את שתי הפעולות האחרונות' undoes two; 'קוונטייז לשמיניות' with no key opens the Quantize Panel and says what to pick", async () => {
    const muted = () => page.evaluate(() => ["Kick", "Snare"].map((n) => window.__mcu.byName(n).mute));
    await sayWait("תשתיק את הקיק", /Kick: mute = On/);
    await sayWait("תשתיק את הסנר", /Snare: mute = On/);
    await sayWait("מה עשית עכשיו?", /הפעולות האחרונות שלי[\s\S]*1\. מיוט[\s\S]*2\. מיוט/);
    { const k = await page.locator(".msg.bot").count();
      await say("תבטל את שתי הפעולות האחרונות");
      await page.waitForFunction((n) => [...document.querySelectorAll(".msg.bot")].slice(n).filter((m) => /ביטלתי: מיוט/.test(m.textContent)).length >= 2, k, { timeout: 30000 }); }
    if ((await muted()).some(Boolean)) throw new Error("still muted: " + JSON.stringify(await muted()));
    await sayWait("תשתיק את הקיק", /Kick: mute = On/);
    await sayWait("תשתיק את הסנר", /Snare: mute = On/);
    { const k = await page.locator(".msg.bot").count();
      await say("undo the last 2 steps");
      await page.waitForFunction((n) => [...document.querySelectorAll(".msg.bot")].slice(n).filter((m) => /ביטלתי: מיוט/.test(m.textContent)).length >= 2, k, { timeout: 30000 }); }
    if ((await muted()).some(Boolean)) throw new Error("still muted (en): " + JSON.stringify(await muted()));
    await sayWait("תעשה קוונטייז לשמיניות", /פתחתי את Quantize Panel\. בו: לבחור 1\/8/);
  });
  await check("a clip's Edit and Audio commands (self-run: all got the clip guide): split at the cursor, reverse, normalize (asked first) and 'N times' as Repeat run on the selected event; moving a clip and its volume stay guided", async () => {
    await sayWait("תחתוך את הקליפ בסמן", /Split at Cursor/);
    await sayWait("תהפוך את הקליפ", /Reverse/);
    await sayWait("תנרמל את הקליפ", /Normalize/);
    { const t = await page.evaluate(() => [...document.querySelectorAll(".msg.bot")].pop().innerText); if (!/מוחל מיד/.test(t)) throw new Error("normalize not asked first: " + t); }
    await page.locator(".msg.bot button", { hasText: /לא עכשיו|ביטול/ }).last().click();
    await sayWait("תשכפל את הקליפ 4 פעמים", /לכתוב 4 בשדה Count/);
    await sayWait("תזיז את הקליפ לתיבה 9", /הזזה של קליפ בודד/);
    await sayWait("תגביר את הקליפ", /ווליום של קליפ בודד/);
  });
  await check("notes, markers and the project (mock probe): another velocity spelling and Fixed Velocity run their MIDI items; a marker's rename isn't a channel's; the project's name is read; 'save the project' is the same save as 'תשמור'", async () => {
    const runs = () => page.evaluate(() => (window.__mcu.S.menuRuns || []).slice());
    let k = (await runs()).length;
    await sayWait("תעלה את הווליסיטי של התווים", /MIDI ← Functions ← Velocity/);
    if (!(await runs()).slice(k).includes("MIDI > Functions > Velocity...")) throw new Error("velocity: " + JSON.stringify((await runs()).slice(k)));
    k = (await runs()).length;
    await sayWait("תעשה Fixed Velocity לתווים", /Fixed Velocity/);
    if (!(await runs()).slice(k).includes("MIDI > Functions > Fixed Velocity")) throw new Error("fixed velocity: " + JSON.stringify((await runs()).slice(k)));
    const names0 = await page.evaluate(() => window.__mcu.S.tracks.map((x) => x.name).join("|"));
    k = (await runs()).length;
    await sayWait("תשנה את השם של המרקר לפזמון 2", /שינוי שם של מרקר Copilot עוד לא עושה/);
    await page.locator(".msg.bot button", { hasText: "לא צריך" }).last().click();
    if ((await page.evaluate(() => window.__mcu.S.tracks.map((x) => x.name).join("|"))) !== names0) throw new Error("a channel was renamed");
    await sayWait("מה השם של הפרויקט?", /הפרויקט הפתוח: Untitled1/);
    await sayWait("what's the project called?", /הפרויקט הפתוח: Untitled1/);
    if ((await runs()).slice(k).length) throw new Error("a menu item ran: " + JSON.stringify((await runs()).slice(k)));
    await page.evaluate(() => { window.__mcu.S.saved = false; });
    await sayWait("תשמור את הפרויקט", /שמרתי את הפרויקט/);
    if (!(await page.evaluate(() => window.__mcu.S.saved))) throw new Error("SAVE not pressed");
    await page.evaluate(() => { window.__mcu.S.saved = false; });
  });
  await check("closing all plug-in windows (mock probe: not learned) closes each one by its title and leaves Copilot's own window open (Cubase's Close All Plug-in Windows would close it too)", async () => {
    const eds0 = await page.evaluate(() => window.__mcu.S.editors.slice());
    await page.evaluate(() => { window.__mcu.S.editors = ["Kick: Ins. 1 - Compressor", "Bass: Ins. 2 - StereoDelay", "Stereo Out: Ins. 1 - Copilot"]; });
    const k = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
    try {
      await sayWait("תסגור את כל החלונות של הפלאגינים", /סגרתי 2 חלונות פלאגינים[\s\S]*Compressor[\s\S]*StereoDelay[\s\S]*Copilot נשאר פתוח/);
      const eds = await page.evaluate(() => window.__mcu.S.editors.slice());
      if (JSON.stringify(eds) !== JSON.stringify(["Stereo Out: Ins. 1 - Copilot"])) throw new Error("editors left: " + JSON.stringify(eds));
      const r = await page.evaluate((n) => (window.__mcu.S.menuRuns || []).slice(n), k);
      if (r.length) throw new Error("a menu item ran: " + JSON.stringify(r));
      await sayWait("close all plugin windows", /אין חלון פלאגין פתוח, חוץ מהחלון של Copilot/);
    } finally { await page.evaluate((e) => { window.__mcu.S.editors = e; }, eds0); }
  });
  await check("bypass spelt 'בייפס' never adds a plug-in (mock probe: it added a Compressor), a Group named in Hebrew is routed to, and hiding a channel is said where (mock probe: it listed the channels)", async () => {
    const kick = () => page.evaluate(() => { const t = window.__mcu.S.tracks.find((x) => x.name === "Kick"); return { ins: t.inserts.filter(Boolean), off: !!(t.off && t.off[0]) }; });
    const ins0 = (await kick()).ins.length;
    await sayWait("תעשה בייפס לקומפרסור בקיק", /אין|לא מצאתי|כבוי/);
    if ((await kick()).ins.length !== ins0) throw new Error("an insert was added: " + JSON.stringify(await kick()));
    const tracks0 = await page.evaluate(() => window.__mcu.S.tracks.slice());
    try {
      await page.evaluate(() => { const S = window.__mcu.S; S.tracks = S.tracks.filter((t) => t.type !== "group"); window.__mcu.feedback(true); });
      await sayWait("אילו ערוצים יש בפרויקט?", /ערוצים/);
      await sayWait("תעביר את הקלאפ לגרופ של התופים", /לא מצאתי Group בשם התופים/);
      await page.evaluate(() => { const S = window.__mcu.S; S.tracks.push(window.__mcu.mk("Drums", "group")); window.__mcu.feedback(true); });
      await sayWait("אילו ערוצים יש בפרויקט?", /Drums/);
      await sayWait("תעביר את הקלאפ לגרופ של התופים", /Output של Clap: Stereo → Drums/, 60000);
      await sayWait("תחזיר את הקלאפ ל-Stereo Out", /Output של Clap: Drums → Stereo/, 60000);
    } finally { await page.evaluate((tr) => { window.__mcu.S.tracks = tr; window.__mcu.feedback(true); }, tracks0); await sayWait("אילו ערוצים יש בפרויקט?", /ערוצים/); }
    await sayWait("תעשה הייד לערוצים הריקים", /הסתרת ערוצים Copilot עוד לא עושה[\s\S]*Visibility[\s\S]*תמחק את הערוצים הריקים/);
    await sayWait("תסתיר את הקיק", /הסתרת ערוצים Copilot עוד לא עושה/);
  });
  await check("a channel's sends read (mock probe: 'כמה סנדים יש לבס?' was taken for a send to make), moving an insert to another slot is guided (it moved the pan), 'turn on automation' asks Read or Write (it said 'not yet')", async () => {
    const hats = () => page.evaluate(() => { const t = window.__mcu.S.tracks.find((x) => x.name === "Hats"); return { sends: JSON.stringify(t.sends), pan: t.pan, auto: t.write || t.autoWrite || null }; });
    const h0 = await hats();
    await sayWait("כמה סנדים יש להיי האטס?", /ל-Hats אין Sends/);
    await sayWait("תשלח את ההיי האטס לרוורב", /Send 1 של Hats נשלח אל FX1-Ro/, 60000);
    await sayWait("לאן ההיי האטס שולח?", /ל-Hats יש Send אחד[\s\S]*Send 1[\s\S]*FX1-Ro[\s\S]*FX 1-1[\s\S]*0\.00 dB/, 60000);
    await sayWait("תסיר את הסנד מההיי האטס לרוורב", /Hats/, 60000);
    await sayWait("what sends does the hats have?", /ל-Hats אין Sends/, 60000);
    await sayWait("תזיז את הקומפרסור לאינסרט הראשון בהיי האטס", /הזזה של אפקט מסלוט לסלוט Copilot עוד לא עושה/);
    if ((await hats()).pan !== h0.pan) throw new Error("the pan moved");
    await sayWait("תדליק אוטומציה של ווליום על הקיק", /איזו אוטומציה להדליק\?[\s\S]*Write[\s\S]*Read/);
    await page.locator(".msg.bot button", { hasText: "Write (לכתוב)" }).last().click();
    await page.waitForFunction(() => /Write \(כתיבת אוטומציה\) ב-Kick: דלוק/.test([...document.querySelectorAll(".msg.bot")].pop().textContent), null, { timeout: 30000 });
    await sayWait("תכבה כתיבת אוטומציה בקיק", /Write \(כתיבת אוטומציה\) ב-Kick: כבוי/, 30000);
  });
  await check("the channel EQ switched back on (mock probe: 'תדליק את האקולייזר' said 'no effects'), duplicating without events is asked (it ran Edit > Duplicate), stems are an Audio Mixdown (it opened Export Selected Tracks)", async () => {
    await sayWait("תכבה את האקולייזר בקיק", /כיביתי את כל הבנדים של ה-EQ ב-Kick/, 60000);
    await sayWait("תדליק את האקולייזר בקיק", /הדלקתי את כל הבנדים של ה-EQ ב-Kick/, 60000);
    await sayWait("מה ה-EQ של הקיק?", /בנד 1: דלוק[\s\S]*בנד 4: דלוק/, 60000);
    await sayWait("בטל", /ביטלתי/, 60000);
    await sayWait("בטל", /ביטלתי/, 60000);
    const n0 = await page.evaluate(() => window.__mcu.S.tracks.length), k = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
    await sayWait("תשכפל את הקיק בלי האירועים", /שכפול של ערוץ בלי האירועים אין ב-Cubase 11/);
    await page.locator(".msg.bot button", { hasText: "לא עכשיו" }).last().click();
    await page.waitForFunction(() => /לא שיניתי כלום/.test([...document.querySelectorAll(".msg.bot")].pop().textContent), null, { timeout: 15000 });
    if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n0) throw new Error("a track was added");
    if ((await page.evaluate((n) => (window.__mcu.S.menuRuns || []).slice(n), k)).length) throw new Error("a menu item ran");
    try {
      await sayWait("תייצא סטמים", /Audio Mixdown[\s\S]*Channel Selection/);
      const r = await page.evaluate((n) => (window.__mcu.S.menuRuns || []).slice(n), k);
      if (!r.some((x) => /^File > Export > Audio Mixdown/.test(x)) || r.some((x) => /Selected Tracks/.test(x))) throw new Error("ran " + JSON.stringify(r));
    } finally { await page.evaluate(() => { const S = window.__mcu.S; S.openWindows = (S.openWindows || []).filter((w) => !/Mixdown/i.test(w)); if (S.dialog && /Mixdown/i.test(S.dialog.title)) S.dialog = null; }); }
  });
  await check("the master's summary (mock probe: 'מה יש על המאסטר?' not learned), copying effects between channels never runs Edit > Copy, 'the last channel' is the bottom one (it asked which)", async () => {
    await sayWait("מה יש על המאסטר?", /Stereo Out:[\s\S]*ווליום:[\s\S]*dB[\s\S]*אפקטים:/, 60000);
    await sayWait("what's on the master?", /Stereo Out:[\s\S]*ווליום:/, 60000);
    const k = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
    // copying effects is done now, after a yes (check "sends and effects"); with no effects there, said so
    await sayWait("תעתיק את האפקטים מהקיק לסנר", /(ב-Kick אין אפקטים, אז אין מה להעתיק|להוסיף ל-Snare את האפקטים של Kick[\s\S]*Paste Settings to Selected Channels)/);
    if (await page.locator(".msg.bot").last().locator("button", { hasText: "לא עכשיו" }).count()) await page.locator(".msg.bot button", { hasText: "לא עכשיו" }).last().click();
    if ((await page.evaluate((n) => (window.__mcu.S.menuRuns || []).slice(n), k)).length) throw new Error("a menu item ran");
    const last = () => page.evaluate(() => { const T = window.__mcu.S.tracks; return { n: T.length, name: T[T.length - 1].name, mute: T[T.length - 1].mute }; });
    const l0 = await last();
    await sayWait("תמחק את הערוץ האחרון", /למחוק את/);
    await page.locator(".msg.bot button", { hasText: "ביטול" }).last().click();
    if ((await last()).n !== l0.n) throw new Error("a track was deleted");
    await sayWait("תשתיק את הערוץ האחרון", /mute = On/, 60000);
    if (!(await last()).mute) throw new Error("the last track isn't muted: " + JSON.stringify(await last()));
    await sayWait("תבטל מיוט לערוץ האחרון", /mute = Off/, 60000);
    if ((await last()).mute) throw new Error("still muted");
  });
  await check("editing words (mock probe): 'a step back' undoes, all events of one channel, a time range to delete is guided (it was a synth's setting), the cursor to the song's end, the tracks' height, the grid is the quantize value, play from bar N", async () => {
    const runs = () => page.evaluate(() => (window.__mcu.S.menuRuns || []).slice());
    await sayWait("תשתיק את הקלאפ", /Clap: mute = On/);
    await sayWait("תחזור צעד אחורה", /ביטלתי: מיוט/);
    if (await page.evaluate(() => window.__mcu.S.tracks.find((x) => x.name === "Clap").mute)) throw new Error("still muted");
    let k = (await runs()).length;
    await sayWait("תבחר את כל האירועים בקלאפ", /All on Selected Tracks ב-Clap/);
    if (!(await runs()).slice(k).includes("Edit > Select > All on Selected Tracks") || (await runs()).slice(k).includes("Edit > Select > All")) throw new Error("ran " + JSON.stringify((await runs()).slice(k)));
    k = (await runs()).length;
    await sayWait("תמחק את כל מה שאחרי תיבה 32", /מחיקה של טווח זמן Copilot עוד לא עושה[\s\S]*Delete Time/);
    if ((await runs()).slice(k).length) throw new Error("a menu item ran");
    await sayWait("תשים את הסמן בסוף השיר", /Go to Project End/);
    await sayWait("תגדיל את הערוצים", /Zoom In Tracks/);
    await sayWait("תקטין את הערוצים", /Zoom Out Tracks/);
    await sayWait("תשנה את הגריד לשמיניות", /Set Quantize to 8th/);
    await sayWait("תנגן מתיבה 9", /הסמן בתחילת תיבה 9/, 60000);
    await page.waitForFunction(() => window.__mcu.S.playing === true, null, { timeout: 15000 });
    await sayWait("עצור", /עצרתי/);
  });
  await check("sound words (mock probe): 'הבאסים' from a channel is its EQ's low band, not its fader; 'shorter' is the envelope, not the level; the installed list of one kind", async () => {
    const fader = (n) => page.evaluate((n) => window.__mcu.S.tracks.find((x) => x.name === n).fader, n);
    const p0 = await fader("Pad Synth");
    await sayWait("תוריד את הבאסים מהפד", /EQ של PadSyn, בנד 1:[\s\S]*100 Hz[\s\S]*-\d/, 60000);
    if ((await fader("Pad Synth")) !== p0) throw new Error("the Pad's fader moved");
    await sayWait("בטל", /ביטלתי/, 60000);
    const s0 = await fader("Snare");
    await sayWait("תעשה את הסנר יותר קצר", /לקצר את הצליל של Snare[\s\S]*EnvelopeShaper[\s\S]*בווליום לא נגעתי/);
    if ((await fader("Snare")) !== s0) throw new Error("the Snare's fader moved");
    await sayWait("איזה פלאגינים של רוורב יש לי?", /רוורב: \d+ מותקנים/);
    { const t = await page.evaluate(() => [...document.querySelectorAll(".msg.bot")].pop().innerText); if (/Serum|סינתים|Compressor/.test(t) || !/RoomWorks/.test(t)) throw new Error("not reverbs only: " + t.slice(0, 200)); }
  });
  await check("tuning a vocal offers the installed pitch plug-ins (mock probe: not learned; 'אוטוטיון' offered Ozone), writing notes is guided (it looked for a plug-in named 'קיק'), the project's memory is said where", async () => {
    const vox = () => page.evaluate(() => JSON.stringify(window.__mcu.S.tracks.find((x) => x.name === "Vocal Chop").inserts));
    const v0 = await vox(), k = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length), n0 = await page.evaluate(() => window.__mcu.S.tracks.length);
    await sayWait("תכוון את הווקאל", /לכיוון אוטומטי של VocalC[\s\S]*VariAudio[\s\S]*Graillon/);
    await page.locator(".msg.bot button", { hasText: "לא עכשיו" }).last().click();
    await sayWait("תשים אוטוטיון על הווקאל", /לכיוון אוטומטי של VocalC/);
    { const t = await page.evaluate(() => [...document.querySelectorAll(".msg.bot")].pop().innerText); if (/Ozone/.test(t)) throw new Error("offered Ozone"); }
    await page.locator(".msg.bot button", { hasText: "לא עכשיו" }).last().click();
    if ((await vox()) !== v0) throw new Error("the vocal's inserts changed");
    await sayWait("תוסיף קיק על כל רבע", /כתיבה של תווים Copilot עוד לא עושה[\s\S]*Drum Editor/);
    await sayWait("כמה זיכרון הפרויקט תופס?", /את הזיכרון שהפרויקט תופס Copilot לא קורא[\s\S]*Audio Performance/);
    await page.locator(".msg.bot button", { hasText: "לא צריך" }).last().click();
    if ((await page.evaluate((n) => (window.__mcu.S.menuRuns || []).slice(n), k)).length) throw new Error("a menu item ran");
    if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n0) throw new Error("tracks changed");
  });
  await check("latency is explained and ASIO-Guard is shown where (mock probe: not learned / it offered to switch the metronome off)", async () => {
    const k = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
    await sayWait("יש לי לייטנסי", /לייטנסי \(השהייה בין הנגינה לצליל\)[\s\S]*Control Panel[\s\S]*Constrain Delay Compensation/);
    await page.locator(".msg.bot button", { hasText: "לא צריך" }).last().click();
    if ((await page.evaluate((n) => (window.__mcu.S.menuRuns || []).slice(n), k)).length) throw new Error("a menu item ran");
    try {
      await sayWait("תכבה את ה-ASIO Guard", /Studio Setup[\s\S]*Activate ASIO-Guard/);
      const r = await page.evaluate((n) => (window.__mcu.S.menuRuns || []).slice(n), k);
      if (!r.includes("Studio > Studio Setup...") || r.some((x) => /Metronome|Cycle|Click/i.test(x))) throw new Error("ran " + JSON.stringify(r));
    } finally { await page.evaluate(() => { const S = window.__mcu.S; S.openWindows = (S.openWindows || []).filter((w) => !/Studio Setup/i.test(w)); if (S.dialog && /Studio Setup/i.test(S.dialog.title)) S.dialog = null; }); }
    // "פלאגינים" holds "לאג" and "דראם" holds "ראם" (full run: the plug-in list said latency)
    await sayWait("what plugins do I have", /מותקנים \d+ סינתים/);
    await sayWait("תפתח את הדראם אדיטור", /Drum Editor/);
  });
  // the Snare, not the Bass: earlier checks leave a "Bass (D)" copy, so "הבס" fairly asks which one
  await check("automation switched off or removed (mock probe: 'תוריד' holds 'ריד' and switched Read off unasked / 'תכבה את האוטומציה' was 'not supported')", async () => {
    const snare = () => page.evaluate(() => { const t = window.__mcu.S.tracks.find((x) => x.name === "Snare"); return { r: !!t.autoRead, w: !!t.autoWrite }; });
    try {
      await sayWait("תפעיל כתיבת אוטומציה לסנר", /Write .* ב-Snare: דלוק/);
      await sayWait("תפעיל קריאת אוטומציה לסנר", /Read .* ב-Snare: דלוק/);
      let s = await snare(); if (!s.r || !s.w) throw new Error("setup " + JSON.stringify(s));
      // "תוריד": asked, nothing changed until the answer
      await sayWait("תוריד את האוטומציה מהסנר", /לכבות אותה, או למחוק/);
      s = await snare(); if (!s.r || !s.w) throw new Error("changed before the answer " + JSON.stringify(s));
      await page.locator(".msg.bot button", { hasText: "למחוק את מה שכתוב" }).last().click();
      await page.waitForFunction(() => /Delete Automation of Selected Tracks/.test([...document.querySelectorAll(".msg.bot")].pop().textContent), null, { timeout: 30000 });
      s = await snare(); if (!s.r || !s.w) throw new Error("the guide changed it " + JSON.stringify(s));
      // "תמחק": the guide, and the Automation Panel only when asked
      const k = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
      await sayWait("תמחק את האוטומציה של הסנר", /Automation Panel[\s\S]*Delete Automation of Selected Tracks/);
      await page.locator(".msg.bot button", { hasText: "לא עכשיו" }).last().click();
      if ((await page.evaluate((n) => (window.__mcu.S.menuRuns || []).slice(n), k)).length) throw new Error("a menu item ran");
      // "תכבה": Read and Write both off on the Snare only
      await sayWait("תכבה את האוטומציה של הסנר", /Write .* ב-Snare: כבוי/, 30000);
      s = await snare(); if (s.r || s.w) throw new Error("still on " + JSON.stringify(s));
      // lowering the volume is not removing automation
      await sayWait("תוריד את הסנר ב-2", /Snare/);
      if (/למחוק את מה שכתוב/.test(await page.evaluate(() => [...document.querySelectorAll(".msg.bot")].pop().textContent))) throw new Error("asked about automation");
      await sayWait("בטל", /ביטלתי/);
    } finally { await page.evaluate(() => { const t = window.__mcu.S.tracks.find((x) => x.name === "Snare"); t.autoRead = false; t.autoWrite = false; window.__mcu.feedback(true); }); }
  });
  await check("a split at a bar moves the cursor there first (mock probe: it split wherever the cursor was), 'ריברס' and 'פריז' spellings, resetting all pans or faders runs as 'all faders' does (it offered an EQ / not learned)", async () => {
    const runs = (n) => page.evaluate((k) => (window.__mcu.S.menuRuns || []).slice(k), n);
    try {
      const k = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
      await sayWait("תחתוך את הסנר בתיבה 5", /Split at Cursor בתיבה 5 ב-Snare/);
      if (JSON.stringify(await page.evaluate(() => window.__mcu.S.pos)) !== "[5,1,1,0]") throw new Error("cursor not at bar 5");
      if (!(await runs(k)).includes("Edit > Functions > Split at Cursor")) throw new Error("no split: " + JSON.stringify(await runs(k)));
      await sayWait("בטל", /ביטלתי/);
      const k2 = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
      await sayWait("תעשה ריברס לקליפ", /Reverse/);
      if (!(await runs(k2)).includes("Audio > Processes > Reverse")) throw new Error("no reverse: " + JSON.stringify(await runs(k2)));
      await sayWait("בטל", /ביטלתי/);
      const k3 = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
      await sayWait("תעשה פריז לסינת", /Freeze/);
      if ((await runs(k3)).length) throw new Error("freeze ran " + JSON.stringify(await runs(k3)));
    } finally { await page.evaluate(() => { window.__mcu.S.pos = [1, 1, 1, 0]; }); }
    // as "תאפס את כל הפיידרים" (live batch I), run at once
    const pan = () => page.evaluate(() => window.__mcu.S.tracks.find((x) => x.name === "Clap").pan);
    await sayWait("תזיז את הקלאפ 30 אחוז שמאלה", /Clap: Pan .*→ שמאלה 30/);
    const p0 = await pan();
    await sayWait("תאפס את הפאנים", /Clap: Pan .*→ מרכז/, 60000);
    if ((await pan()) === p0) throw new Error("Clap's pan not centred");
    await sayWait("תעשה ריסט לפיידרים", /Clap: .* → ≈0\.0 dB/, 60000);
  });
  await check("a menu command on 'the synth' with two synths asks which (mock probe: Render in Place ran on the first), 'תמיר לאודיו' is Render in Place, an input by number and the song's key are said plainly, a second Drums group is asked", async () => {
    const runs = (n) => page.evaluate((k) => (window.__mcu.S.menuRuns || []).slice(k), n);
    const k = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
    await sayWait("תמיר את הסינת לאודיו", /יש כמה ערוצים מתאימים\. על איזה להריץ את .*Render in Place/);
    if ((await runs(k)).length) throw new Error("ran before the answer " + JSON.stringify(await runs(k)));
    await page.locator(".msg.bot button", { hasText: "PadSyn" }).last().click();
    await page.waitForFunction(() => /Render in Place .* ב-PadSyn/.test([...document.querySelectorAll(".msg.bot")].pop().textContent), null, { timeout: 30000 });
    if (!(await runs(k)).includes("Edit > Render in Place > Render (with Current Settings)")) throw new Error("no render " + JSON.stringify(await runs(k)));
    await sayWait("בטל", /ביטלתי: Render/);   // say() answers Cubase's undo question itself
    const in0 = await page.evaluate(() => JSON.stringify(window.__mcu.S.tracks.map((t) => t.input)));
    await sayWait("תשנה את האינפוט של הווקאל לאינפוט 2", /כניסה לפי מספר Copilot עוד לא בוחר[\s\S]*Input Routing/);
    if ((await page.evaluate(() => JSON.stringify(window.__mcu.S.tracks.map((t) => t.input)))) !== in0) throw new Error("an input changed");
    await sayWait("מה הסולם של השיר?", /את הסולם של השיר Copilot לא מזהה/);
    const n0 = await page.evaluate(() => window.__mcu.S.tracks.length);
    await sayWait("תעשה גרופ לתופים", /ניתבתי ל-Drums: .*Kick/, 60000);
    await sayWait("תעשה גרופ לתופים", /כבר יש ערוץ Drums\. לנתב אליו/);
    await page.locator(".msg.bot button", { hasText: "לא עכשיו" }).last().click();
    if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n0 + 1) throw new Error("a second group was made");
    // "לא עכשיו" changed nothing, so "בטל" asks about the Group before it; say() answers yes through Cubase's Undo
    await sayWait("בטל", /לבטל את הפעולה שלפניה: .*Drums/);
    await page.waitForFunction((n) => window.__mcu.S.tracks.length === n, n0, { timeout: 30000 });
    if (await page.evaluate(() => window.__mcu.S.tracks.some((t) => /Drums/.test(t.output || "")))) throw new Error("still routed to Drums");
  });
  await check("editing words 2 (mock probe): adding bars of silence never runs Silence, 'מיוט לקליפ' mutes the selected event (it asked which channel), deselect, zoom on a channel, copying a channel to a bar asks, then copies, moves the cursor and pastes", async () => {
    const runs = (n) => page.evaluate((k) => (window.__mcu.S.menuRuns || []).slice(k), n);
    try {
      const k = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
      await sayWait("תוסיף 4 תיבות שקט בתחילת השיר", /Insert Silence/);
      if ((await runs(k)).length) throw new Error("ran " + JSON.stringify(await runs(k)));
      await sayWait("תעשה מיוט לקליפ", /Edit ← Mute/);
      if (!(await runs(k)).includes("Edit > Mute")) throw new Error("no mute " + JSON.stringify(await runs(k)));
      await sayWait("בטל", /ביטלתי/);
      await sayWait("תבטל את הבחירה", /Select ← None/);
      await sayWait("תעשה זום על הסנר", /Zoom to Selection ב-Snare/);
      const r1 = await runs(k); if (r1.indexOf("Edit > Select > All on Selected Tracks") < 0 || r1.indexOf("Edit > Zoom > Zoom to Selection") < r1.indexOf("Edit > Select > All on Selected Tracks")) throw new Error("zoom " + JSON.stringify(r1));
      const k2 = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
      await sayWait("תעתיק את הקיק לתיבה 17", /להעתיק את כל האירועים של Kick ולהדביק אותם מתיבה 17\?/);
      if ((await runs(k2)).length) throw new Error("ran before the answer " + JSON.stringify(await runs(k2)));
      await page.locator(".msg.bot button", { hasText: "להעתיק" }).last().click();
      await page.waitForFunction(() => /ההעתק של Kick מתחיל בתיבה 17/.test([...document.querySelectorAll(".msg.bot")].pop().textContent), null, { timeout: 60000 });
      const r2 = await runs(k2), ic = r2.indexOf("Edit > Copy"), ip = r2.indexOf("Edit > Paste");
      if (ic < 0 || ip < ic) throw new Error("copy/paste " + JSON.stringify(r2));
      if (JSON.stringify(await page.evaluate(() => window.__mcu.S.pos)) !== "[17,1,1,0]") throw new Error("cursor not at 17");
      await sayWait("בטל", /ביטלתי/);
    } finally { await page.evaluate(() => { window.__mcu.S.pos = [1, 1, 1, 0]; }); }
  });
  await check("mixing words 3 (mock probe): auto-pan adds the installed AutoPan (it moved the pan), the buffer opens Studio Setup with where, a mono check of the master offers StereoEnhancer (not learned), a whole mix is said plainly (it offered louder)", async () => {
    const ins = (n) => page.evaluate((x) => window.__mcu.byName(x).inserts.filter(Boolean), n);
    const pan0 = await page.evaluate(() => window.__mcu.byName("Clap").pan);
    await sayWait("תעשה פאן אוטומטי לקלאפ", /AutoPan/, 60000);
    if (!(await ins("Clap")).includes("AutoPan")) throw new Error("no AutoPan on the Clap: " + (await ins("Clap")));
    if ((await page.evaluate(() => window.__mcu.byName("Clap").pan)) !== pan0) throw new Error("the Clap's pan moved");
    await sayWait("בטל", /ביטלתי/);
    if ((await ins("Clap")).includes("AutoPan")) throw new Error("AutoPan still there");
    try {
      await sayWait("תגדיר את הבאפר ל-256", /Studio Setup[\s\S]*Control Panel[\s\S]*Buffer Size/);
    } finally { await page.evaluate(() => { const S = window.__mcu.S; S.openWindows = (S.openWindows || []).filter((w) => !/Studio Setup/i.test(w)); if (S.dialog && /Studio Setup/i.test(S.dialog.title)) S.dialog = null; }); }
    const m0 = await page.evaluate(() => JSON.stringify(window.__mcu.S.master || []));
    await sayWait("תעשה מונו למאסטר", /StereoEnhancer[\s\S]*להוסיף את StereoEnhancer למאסטר\?/);
    await page.locator(".msg.bot button", { hasText: "לא עכשיו" }).last().click();
    if ((await page.evaluate(() => JSON.stringify(window.__mcu.S.master || []))) !== m0) throw new Error("the master changed");
    const f0 = await page.evaluate(() => JSON.stringify(window.__mcu.S.tracks.map((t) => [t.fader, !!t.mute])));
    await sayWait("תעשה לי מיקס בסיסי", /מיקס שלם Copilot לא עושה לבד/);
    if ((await page.evaluate(() => JSON.stringify(window.__mcu.S.tracks.map((t) => [t.fader, !!t.mute])))) !== f0) throw new Error("a fader or mute changed");
    // "פאן" alone is still the channel's pan, with AutoPan installed
    await sayWait("תזיז את הקלאפ 20 אחוז ימינה", /Clap: Pan .*→ ימינה 20/);
    await sayWait("תחזיר את הפאן של הקלאפ למרכז", /Clap: Pan/);
  });
  await check("special tracks and MIDI words (mock probe): 'קורד טרק' adds a Chord track (it made an audio track), 'arranger track', an arpeggiator, humanize and a scale are said where", async () => {
    const runs = (n) => page.evaluate((k) => (window.__mcu.S.menuRuns || []).slice(k), n);
    const names0 = await page.evaluate(() => window.__mcu.S.tracks.map((t) => t.name).join("|"));
    const k = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
    await sayWait("תוסיף קורד טרק", /Add Track ← Chord/);
    if (!(await runs(k)).includes("Project > Add Track > Chord")) throw new Error("no Chord track " + JSON.stringify(await runs(k)));
    if ((await page.evaluate(() => window.__mcu.S.tracks.map((t) => t.name).join("|"))) !== names0) throw new Error("a channel was made");
    await sayWait("בטל", /ביטלתי/);
    const k2 = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
    await sayWait("תוסיף arranger track", /Add Track ← Arranger/);
    if (!(await runs(k2)).includes("Project > Add Track > Arranger")) throw new Error("no Arranger track");
    await sayWait("בטל", /ביטלתי/);
    const k3 = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
    await sayWait("תעשה ארפ לסינת", /MIDI Inserts[\s\S]*Arpache 5/);
    await sayWait("תעשה הומניז לתופים", /Quantize Panel[\s\S]*Randomize/);
    await sayWait("תעביר את התווים לסולם מינור", /Scale Assistant[\s\S]*Quantize Pitches/);
    if ((await runs(k3)).length) throw new Error("ran " + JSON.stringify(await runs(k3)));
    if ((await page.evaluate(() => window.__mcu.S.tracks.map((t) => t.name).join("|"))) !== names0) throw new Error("the channels changed");
    // the grid by words, Cubase's language, the text size: said where, nothing changed, no advice to add a key command
    await sayWait("תשנה את הגריד לשמיניות", /Quantize Presets[\s\S]*1\/8/);
    if (/Key Commands/.test(await page.evaluate(() => [...document.querySelectorAll(".msg.bot")].pop().textContent))) throw new Error("advised a key command");
    try { await sayWait("תשנה את השפה של קיוביס", /Preferences[\s\S]*Language/); }
    finally { await page.evaluate(() => { const S = window.__mcu.S; S.openWindows = (S.openWindows || []).filter((w) => !/Preferences/i.test(w)); if (S.dialog && /Preferences/i.test(S.dialog.title)) S.dialog = null; }); }
    await sayWait("תגדיל את הפונט", /Scale של Windows/);
    if ((await runs(k3)).filter((x) => !/Preferences/.test(x)).length) throw new Error("ran " + JSON.stringify(await runs(k3)));
  });
  await check("sends and effects (mock probe): 'לרוורב' never picks a new delay FX channel (it sent the Hats to FX 2-StereoDelay), a return opened by 'ריטרן' (not sure) and 'תיצור' kept (it became 'תעצור'), pre-fader said 'פרה פיידר' (it only sent), all of a channel's sends off at once (it asked which), an effect swapped for another after a yes (only described), moved (only added) and a channel's effects copied (it ran Edit > Copy)", async () => {
    const sends = (n) => page.evaluate((x) => window.__mcu.byName(x).sends.filter((s) => s.bus).map((s) => ({ bus: s.bus.name, fx: (s.bus.inserts || []).join("+"), on: s.on, pre: !!s.pre })), n);
    const ins = (n) => page.evaluate((x) => window.__mcu.byName(x).inserts.filter(Boolean), n);
    // "תיצור" (create) is never "corrected" to "תעצור" (stop): "תיצור ריטרן עם ולהאלה רום" was not understood
    if (!/ תיצור /.test(await page.evaluate(() => fixVerbs(" תיצור ריטרן עם ולהאלה רום ")))) throw new Error("תיצור was corrected");
    const n0 = await page.evaluate(() => window.__mcu.S.tracks.length);
    await sayWait("תעשה ריטרן חדש עם דיליי", /פתחתי .*בערוץ האפקט FX \d+-/, 60000);
    const made = await page.evaluate(() => { const t = window.__mcu.S.tracks[window.__mcu.S.tracks.length - 1]; return { name: t.name, type: t.type, fx: t.inserts.join("+") }; });
    if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n0 + 1 || made.type !== "fx" || !/delay/i.test(made.fx)) throw new Error("no delay FX channel: " + JSON.stringify(made));
    // "לרוורב" with the new delay channel there: a reverb FX channel, or a question among reverbs only
    const reverbNow = await page.evaluate(() => { const f = findChannels(" רוורב "); return Array.isArray(f) ? f.map((c) => nameOf(c)) : f; });
    if (!Array.isArray(reverbNow) || !reverbNow.length || reverbNow.some((n) => /delay/i.test(n))) throw new Error("'רוורב' is " + JSON.stringify(reverbNow));
    const s0 = (await sends("Clap")).length;
    await sayWait("תשלח את הקלאפ לרוורב", /(נשלח אל|לאיזה ערוץ לשלוח)/, 60000);
    if (await page.locator(".msg.bot").last().locator("button").count()) await page.locator(".msg.bot").last().locator("button").first().click();
    await page.waitForTimeout(3000);
    let sd = await sends("Clap");
    if (sd.length !== s0 + 1 || !/(room|verb|hall|plate|shimmer)/i.test(sd[sd.length - 1].fx)) throw new Error("the reverb send: " + JSON.stringify(sd));
    await sayWait(`תשלח את הקלאפ ל-${made.name}`, /נשלח אל/, 60000);
    sd = await sends("Clap");
    if (sd.length !== s0 + 2 || sd[sd.length - 1].bus !== made.name) throw new Error("the delay send: " + JSON.stringify(sd));
    await sayWait("תשים את הסנד של הקלאפ לרוורב פרה פיידר", /Pre\/Post .*→ Pre/, 60000);
    sd = await sends("Clap");
    if (!sd[sd.length - 2].pre || sd[sd.length - 1].pre) throw new Error("pre-fader: " + JSON.stringify(sd));
    await sayWait("תכבה את כל הסנדים של הקלאפ", /ה-Sends של Clap/, 90000);
    if ((await sends("Clap")).some((s) => s.on)) throw new Error("a send is still on: " + JSON.stringify(await sends("Clap")));
    await sayWait("בטל", /ביטלתי: ה-Sends של Clap/, 90000);
    if ((await sends("Clap")).some((s) => !s.on)) throw new Error("not all back on: " + JSON.stringify(await sends("Clap")));
    // the swap: nothing of that kind on the channel is said first; then the old one off and the new one on, after a yes
    const i0 = await ins("Clap");
    await sayWait("תחליף את הדיליי בקלאפ לולהאלה דיליי", /ב-Clap אין דיליי[\s\S]*להוסיף את ValhallaDelay בלי להוריד כלום\?/, 60000);
    await page.locator(".msg.bot button", { hasText: "לא עכשיו" }).last().click();
    if (JSON.stringify(await ins("Clap")) !== JSON.stringify(i0)) throw new Error("the Clap's inserts changed");
    await sayWait("תוסיף קומפרסור לקלאפ", /הוספתי Compressor/, 60000);
    await sayWait("תחליף את הקומפרסור בקלאפ לפרו סי", /להחליף את Compressor ב-Clap ב-FabFilter Pro-C 2\?/, 60000);
    await page.locator(".msg.bot button", { hasText: "להחליף" }).last().click();
    await page.waitForFunction(() => window.__mcu.byName("Clap").inserts.includes("FabFilter Pro-C 2"), null, { timeout: 90000 });
    if ((await ins("Clap")).includes("Compressor")) throw new Error("the Compressor is still there: " + (await ins("Clap")));
    for (const re of [/ביטלתי: FabFilter Pro-C 2/, /ביטלתי: הסרת Compressor/, /ביטלתי/]) await sayWait("בטל", re, 60000);
    if (JSON.stringify(await ins("Clap")) !== JSON.stringify(i0)) throw new Error("the Clap's inserts after undo: " + (await ins("Clap")));
    // moving an effect (it was only added to the other channel) and copying a channel's effects (it ran Edit > Copy)
    const sn0 = await ins("Snare"), runs0 = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
    await sayWait("תוסיף קומפרסור לקלאפ", /הוספתי Compressor/, 60000);
    await sayWait("תעביר את הקומפרסור מהקלאפ לסנר", /להעביר את Compressor מ-Clap ל-Snare\?/, 60000);
    await page.locator(".msg.bot button", { hasText: "להעביר" }).last().click();
    await page.waitForFunction(() => !window.__mcu.byName("Clap").inserts.includes("Compressor"), null, { timeout: 90000 });
    if ((await ins("Snare")).filter((x) => x === "Compressor").length !== sn0.filter((x) => x === "Compressor").length + 1) throw new Error("not on the Snare: " + (await ins("Snare")));
    for (const re of [/ביטלתי: הסרת Compressor מ-Clap/, /ביטלתי: Compressor ב-Snare/, /ביטלתי: Compressor ב-Clap/]) await sayWait("בטל", re, 60000);
    if (JSON.stringify(await ins("Snare")) !== JSON.stringify(sn0) || JSON.stringify(await ins("Clap")) !== JSON.stringify(i0)) throw new Error("after undo: " + (await ins("Clap")) + " / " + (await ins("Snare")));
    await sayWait("תוסיף דיליי לקלאפ", /הוספתי StereoDelay/, 60000);
    await sayWait("תעתיק את האפקטים של הקלאפ לסנר", /להוסיף ל-Snare את האפקטים של Clap: .*StereoDelay\?/, 60000);
    await page.locator(".msg.bot button", { hasText: "להוסיף" }).last().click();
    await page.waitForFunction(() => [...document.querySelectorAll(".msg.bot")].slice(-1)[0].innerText.match(/(סיימתי|עצרתי)/), null, { timeout: 180000 });
    if (!/סיימתי/.test(await page.evaluate(() => [...document.querySelectorAll(".msg.bot")].slice(-1)[0].innerText))) throw new Error("the copy stopped");
    if (!(await ins("Snare")).includes("StereoDelay") || JSON.stringify((await ins("Clap")).filter((x) => x !== "StereoDelay")) !== JSON.stringify(i0)) throw new Error("the copy: " + (await ins("Clap")) + " / " + (await ins("Snare")));
    if ((await page.evaluate((k) => (window.__mcu.S.menuRuns || []).slice(k), runs0)).some((r) => /Edit > Copy/.test(r))) throw new Error("Edit > Copy was run");
    for (let k = 0; k < 8 && JSON.stringify(await ins("Snare")) !== JSON.stringify(sn0); k++) await sayWait("בטל", /ביטלתי/, 60000);
    await sayWait("בטל", /ביטלתי: StereoDelay ב-Clap/, 60000);
    if (JSON.stringify(await ins("Snare")) !== JSON.stringify(sn0) || JSON.stringify(await ins("Clap")) !== JSON.stringify(i0)) throw new Error("after undo 2: " + (await ins("Clap")) + " / " + (await ins("Snare")));
  });
  await check("verb sweep (mock probe): real verbs one letter from a command verb are kept (תפריד became תוריד, תיישר תייצר, תגמור תשמור, תחליק תדליק…); תיישר quantizes, תחליש lowers, 'תעצור את ההקלטה' stops (not learned), 'תספור את הערוצים' counts", async () => {
    const bad = await page.evaluate(() => ["תיצור", "תייצר", "תפריד", "תחליש", "תיישר", "תספור", "תגזור", "תגמור", "תחליק"].filter((w) => fixVerbs(" " + w + " את הקיק ").trim().split(" ")[0] !== w));
    if (bad.length) throw new Error("corrected: " + bad.join(", "));
    const runs = (n) => page.evaluate((k) => (window.__mcu.S.menuRuns || []).slice(k), n);
    const k = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
    await sayWait("תיישר את הקלאפ", /Edit ← Quantize ב-Clap/, 60000);
    if (!(await runs(k)).includes("Edit > Quantize")) throw new Error("no Quantize: " + JSON.stringify(await runs(k)));
    await sayWait("בטל", /ביטלתי/, 60000);
    const f0 = await page.evaluate(() => window.__mcu.byName("Clap").fader);
    await sayWait("תחליש את הקלאפ", /Clap: .*→/, 60000);
    if (!((await page.evaluate(() => window.__mcu.byName("Clap").fader)) < f0)) throw new Error("the Clap was not lowered");
    await sayWait("בטל", /ביטלתי/, 60000);
    if ((await page.evaluate(() => window.__mcu.byName("Clap").fader)) !== f0) throw new Error("the Clap's fader after undo");
    const k2 = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
    await sayWait("תעצור את ההקלטה", /עצרתי/, 30000);
    await sayWait("תספור את הערוצים", /\d+ ערוצים/, 30000);
    if ((await runs(k2)).length) throw new Error("ran " + JSON.stringify(await runs(k2)));
  });
  await check("cursor words 2 (mock probe): 'תשים את הסמן בתיבה 33' moves the cursor there and 'באיזה תיבה אני' reads it (both not learned); 'תנעל את הקלאפ' locks the Clap's events (it locked what was selected) and 'תוריד את הסנר חצי טון' selects the Snare's events for Transpose Setup", async () => {
    await sayWait("תשים את הסמן בתיבה 33", /הסמן עבר לתיבה 33/, 60000);
    if ((await page.evaluate(() => window.__mcu.S.pos[0])) !== 33) throw new Error("the cursor is at " + (await page.evaluate(() => window.__mcu.S.pos.join("."))));
    await sayWait("באיזה תיבה אני", /תיבה 33/, 60000);
    await sayWait("תעמיד את הסמן על בר 1", /הסמן עבר לתיבה 1/, 60000);
    const k = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
    await sayWait("תנעל את הקלאפ", /Edit ← Lock ב-Clap/, 60000);
    const r = await page.evaluate((n) => (window.__mcu.S.menuRuns || []).slice(n), k);
    if (r.indexOf("Edit > Select > All on Selected Tracks") < 0 || r.indexOf("Edit > Lock...") < r.indexOf("Edit > Select > All on Selected Tracks")) throw new Error("ran " + JSON.stringify(r));
    await sayWait("בטל", /ביטלתי/, 60000);
    const k2 = await page.evaluate(() => (window.__mcu.S.menuRuns || []).length);
    try {
      await sayWait("תוריד את הסנר חצי טון", /Transpose Setup[\s\S]*-1/, 60000);
      const r2 = await page.evaluate((n) => (window.__mcu.S.menuRuns || []).slice(n), k2);
      if (r2.indexOf("Edit > Select > All on Selected Tracks") < 0 || r2.indexOf("MIDI > Transpose Setup...") < r2.indexOf("Edit > Select > All on Selected Tracks")) throw new Error("ran " + JSON.stringify(r2));
    } finally { await page.evaluate(() => { const S = window.__mcu.S; S.openWindows = (S.openWindows || []).filter((w) => !/Transpose/i.test(w)); if (S.dialog && /Transpose/i.test(S.dialog.title)) S.dialog = null; }); }
  });
  await check("channel words (mock probe): 'תעשה עוד ערוץ כמו הקלאפ' duplicates the Clap (an empty audio track was made), 'תחליף את הליד לסרום' says where and offers a Serum channel (not learned), 'תוציא את הסנר לאאוט 3-4' is the output (it asked to delete the Snare)", async () => {
    const names = () => page.evaluate(() => window.__mcu.S.tracks.map((t) => t.name).join("|"));
    const n0 = await names();
    await sayWait("תעשה עוד ערוץ כמו הקלאפ", /Duplicate Tracks ב-Clap/, 60000);
    if (!(await names()).includes("Clap (D)")) throw new Error("no copy of the Clap: " + (await names()));
    await sayWait("בטל", /ביטלתי: Duplicate Tracks/, 60000);
    if ((await names()) !== n0) throw new Error("after undo: " + (await names()));
    await sayWait("תחליף את הליד לסרום", /להחליף את הכלי בערוץ .*Inspector[\s\S]*Serum[\s\S]*לפתוח במקום זה ערוץ חדש עם Serum\?/, 60000);
    await page.locator(".msg.bot button", { hasText: "לא עכשיו" }).last().click();
    if ((await names()) !== n0) throw new Error("the channels changed: " + (await names()));
    await sayWait("תוציא את הסנר לאאוט 3-4", /Output של Snare/, 60000);
    if (await page.locator(".msg.bot").last().locator("button", { hasText: "מחיקה" }).count()) throw new Error("a delete was asked");
    if ((await names()) !== n0) throw new Error("the channels changed 2: " + (await names()));
  });
  await check("take-out words (mock probe): 'תוציא' deletes no channel: a solo or mute taken off, the song exported, a channel alone asked mute or delete ('תוציא סולו מהבס', 'תוציא את הבס מהמיוט', 'תוציא לי את השיר', 'תסיר את המיוט מהבס', 'תעיף את הסולו מהקיק', 'תסיר את הפאן מהבס', 'תסיר את החימוש' each asked to delete one)", async () => {
    const names = () => page.evaluate(() => window.__mcu.S.tracks.map((t) => t.name).join("|"));
    const n0 = await names();
    await sayWait("סולו לקלאפ", /Clap: solo = On/, 30000);
    await sayWait("תוציא סולו מהקלאפ", /Clap: solo = Off/, 30000);
    await sayWait("תשתיק את הקלאפ", /Clap: mute = On/, 30000);
    await sayWait("תוציא את הקלאפ מהמיוט", /Clap: mute = Off/, 30000);
    // any remove verb: "תסיר את המיוט מהבס" and "תעיף את הסולו מהקיק" asked to delete the channel too
    await sayWait("תשתיק את הקלאפ", /Clap: mute = On/, 30000);
    await sayWait("תסיר את המיוט מהקלאפ", /Clap: mute = Off/, 30000);
    await sayWait("סולו לקלאפ", /Clap: solo = On/, 30000);
    await sayWait("תעיף את הסולו מהקלאפ", /Clap: solo = Off/, 30000);
    // a pan, a lock, a record arm or a colour taken off (the pan and the lock asked to delete the channel)
    await sayWait("תזיז את הקלאפ 30 ימינה", /Clap: Pan .*→ ימינה 30/, 30000);
    await sayWait("תסיר את הפאן מהקלאפ", /Clap: Pan .*→ מרכז/, 30000);
    await sayWait("תסיר את הנעילה מהקלאפ", /להסיר נעילה Copilot עוד לא יודע/, 30000);
    await sayWait("תסיר את הצבע מהקלאפ", /לא בטוח מה להסיר מ-Clap/, 30000);
    await sayWait("תחמש את הקלאפ", /Clap: rec = On/, 30000);
    await sayWait("תסיר את החימוש מהקלאפ", /Clap: rec = Off/, 30000);
    try {
      await sayWait("תוציא לי את השיר", /Export ← Audio Mixdown/, 60000);
    } finally { await page.evaluate(() => { const S = window.__mcu.S; S.openWindows = (S.openWindows || []).filter((w) => !/Audio Mixdown/i.test(w)); if (S.dialog && /Mixdown/i.test(S.dialog.title)) S.dialog = null; }); }
    await sayWait("תוציא את הקלאפ", /להוציא את Clap: להשתיק אותו .* או למחוק את הערוץ\?/, 30000);
    await page.locator(".msg.bot button", { hasText: "לא עכשיו" }).last().click();
    if ((await names()) !== n0) throw new Error("the channels changed: " + (await names()));
    if (await page.evaluate(() => window.__mcu.byName("Clap").mute || window.__mcu.byName("Clap").solo)) throw new Error("the Clap is left muted or soloed");
  });
  await check("transport and view words (mock probe): 'תגדיל את הזום' zooms in (not learned), Precount switched by its button, read back and undone, the record button never pressed (only described), a click that lands on Click puts the metronome back, 'תגדיל/תקטין את הקלאפ' is its volume (not learned), the Key Editor for a named channel says its events were selected (it said to select a part first)", async () => {
    await sayWait("תגדיל את הזום", /Zoom In/, 30000);
    await sayWait("תקטין את הזום", /Zoom Out/, 30000);
    await sayWait("תגדיל את הערוצים", /Zoom In Tracks/, 30000);
    const rec0 = await page.evaluate(() => window.__mcu.S.recordPresses || 0);
    await page.evaluate(() => { window.__mcu.S.precount = false; });
    try {
      await sayWait("תעשה ספירה לפני הקלטה", /\(Precount\) דלוקה\. ההקלטה לא התחילה/, 30000);
      if (!(await page.evaluate(() => window.__mcu.S.precount))) throw new Error("precount not on");
      await sayWait("יש ספירה?", /\(Precount\) דלוקה/, 30000);
      await sayWait("תעשה ספירה לפני הקלטה", /דלוקה כבר/, 30000);
      await sayWait("תכבה את הספירה", /\(Precount\) כבויה/, 30000);
      if (await page.evaluate(() => window.__mcu.S.precount)) throw new Error("precount not off");
      await sayWait("בטל", /ביטלתי: כיבוי ה-Precount/, 30000);
      if (!(await page.evaluate(() => window.__mcu.S.precount))) throw new Error("the undo didn't turn the precount back on");
      // Click drawn further right than measured: the click lands on it, the metronome is put back, the precount kept
      const m0 = await page.evaluate(() => window.__mcu.S.metronome);
      await page.evaluate(() => { window.__mcu.S.clickShift = 31; });
      await sayWait("תכבה את הספירה", /פגעה בכפתור המטרונום[\s\S]*החזרתי את המטרונום/, 30000);
      if ((await page.evaluate(() => window.__mcu.S.metronome)) !== m0) throw new Error("the metronome was left changed");
      if (!(await page.evaluate(() => window.__mcu.S.precount))) throw new Error("the precount changed");
      if ((await page.evaluate(() => window.__mcu.S.recordPresses || 0)) !== rec0) throw new Error("record was pressed");
    } finally { await page.evaluate(() => { const S = window.__mcu.S; S.clickShift = 0; S.precount = false; }); }
    // "תגדיל את הבס" lowered it at first (the direction test missed "תגדיל")
    const vol = async (say0, up) => {
      await sayWait(say0, /Clap: -?[\d.]+ → ≈-?[\d.]+ dB/, 30000);
      const r = await page.evaluate(() => [...document.querySelectorAll(".msg.bot")].map((m) => m.textContent).filter((x) => /Clap: -?[\d.]+ → ≈/.test(x)).pop());
      const m = String(r).match(/Clap: (-?[\d.]+) → ≈(-?[\d.]+) dB/);
      if (!m || (up ? +m[2] <= +m[1] : +m[2] >= +m[1])) throw new Error(`${say0}: ${m ? m[0] : r}`);
      await sayWait("בטל", /ביטלתי/, 30000);
    };
    await vol("תגדיל את הקלאפ", true);
    await vol("תקטין את הקלאפ ב-3", false);
    await sayWait("תפתח קי אדיטור לקלאפ", /סימנתי את הקטעים ב-Clap[\s\S]*לא נפתח חלון[\s\S]*Lower Zone/, 30000);
  });
  await check("producer words (mock probe): 'תשכפל את הקלאפ 3 פעמים' makes three copies and one 'בטל' takes all three back (one copy, said done), 'פעמיים' is two, 'תעשה באונס לבס' renders it in place and 'באונס לשיר' is the mixdown (not learned), 'תסדר … בתיקייה' is the folder (not learned)", async () => {
    const names = () => page.evaluate(() => window.__mcu.S.tracks.map((t) => t.name));
    const n0 = (await names()).length, copies = async () => (await names()).filter((n) => n === "Clap (D)").length;
    const c0 = await copies();
    await sayWait("תשכפל את הקלאפ 3 פעמים", /Duplicate Tracks ב-Clap, 3 עותקים/, 60000);
    if ((await copies()) !== c0 + 3) throw new Error("copies: " + JSON.stringify(await names()));
    await sayWait("בטל", /ביטלתי: Duplicate Tracks/, 60000);
    if ((await names()).length !== n0) throw new Error("not all copies taken back: " + JSON.stringify(await names()));
    await sayWait("תשכפל את הקלאפ פעמיים", /Duplicate Tracks ב-Clap, 2 עותקים/, 60000);
    await sayWait("בטל", /ביטלתי: Duplicate Tracks/, 60000);
    if ((await names()).length !== n0) throw new Error("the two copies stayed: " + JSON.stringify(await names()));
    await sayWait("תעשה באונס לקלאפ", /Render in Place[\s\S]*ב-Clap/, 30000);
    try {
      await sayWait("תעשה באונס לשיר", /Export ← Audio Mixdown/, 30000);
    } finally { await page.evaluate(() => { const S = window.__mcu.S; S.openWindows = (S.openWindows || []).filter((w) => !/Audio Mixdown/i.test(w)); if (S.dialog && /Mixdown/i.test(S.dialog.title)) S.dialog = null; }); }
    await sayWait("תסדר את הקלאפ והסנר בתיקייה", /Move Selected Tracks to New Folder/, 30000);
    if ((await names()).length !== n0) throw new Error("the channels changed: " + JSON.stringify(await names()));
  });
  await check("an except list (mock probe): 'תשתיק הכל חוץ מהקיק והבס' leaves both out (the Bass was muted too), a list with a comma and an amount, and 'תחזיר את כל הערוצים' asks, then takes the solo and every mute off (it listed the channels)", async () => {
    const T = (n) => page.evaluate((x) => window.__mcu.byName(x), n);
    try {
      await sayWait("תשתיק הכל חוץ מהקיק והבס", /Clap: mute = On/, 30000);
      if ((await T("Kick")).mute || (await T("Bass")).mute) throw new Error("the Kick or the Bass was muted");
      if (!(await T("Hats")).mute) throw new Error("the Hats were not muted");
      await sayWait("סולו לסנר", /Snare: solo = On/, 30000);
      await sayWait("תחזיר את כל הערוצים", /לבטל מיוט וסולו לכולם\?/, 30000);
      await page.locator(".msg.bot button", { hasText: "לבטל מיוט וסולו לכולם" }).last().click();
      await page.waitForFunction(() => !window.__mcu.S.tracks.some((t) => t.mute || t.solo), null, { timeout: 60000 })
        .catch(async () => { throw new Error("still muted or soloed: " + (await page.evaluate(() => window.__mcu.S.tracks.filter((t) => t.mute || t.solo).map((t) => t.name).join(", ")))); });
      const f0 = await page.evaluate(() => Object.fromEntries(window.__mcu.S.tracks.map((t) => [t.name, t.fader])));
      await sayWait("תוריד את כל הערוצים חוץ מהסנר, הקלאפ והתופים ב-2", /Volume/, 60000);
      const f1 = await page.evaluate(() => Object.fromEntries(window.__mcu.S.tracks.map((t) => [t.name, t.fader])));
      for (const n of ["Snare", "Clap", "Kick", "Hats"]) if (f1[n] !== f0[n]) throw new Error(`${n} changed`);
      if (!(f1["Lead Synth"] < f0["Lead Synth"])) throw new Error("the Lead Synth was not lowered");
      await sayWait("בטל", /ביטלתי/, 60000);
    } finally { await page.evaluate(() => { window.__mcu.S.tracks.forEach((t) => { t.mute = false; t.solo = false; }); window.__mcu.feedback(true); }); }
  });
  await check("explanations (mock probe): 'מה זה סייד צ'יין' and other studio words explained, changing nothing (not learned), 'כמה ערוצי אפקט יש' counts the FX channels (not learned), 'מה זה הקלאפ' is the Clap's summary (not learned)", async () => {
    // reading a channel's inserts selects it (as "מה יש על" always has): the mix itself is compared
    const mix = () => page.evaluate(() => JSON.stringify(window.__mcu.S.tracks.map((t) => [t.name, t.fader, t.pan, t.mute, t.solo, t.rec, t.inserts, t.sends])));
    const st0 = await mix();
    await sayWait("מה זה סייד צ'יין?", /סייד-צ'יין: .*קומפרסור על הבס/, 30000);
    await sayWait("תסביר לי מה זה קומפרסור", /קומפרסור: .*Threshold/, 30000);
    await sayWait("מה זה ה-EQ", /EQ: אקולייזר/, 30000);
    await sayWait("what is a limiter", /לימיטר: /, 30000);
    await sayWait("מה זה לייטנסי", /לייטנסי: .*באפר/, 30000);
    await sayWait("כמה ערוצי אפקט יש", /(ערוץ אפקט אחד|ערוצי אפקט): .*FX|אין ערוצי אפקט/, 30000);
    await sayWait("מה זה הקלאפ", /Clap:[\s\S]*ווליום/, 30000);
    if ((await mix()) !== st0) throw new Error("an explanation changed the project");
  });
  await check("a track with no name (a MIDI or SysEx track Cubase shows blank) keeps its place: the list counts it and the channels after it are still found", async () => {
    await page.evaluate(() => { const S = window.__mcu.S; S.tracks.splice(3, 0, window.__mcu.mk("", "midi")); window.__mcu.feedback(true); });
    try {
      await sayWait("אילו ערוצים יש בפרויקט?", /בלי שם/);
      await sayWait("תשתיק את ההיי האטס", /Hats: mute = On/);
      if (!(await page.evaluate(() => window.__mcu.byName("Hats").mute))) throw new Error("Hats not muted");
      await sayWait("תבטל מיוט להיי האטס", /Hats: mute = Off/);
    } finally {
      await page.evaluate(() => { const S = window.__mcu.S; const i = S.tracks.findIndex((t) => t.name === ""); if (i >= 0) S.tracks.splice(i, 1); window.__mcu.feedback(true); });
      await sayWait("אילו ערוצים יש בפרויקט?", /Kick/);
    }
  });
  await check("a channel's whole name with an effect in it ('FX 9-StereoDelay'): effects go on it by their own name, and deleting it asks about that one channel", async () => {
    await sayWait("תפתח ערוץ אפקט עם דיליי", /FX \d+-StereoDelay/);
    const nm = await page.evaluate(() => window.__mcu.S.tracks.filter((t) => /^FX \d+-StereoDelay$/.test(t.name)).map((t) => t.name).pop());
    if (!nm) throw new Error("no FX n-StereoDelay channel");
    const ins = () => page.evaluate((n) => window.__mcu.S.tracks.find((t) => t.name === n).inserts.filter(Boolean), nm);
    await sayWait(`תוסיף קומפרסור ל-${nm}`, /Compressor/);
    if (!(await ins()).includes("Compressor")) throw new Error("no Compressor: " + (await ins()));
    await sayWait(`תמחק את הקומפרסור מ-${nm}`, /הסרתי את Compressor/);
    if (!(await ins()).includes("StereoDelay")) throw new Error("StereoDelay was removed: " + (await ins()));
    await sayWait(`תמחק את הערוץ ${nm}`, new RegExp("למחוק את " + nm.replace(/[-]/g, "\\-") + "\\?"));
    await page.locator(".msg.bot button", { hasText: "ביטול" }).last().click();
  });
  await check("local intents (no model, no network): loose phrasings run, a likely one is asked first and then remembered, out of scope is said; nothing leaves the machine", async () => {
    const net = []; const onReq = (r) => { if (/^https?:/.test(r.url())) net.push(r.url()); }; page.on("request", onReq);
    await sayWait("תעשה שהקיק לא יישמע בכלל", /Kick: mute = On/);
    await sayWait("תבטל מיוט לקיק", /Kick: mute = Off/);
    // with a copy "Bass (D)" in the project (a full run) it asks which one
    await sayWait("רק הבס שיתנגן", /Bass: solo = On|על איזה/);
    if (await page.evaluate(() => /על איזה/.test([...document.querySelectorAll(".msg.bot")].pop().textContent))) { await page.locator(".msg.bot button", { hasText: /^Bass$/ }).last().click(); await page.waitForFunction(() => [...document.querySelectorAll(".msg.bot")].some((m) => /Bass: solo = On/.test(m.textContent)), null, { timeout: 30000 }); }
    if (await page.evaluate(() => (window.__mcu.byName("Bass (D)") || {}).solo)) throw new Error("the copy was soloed");
    await sayWait("בטל", /ביטלתי/);
    // likely, not sure: asked, with the next guess; "לא" does nothing and keeps it to learn
    await sayWait("אני לא רוצה לשמוע את ההיי האטס", /לא בטוח שהבנתי[\s\S]*תשתיק את Hats/);
    await sayWait("לא", /לא עשיתי כלום/);
    await sayWait("אני לא רוצה לשמוע את ההיי האטס", /לא בטוח שהבנתי/);
    await page.locator(".msg button[data-pend][data-val='0']:not([disabled])").last().click();
    await page.waitForFunction(() => /Hats: mute = On/.test([...document.querySelectorAll(".msg.bot")].pop().innerText), null, { timeout: 30000 });
    await sayWait("תבטל מיוט ל- Hats", /Hats: mute = Off/);
    // the answer is remembered: the same words run without asking
    await sayWait("אני לא רוצה לשמוע את ההיי האטס", /Hats: mute = On/);
    await sayWait("בטל", /ביטלתי/);
    await sayWait("תכין לי קפה", /מחוץ למה ש-Copilot עושה/);
    page.off("request", onReq);
    if (net.length) throw new Error("network: " + net.join(", "));
  });
  await check("menu phrasings said as what they do (record modes, close gaps) and words with an apostrophe (מרג', לוג'יקל)", async () => {
    for (const [say, path] of [["שכל הקלטה תחליף את הקודמת", "Audio Record Mode > Replace"], ["תקליט מידי במצב מרג'", "MIDI Record Mode > Merge"],
      ["תתחיל להקליט מהסמן", "Start Recording at Project Cursor"], ["תסגור רווחים בין אירועים", "Close Gaps (Crossfade)"], ["תפתח את הלוג'יקל", "Logical Editor"], ["תמצא קבצים חסרים", "Find Missing Files"], ["שהווידאו יעקוב אחרי העריכה", "Use Video Follows Edit Mode"],
      ["תריץ את המאקרו Zoom to Project", "Zoom to Project"]]) {
      await sayWait(say, new RegExp(path.replace(/[()]/g, ".").split(" > ").pop()), 30000);
    }
    await sayWait("תריץ את המאקרו זום לפרויקט", /איזה מאקרו להריץ/, 30000); await sayWait("ביטול", /לא הרצתי/, 30000);
    await sayWait("תכין לארכיון", /Prepare Archive\?/, 30000); await sayWait("ביטול", /לא הרצתי/, 30000);
  });
  await check("the inventory's phrasings: a setting opens its window and says where; menu items beat the tempo/metronome routes", async () => {
    const runs = () => page.evaluate(() => (window.__mcu.S.menuRuns || []).slice());
    let k = (await runs()).length;
    await page.evaluate(() => { window.__mcu.S.prefPage = "Transport"; window.__mcu.S.pref[136] = true; }); await sayWait("שלא ישאל אותי כשמוחקים טרק", /Display Warning before Deleting Non-Empty Tracks/);
    if (!(await runs()).slice(k).includes("Edit > Preferences...")) throw new Error("Preferences not opened");
    k = (await runs()).length;
    await sayWait("תפתח את הגדרות המטרונום", /Metronome Setup/);
    await sayWait("תוסיף טרק טמפו", /Add Track ← Tempo/);
    await sayWait("תפתח את עורך הטמפו", /Project ← Tempo Track/);
    const r = (await runs()).slice(k);
    if (JSON.stringify(r) !== JSON.stringify(["Transport > Metronome Setup...", "Project > Add Track > Tempo", "Project > Tempo Track"])) throw new Error(JSON.stringify(r));
    await page.evaluate(() => { window.__mcu.S.openWindows = []; });
  });
  await check("live run 35: deleting the last channel is seen (Cubase writes no names then); an unseen delete is still what 'בטל' undoes", async () => {
    await page.waitForTimeout(3500);
    // a project with one track left: the others are kept aside and put back afterwards
    await page.evaluate(() => { const S = window.__mcu.S; window.__keep = S.tracks.slice(0, -1); S.tracks = S.tracks.slice(-1); S.silentWhenEmpty = true; S.staleDelete = true; window.__mcu.feedback(); });
    await page.waitForTimeout(3500);
    await sayWait("תעיף את ערוץ 1", /למחוק את/);
    await page.locator("button.btn.danger", { hasText: "מחיקה" }).last().click();
    await page.locator(".msg.bot", { hasText: "נמחק." }).last().waitFor({ timeout: 20000 });
    await sayWait("בטל", /ביטלתי: מחיקת ערוץ/, 30000);
    if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== 1) throw new Error("undo didn't bring it back");
    // a delete Copilot can't see: "בטל" still undoes it, not an earlier action
    await page.evaluate(() => { window.__mcu.S.removeDelayMs = 15000; });
    await sayWait("תעיף את ערוץ 1", /למחוק את/);
    await page.locator("button.btn.danger", { hasText: "מחיקה" }).last().click();
    await page.locator(".msg.bot", { hasText: "לא ראיתי שינוי" }).last().waitFor({ timeout: 20000 });
    await page.waitForFunction(() => window.__mcu.S.tracks.length === 0, null, { timeout: 30000 });
    await sayWait("בטל", /מחיקת ערוץ \(לא אומתה\)/, 30000);
    if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== 1) throw new Error("the unseen delete wasn't undone");
    await page.evaluate(() => { const S = window.__mcu.S; S.removeDelayMs = 0; S.silentWhenEmpty = false; S.staleDelete = false; S.tracks = window.__keep.concat(S.tracks); window.__mcu.feedback(); });
  });
  await check("live run 44: with loopMIDI gone, a Mackie request says to restart loopMIDI (no channel question); the menu still works", async () => {
    await page.evaluate(() => { window.__mcu.S.dead = true; });
    await page.waitForTimeout(10500);
    await sayWait("תשתיק את הקיק", /אין חיבור ל-Cubase דרך Mackie Control/, 20000);
    await sayWait("תפתח את הגדרות הפרויקט", /Project Setup/, 20000);
    await page.evaluate(() => { window.__mcu.S.dead = false; window.__mcu.S.openWindows = []; });
  });
  results.push([errors.length ? "FAIL" : "PASS", "no page errors", errors.join(" | ")]);
  await browser.close();
  for (const r of results) console.log(r.join("  "));
  const failed = results.filter((r) => r[0] === "FAIL").length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();

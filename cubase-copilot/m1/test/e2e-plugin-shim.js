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
      if (o.type === "click") fire({ type: "reply", id: o.id, result: U.click(o.title, o.x, o.y) });
      if (o.type === "button") fire({ type: "reply", id: o.id, result: U.button(o.title, o.label) });
      if (o.type === "type") fire({ type: "reply", id: o.id, result: U.type(o.text) });
      if (o.type === "key") fire({ type: "reply", id: o.id, result: U.key(o.key) });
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
const check = async (name, fn) => { try { await fn(); results.push(["PASS", name]); } catch (e) { results.push(["FAIL", name, e.message.split("\n")[0]]); } };

(async () => {
  const browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: 440, height: 760 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript({ content: mockSrc + "\n" + fakeBackend + "\n" + shim });
  await page.goto("file://" + path.join(ROOT, "app/Copilot.html"));
  const until = (expr, ms = 15000) => page.waitForFunction(`(() => { const S = window.__mcu.S; const T = window.__mcu.byName; return ${expr}; })()`, null, { timeout: ms });
  const say = async (t) => { await page.fill("#input", t); await page.press("#input", "Enter"); };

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
    await page.locator(".msg.bot", { hasText: "פתחתי Serum" }).last().waitFor({ timeout: 20000 });
    if (await page.locator(".msg.bot", { hasText: "בשדה Instrument" }).count()) throw new Error("asked the user to pick");
  });
  await check("plain 'תפתח סינת' opens HALion Sonic SE without asking", async () => {
    await say("תפתח סינת");
    await page.waitForFunction(() => window.__mcu.S.tracks.some((t) => t.instrument === "HALion Sonic SE"), null, { timeout: 20000 });
    await page.locator(".msg.bot", { hasText: "פתחתי HALion Sonic SE" }).last().waitFor({ timeout: 20000 });
  });
  await check("an instrument Cubase doesn't have: dialog cancelled, clear message, no track", async () => {
    const n = await page.evaluate(() => window.__mcu.S.tracks.length);
    await say("תפתח סינת Zebra2");
    await page.locator(".msg.bot", { hasText: "לא מצאתי את zebra2" }).last().waitFor({ timeout: 20000 });
    if (await page.evaluate(() => window.__mcu.S.dialog)) throw new Error("dialog left open");
    if ((await page.evaluate(() => window.__mcu.S.tracks.length)) !== n) throw new Error("a track was added");
  });
  await check("unknown request is saved through the plugin (requests-to-teach.jsonl)", async () => {
    await say("תעשה לי משהו מוזר"); await page.waitForFunction(() => (window.__logged || []).some((l) => l.includes("תעשה לי משהו מוזר")), null, { timeout: 10000 });
  });
  results.push([errors.length ? "FAIL" : "PASS", "no page errors", errors.join(" | ")]);
  await browser.close();
  for (const r of results) console.log(r.join("  "));
  const failed = results.filter((r) => r[0] === "FAIL").length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();

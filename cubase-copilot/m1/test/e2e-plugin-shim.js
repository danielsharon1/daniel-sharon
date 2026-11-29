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
  await check("lists 12 tracks", async () => { await page.waitForFunction(() => window.__copilot.P.channels.length === 12, null, { timeout: 10000 }); });
  await check("mute kick (LED round trip through the bridge)", async () => { await say("תשתיק את הקיק"); await until(`T("Kick").mute === true`); });
  await check("reverb on vocal via Plug-Ins mode", async () => { await say("תשים רוורב על הווקאל"); await until(`T("Vocal Chop").inserts[0] === "RoomWorks"`); });
  await check("HALion Sonic SE in the rack", async () => { await say("תפתח סינת"); await until(`S.rack.indexOf("HALion Sonic SE") >= 0`); });
  results.push([errors.length ? "FAIL" : "PASS", "no page errors", errors.join(" | ")]);
  await browser.close();
  for (const r of results) console.log(r.join("  "));
  const failed = results.filter((r) => r[0] === "FAIL").length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();

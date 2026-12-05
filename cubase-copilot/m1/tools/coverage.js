// Runs every Hebrew phrasing of docs/research/cubase11-feature-inventory.md through Copilot (plugin mode, against the
// mock Cubase) and records what it did: a menu item, a key command, a Mackie button, a settings window, a question,
// or "not learned". Output: m1/tools/out/coverage.json, read by gen.js for docs/CAPABILITIES.md.
// Usage: node m1/tools/classify.js && node m1/tools/coverage.js && node m1/tools/gen.js
const fs = require("fs"), path = require("path");
const T = path.join(__dirname, "..", "test");
const { chromium } = require(require.resolve("playwright", { paths: [T] }));
const src = fs.readFileSync(path.join(T, "e2e-plugin-shim.js"), "utf8");
const fakeBackend = src.match(/const fakeBackend = `([\s\S]*?)`;/)[1];
const shim = fs.readFileSync(path.join(T, "..", "..", "plugin", "Source", "PluginEditor.cpp"), "utf8").match(/R"JS\(([\s\S]*?)\)JS"/)[1];
const mock = fs.readFileSync(path.join(T, "mock-mcu.js"), "utf8");
const rows = JSON.parse(fs.readFileSync(path.join(__dirname, "out", "rows.json"), "utf8"));
const phrase = (he) => String(he || "").replace(/["“”]/g, "").split(/ \/ /)[0].trim();
(async () => {
  const browser = await chromium.launch();
  let page = null;
  const fresh = async () => {
    if (page) await page.close();
    page = await browser.newPage();
    await page.addInitScript({ content: "window.__keyCommands = " + fs.readFileSync(path.join(T, "fixtures/key-commands.json"), "utf8") + ";" });
    await page.addInitScript({ content: "window.__cubaseMenu = " + fs.readFileSync(path.join(T, "fixtures/cubase-menu.json"), "utf8") + ";" });
    await page.addInitScript({ content: mock + "\n" + fakeBackend + "\n" + shim });
    await page.addInitScript({ content: "window.addEventListener(\"load\", () => { if (window.__mcu) window.__mcu.S.sigX = 592; });" });
    await page.goto("file://" + path.join(T, "..", "app", "Copilot.html"));
    await page.waitForFunction(() => window.__copilot && window.__copilot.P.channels.length > 0, null, { timeout: 15000 });
  };
  await fresh();
  const out = [];
  for (const [i, r] of rows.entries()) {
    const text = phrase(r.he);
    if (!text) { out.push({ id: r.id, route: "none" }); continue; }
    if (i % 40 === 0) await fresh();   // keeps state and pending questions from piling up
    const n = await page.locator(".msg.bot").count(), l0 = await page.evaluate(() => window.__copilot.LOG.length);
    await page.fill("#input", text); await page.press("#input", "Enter");
    try { await page.waitForFunction((k) => document.querySelectorAll(".msg.bot").length > k, n, { timeout: 6000 }); } catch (e) {}
    await page.waitForTimeout(400);
    const answer = await page.evaluate((k) => [...document.querySelectorAll(".msg.bot")].slice(k).map((m) => m.innerText.replace(/\s+/g, " ")).join(" | "), n);
    const log = await page.evaluate((k) => window.__copilot.LOG.slice(k).join("\n"), l0);
    const menu = (log.match(/ menu (.+?) \(id/g) || []).map((x) => x.replace(/^ menu | \(id$/g, "")).filter((p) => p !== "Edit > Select > All on Selected Tracks");
    const keys = (log.match(/ keys (\S+?):/) || [])[1];
    let route;
    if (/Copilot עוד לא עושה לבד/.test(answer)) route = "guide";
    else if (/את זה עוד לא למדתי|עוד לא נתמך/.test(answer)) route = "not-learned";
    else if (/ההגדרה נמצאת ב/.test(answer)) route = "setting-window";
    else if (menu.length) route = "menu";
    else if (keys) route = "key";
    else if (/ mcu /.test(log) || /Mackie/.test(answer)) route = "mackie";
    else if (/\?|איזה|איזו|על איזה/.test(answer)) route = "question";
    else route = "other";
    out.push({ id: r.id, text, route, menu, keys: keys || null, answer: answer.slice(0, 200) });
    if (i % 50 === 0) console.log(i, r.id, route);
  }
  fs.writeFileSync(path.join(__dirname, "out", "coverage.json"), JSON.stringify(out, null, 0));
  const count = {}; for (const o of out) count[o.route] = (count[o.route] || 0) + 1;
  console.log(JSON.stringify(count));
  await browser.close();
})();

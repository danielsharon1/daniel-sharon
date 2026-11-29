// End-to-end test of the Cubase 11 path: real Copilot.html against mock-mcu.js (a fake Mackie Control host).
// Usage: node m1/test/e2e-mackie.js [screenshotPath]
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "..");
const mockSrc = fs.readFileSync(path.join(__dirname, "mock-mcu.js"), "utf8");
const results = [];
let page;
const check = async (name, fn) => {
  try { await fn(); results.push(["PASS", name]); }
  catch (e) {
    let ctx = "";
    try { ctx = await page.evaluate(() => [...document.querySelectorAll(".msg")].slice(-3).map((x) => x.innerText.replace(/\s+/g, " ")).join(" / ") + " || tracks: " + window.__mcu.S.tracks.map((t) => t.name + (t.sel ? "*" : "")).join(",")); } catch (_) {}
    results.push(["FAIL", name, e.message.split("\n")[0], ctx]);
  }
};

(async () => {
  const browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: 420, height: 780 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript({ content: mockSrc });
  await page.goto("file://" + path.join(ROOT, "app/Copilot.html"));
  const M = (expr) => page.evaluate(`(() => { const S = window.__mcu.S; const T = window.__mcu.byName; return ${expr}; })()`);
  const until = (expr, ms = 8000) => page.waitForFunction(`(() => { const S = window.__mcu.S; const T = window.__mcu.byName; return ${expr}; })()`, null, { timeout: ms });
  const say = async (text) => { await page.fill("#input", text); await page.press("#input", "Enter"); };
  const botHas = (text, ms = 8000) => page.locator(".msg.bot", { hasText: text }).last().waitFor({ timeout: ms });

  await check("connects through Mackie Control", async () => {
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("Mackie"), null, { timeout: 10000 });
  });
  await check("enumerates all 12 tracks across clamped banks", async () => {
    await page.waitForFunction(() => window.__copilot.P.channels.length === 12, null, { timeout: 10000 });
    const t = await page.evaluate(() => window.__copilot.P.channels.map((c) => c.title).join("|"));
    if (t !== "Kick|Bass|Lead S|Pad Sy|Hats|Vocal|FX Ris|HN2_ki|TB-303|Snare|Clap|Perc L") throw new Error(t);
  });
  await check("answers Cubase's device query", async () => {
    await page.evaluate(() => window.__mcu.emit([0xF0, 0, 0, 0x66, 0x14, 0x00, 0xF7]));
    await until(`S.log.some(m => m[0] === 0xF0 && m[5] === 0x01)`);
  });
  await check("bass −3 dB (approximate, fader moves to model position)", async () => {
    const want = await page.evaluate(() => Math.round(window.__copilot.dbToPos(window.__copilot.posToDb(0.7) - 3) * 16383));
    await say("תנמיך את הבס ב-3");
    await until(`Math.abs(T("Bass").fader - ${want}) < 3`);
    await botHas("≈");
  });
  await check("undo restores bass fader", async () => { await say("בטל"); await until(`T("Bass").fader === ${Math.round(0.7 * 16383)}`); await botHas("ביטלתי"); });
  await check("mute TB-303 in the second bank, LED-verified", async () => { await say("תשתיק את 303"); await until(`T("TB-303 01").mute === true`); await botHas("mute = On"); });
  await check("unmute it", async () => { await say("תבטל מיוט ל-303"); await until(`T("TB-303 01").mute === false`); });
  await check("solo vocal", async () => { await say("סולו לווקאל"); await until(`T("Vocal Chop").solo === true`); });
  await check("pan pad left 50, closed loop on LCD", async () => { await say("תזיז את הפד שמאלה"); await until(`T("Pad Synth").pan === -50`); });
  await check("play / stop with LED", async () => { await say("תנגן"); await until(`S.playing === true`); await say("עצור"); await until(`S.playing === false`); });
  await check("save", async () => { await say("תשמור"); await until(`S.saved === true`); });
  await check("add audio track via F1 and verify; rename falls back to guide", async () => {
    await say("תפתח ערוץ אודיו בשם Vocal 2");
    await until(`S.tracks.length === 13`, 15000);
    await botHas("נוצר ערוץ", 15000);
    await botHas("לחיצה כפולה", 15000);
  });
  await check("undo removes the new track", async () => { await say("בטל"); await until(`S.tracks.length === 12`, 15000); await botHas("ביטלתי", 15000); });
  await check("reverb on vocal → guide, MixConsole (F8), verified from Plug-In display", async () => {
    await say("תשים רוורב על הווקאל");
    await until(`S.mixerOpened === true`);
    await page.locator(".msg.bot button", { hasText: "סיימתי" }).last().waitFor();
    await page.evaluate(() => { window.__mcu.byName("Vocal Chop").inserts = ["RoomWorks"]; });
    await page.locator(".msg.bot button", { hasText: "סיימתי" }).last().click();
    await botHas("אומת");
    await until(`S.mode === "pan"`);
  });
  await check("delete named track asks first, selects it, then undo", async () => {
    await say("תמחק את הקלאפ");
    await page.locator(".msg.bot button", { hasText: "מחיקה" }).last().click();
    await until(`!T("Clap")`, 15000); await botHas("נמחק", 15000);
    await say("בטל"); await until(`!!T("Clap")`, 15000);
  });
  await check("diagnostics pass; Mackie tools visible", async () => {
    await page.click('.tab[data-view="diag"]'); await page.click("#runChecks");
    await page.locator("#checks li", { hasText: "הבדיקה הסתיימה" }).waitFor({ timeout: 20000 });
    const bad = await page.locator("#checks li.bad").allInnerTexts(); if (bad.length) throw new Error(bad.join(" | "));
    if (await page.locator("#mackieTools").isHidden()) throw new Error("tools hidden");
  });
  await check("display-mode snapshot is read-only and returns to Pan", async () => {
    const before = await M(`JSON.stringify(S.tracks)`);
    await page.click("#lcdModes"); await page.locator("#checks li", { hasText: "נשמר" }).waitFor({ timeout: 15000 });
    if (before !== (await M(`JSON.stringify(S.tracks)`))) throw new Error("project changed");
    await until(`S.mode === "pan"`);
  });
  await check("write test toggles mute and restores", async () => {
    await page.click("#writeTest"); await page.locator("#checks li", { hasText: "החזרה" }).waitFor({ timeout: 10000 });
    const bad = await page.locator("#checks li.bad").allInnerTexts(); if (bad.length) throw new Error(bad.join(" | "));
    if (await M(`T("Kick").mute`)) throw new Error("mute left on");
  });
  await check("custom port names (Windows MIDI Services loopback) via the port picker", async () => {
    const p2 = await browser.newPage();
    p2.on("pageerror", (e) => errors.push("p2: " + e.message));
    await p2.addInitScript({ content: 'window.__MCU_PORT_NAMES = { in: "Default App Loopback (A)", out: "Default App Loopback (A)" };' + mockSrc });
    await p2.goto("file://" + path.join(ROOT, "app/Copilot.html"));
    await p2.waitForFunction(() => document.querySelector("#status").textContent.includes("לא נמצאו"), null, { timeout: 8000 });
    await p2.click('.tab[data-view="diag"]'); await p2.click("#portsBox summary");
    await p2.selectOption("#mcuInSel", "Default App Loopback (A)"); await p2.selectOption("#mcuOutSel", "Default App Loopback (A)");
    await p2.click("#savePorts");
    await p2.waitForFunction(() => document.querySelector("#status").textContent.includes("Mackie"), null, { timeout: 10000 });
    await p2.close();
  });
  if (process.argv[2]) { await page.click('.tab[data-view="chat"]'); await page.screenshot({ path: process.argv[2] }); }
  results.push([errors.length ? "FAIL" : "PASS", "no page errors", errors.join(" | ")]);
  await browser.close();
  for (const r of results) console.log(r.join("  "));
  const failed = results.filter((r) => r[0] === "FAIL").length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();

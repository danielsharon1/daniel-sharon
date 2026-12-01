// End-to-end test: real Copilot.html + real Copilot_Bridge.js against mock-cubase.js in one Chromium page.
// Usage: node m1/test/e2e.js [screenshotPath]   (needs: npm i acorn  — used to prove the script is pure ES5)
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "..");
const scriptSrc = fs.readFileSync(path.join(ROOT, "cubase-script/Copilot/Bridge/Copilot_Bridge.js"), "utf8");
const mockSrc = fs.readFileSync(path.join(__dirname, "mock-cubase.js"), "utf8");
const results = [];
const check = async (name, fn) => { try { await fn(); results.push(["PASS", name]); } catch (e) { results.push(["FAIL", name, e.message.split("\n")[0]]); } };

(async () => {
  await check("bridge script is valid ES5 (Cubase's Duktape engine)", async () => {
    let acorn; try { acorn = require(process.env.ACORN || "acorn"); } catch (e) { throw new Error("acorn not installed"); }
    acorn.parse(scriptSrc, { ecmaVersion: 5, sourceType: "script" });
  });

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 420, height: 760 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript({ content: mockSrc + `\nwindow.addEventListener("DOMContentLoaded", () => window.__mockCubase.boot(${JSON.stringify(scriptSrc)}));` });
  await page.goto("file://" + path.join(ROOT, "app/Copilot.html"));

  const M = (expr) => page.evaluate(`(() => { const S = window.__mockCubase.state; const ch = (t) => S.root.children.find(c => c.title === t); return ${expr}; })()`);
  const until = (expr, ms = 5000) => page.waitForFunction(`(() => { const S = window.__mockCubase.state; const ch = (t) => S.root.children.find(c => c.title === t); return ${expr}; })()`, null, { timeout: ms });
  const say = async (text) => { await page.fill("#input", text); await page.press("#input", "Enter"); };
  const lastBot = () => page.locator(".msg.bot").last().innerText();

  await check("connects: hello with host 16.0.5 and API 1.3", async () => {
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("16.0.5"), null, { timeout: 8000 });
    const s = await page.textContent("#status"); if (!s.includes("1.3")) throw new Error(s);
  });
  await check("lists channels", async () => { await say("אילו ערוצים יש?"); await page.locator(".msg.bot", { hasText: "Vocal Chop" }).waitFor({ timeout: 4000 }); });
  await check("bass −3 dB via display write, read back", async () => { await say("תנמיך את הבס ב-3"); await until(`ch("Bass").params[1025].db === -11`); await page.locator(".rb", { hasText: "-11.00" }).waitFor(); });
  await check("undo restores bass volume", async () => { await say("בטל"); await until(`S.log.slice(-1)[0][0] === "setP"`); await page.locator(".msg.bot", { hasText: "ביטלתי" }).last().waitFor(); });
  await check("mute kick", async () => { await say("תשתיק את הקיק"); await until(`ch("Kick").params[1027].v === 1`); });
  await check("unmute kick", async () => { await say("תבטל מיוט לקיק"); await until(`ch("Kick").params[1027].v === 0`); });
  await check("pan pad left", async () => { await say("תזיז את הפד שמאלה"); await until(`Math.abs(ch("Pad Synth").params[1026].v - 0.25) < 1e-9`); });
  await check("ambiguous synth → clarify → pick Lead", async () => {
    await say("תנמיך את הסינת ב-2");
    const btn = page.locator(".msg.bot button", { hasText: "Lead Synth" }).last(); await btn.waitFor(); await btn.click();
    await until(`ch("Lead Synth").params[1025].db === -12`);
  });
  await check("reverb on vocal → plugin manager load, verified", async () => {
    await say("תשים רוורב על הווקאל");
    await until(`ch("Vocal Chop").children[0].children[0].children.length === 1 && ch("Vocal Chop").children[0].children[0].children[0].title === "RoomWorks"`);
    await page.locator(".msg.bot", { hasText: "טענתי" }).last().waitFor();
  });
  await check("undo unloads the plugin", async () => { await say("בטל"); await until(`ch("Vocal Chop").children[0].children[0].children.length === 0`); });
  await check("plugin by name (non-category)", async () => { await say("תשים Aether-9 על הפד"); await until(`ch("Pad Synth").children[0].children[0].children.length === 1`); });
  await check("list plugins on bass", async () => { await say("אילו פלאגינים על הבס?"); await page.locator(".msg.bot", { hasText: "Magneto II" }).last().waitFor(); });
  await check("add audio track named Vocal 2 (CC → AddTrack, then rename)", async () => {
    await say("תפתח ערוץ אודיו בשם Vocal 2"); await until(`!!ch("Vocal 2")`, 15000);
  });
  await check("rename channel 1 to Kick Main", async () => { await say("תשנה את השם של ערוץ 1 ל-Kick Main"); await until(`!!ch("Kick Main")`); });
  await check("transport play / stop via CC", async () => { await say("תנגן"); await until(`S.playing === true`); await say("עצור"); await until(`S.playing === false`); });
  await check("unknown channel → helpful message", async () => { await say("תשתיק את הגיטרה"); await page.locator(".msg.bot", { hasText: "לא מצאתי" }).last().waitFor(); });
  await check("diagnostics: all read-only checks pass", async () => {
    await page.evaluate(() => window.__copilot.toggleSupport(true)); await page.click('.tab[data-view="diag"]'); await page.click("#runChecks");
    await page.locator("#checks li", { hasText: "הבדיקה הסתיימה" }).waitFor({ timeout: 10000 });
    const bad = await page.locator("#checks li.bad").allInnerTexts(); if (bad.length) throw new Error(bad.join(" | "));
  });
  if (process.argv[2]) { await page.evaluate(() => window.__copilot.toggleSupport(false)); await page.screenshot({ path: process.argv[2] }); }
  results.push([errors.length ? "FAIL" : "PASS", "no page errors", errors.join(" | ")]);
  await browser.close();
  for (const r of results) console.log(r.join("  "));
  const failed = results.filter((r) => r[0] === "FAIL").length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();

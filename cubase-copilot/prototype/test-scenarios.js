// Scenario run for the clickable prototype.
// Usage: node test-scenarios.js [screenshotDir]
// Wraps index.html in the same skeleton the artifact host adds, runs every scripted
// scenario, asserts on the simulated Cubase state, and checks layout at desktop and phone width.
const fs = require("fs");
const path = require("path");
const { chromium, devices } = require("playwright");

const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const page_ = (extra = "") => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><style>[hidden]{display:none!important}body{margin:0}img{max-width:100%}</style>${extra}</head><body>${html}</body></html>`;
const shots = process.argv[2];
const results = [];

async function check(name, fn) {
  try { await fn(); results.push(["PASS", name]); } catch (e) { results.push(["FAIL", name, e.message.split("\n")[0]]); }
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setContent(page_("<script>window.COPILOT_TEST=1</script>"), { waitUntil: "domcontentloaded" });

  const S = (expr) => page.evaluate(`(() => { const S = window.__copilot.S; const T = (id) => S.tracks.find((t) => t.id === id || t.name === id); return ${expr}; })()`);
  const until = (expr, ms = 3000) => page.waitForFunction(`(() => { const S = window.__copilot.S; const T = (id) => S.tracks.find((t) => t.id === id || t.name === id); return ${expr}; })()`, null, { timeout: ms });
  const send = async (text) => { await page.fill("#input", text); await page.press("#input", "Enter"); };
  const click = (sel) => page.locator(sel).last().click();

  await check("01 add audio track 'Vocal Lead' with reverb", async () => {
    await send("תפתח ערוץ אודיו חדש בשם Vocal Lead ותשים עליו רוורב");
    await until(`T("Vocal Lead") && T("Vocal Lead").inserts.includes("RoomWorks") && S.tracks.find(t=>t.id===S.selected).name==="Vocal Lead"`);
  });
  await check("02 bass −3 dB (fast path)", async () => { await send("תנמיך את הבס ב-3 דציבל"); await until(`T("bass").vol === -11`); });
  await check("03 mute hats", async () => { await send("תשתיק את ההייהטים"); await until(`T("hats").mute === true`); });
  await check("04 ambiguous synth → clarify → both", async () => {
    await send("תוסיף דיליי לסינת'");
    await page.locator('[data-act="pick"][data-val="*"]').last().waitFor();
    await click('[data-act="pick"][data-val="*"]');
    await until(`T("lead").inserts.filter(p=>p==="StereoDelay").length === 2 && T("pad").inserts.includes("StereoDelay")`);
  });
  await check("05 dreamy space → sound map → load identified plugin", async () => {
    await send("תן לפד מרחב חלומי");
    await page.locator('[data-act="loadrec"][data-val="Aether-9"]').last().waitFor();
    await click('[data-act="loadrec"][data-val="Aether-9"]');
    await until(`T("pad").inserts.includes("Aether-9")`);
  });
  await check("06 psy bass chain → approve → guided step → done", async () => {
    await send("תבנה לי שרשרת בס פסיי עם סייד-צ'יין לקיק");
    if ((await S(`!!T("Psy Bass")`))) throw new Error("plan executed before approval");
    await click('[data-act="plan"]');
    await page.locator('[data-act="guided"]').last().waitFor();
    await click('[data-act="guided"]');
    await until(`T("Psy Bass") && T("Psy Bass").inserts.join()==="Frequency 2,Compressor" && T("Psy Bass").vol === -8`);
  });
  await check("07 input 3-4 on vocal", async () => { await send("תבחר אינפוט 3-4 לערוץ הווקאל"); await until(`T("vox").input === "In 3-4"`); });
  await check("08 tempo 142", async () => { await send("תשנה טמפו ל-142"); await until(`S.tempo === 142`); });
  await check("09 diagnose 'no sound' → monitor off → fix", async () => {
    await send("אין לי סאונד מהמקלדת");
    await page.locator('[data-act="fixmon"]').last().waitFor();
    await click('[data-act="fixmon"]');
    await until(`S.tracks.some(t => t.type === "instrument" && t.mon)`);
  });
  await check("10 keyboard guide → auto step 3 + MIDI check", async () => {
    await send("תחבר לי את המקלדת שליטה לכרטיס קול");
    await page.locator('[data-act="guide-auto"]').last().waitFor();
    await click('[data-act="guide-auto"]');
    await until(`S.tracks.find(t=>t.id===S.selected).mon === true`);
    await click('[data-act="guide-check"]');
    await page.locator(".msg.bot", { hasText: "Note On" }).waitFor();
  });
  await check("11 delete riser needs confirmation, then undo restores", async () => {
    await send("תמחק את ערוץ הריזר");
    await page.locator('[data-act="del"]').last().waitFor();
    if (!(await S(`!!T("riser")`))) throw new Error("deleted before confirmation");
    await click('[data-act="del"]');
    await until(`!T("riser")`);
    await send("בטל");
    await until(`!!T("riser")`);
  });
  await check("12 transport play / stop", async () => {
    await send("תנגן"); await until(`S.transport === "play"`);
    await send("עצור"); await until(`S.transport === "stop"`);
  });
  await check("13 explain last action", async () => {
    const n = await page.locator(".msg.bot").count();
    await send("למה עשית את זה?");
    await page.waitForFunction((n) => document.querySelectorAll(".msg.bot").length > n, n);
    const last = await page.locator(".msg.bot .txt").last().innerText();
    if (last.length < 20) throw new Error("explanation too short: " + last);
  });
  await check("14 undo button only enabled on the latest action", async () => {
    const enabled = await page.locator('[data-undo]:not([disabled])').count();
    if (enabled !== 1) throw new Error(`enabled undo buttons: ${enabled}`);
  });
  await check("15 disconnected → nothing executes → reconnect", async () => {
    await page.click("#conn");
    const vol = await S(`T("kick").vol`);
    await send("תנמיך את הקיק ב-2 דציבל");
    await page.locator('[data-act="reconnect"]').last().waitFor();
    if ((await S(`T("kick").vol`)) !== vol) throw new Error("executed while disconnected");
    await click('[data-act="reconnect"]');
    await until(`S.connected === true`);
  });
  await check("16 unknown request → fallback with suggestions", async () => {
    await send("תעשה לי מאסטרינג חם יותר");
    await page.locator(".msg.bot", { hasText: "Claude" }).last().waitFor();
  });
  await check("17 simulated voice → transcribes and executes", async () => {
    const n = await page.locator(".msg.user").count();
    await page.click("#mic");
    await page.waitForFunction((n) => document.querySelectorAll(".msg.user").length > n, n);
  });
  await check("18 no horizontal overflow (desktop)", async () => {
    const o = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (o > 0) throw new Error(`overflow ${o}px`);
  });
  if (shots) await page.screenshot({ path: path.join(shots, "desktop.png") });

  // Phone: fresh page, natural speed, bottom sheet layout.
  const pctx = await browser.newContext({ ...devices["iPhone 13"] });
  const phone = await pctx.newPage();
  phone.on("pageerror", (e) => errors.push("phone: " + e.message));
  await phone.setContent(page_("<script>window.COPILOT_TEST=1</script>"), { waitUntil: "domcontentloaded" });
  await check("19 phone: bottom sheet, no horizontal overflow, command works", async () => {
    await phone.fill("#input", "תנמיך את הבס ב-3 דציבל"); await phone.press("#input", "Enter");
    await phone.waitForFunction(() => window.__copilot.S.tracks.find((t) => t.id === "bass").vol === -11);
    const o = await phone.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (o > 0) throw new Error(`overflow ${o}px`);
    const box = await phone.locator("#panel").boundingBox();
    const vh = phone.viewportSize().height;
    if (Math.abs(box.y + box.height - vh) > 2) throw new Error("panel is not docked to the bottom");
  });
  if (shots) {
    await phone.screenshot({ path: path.join(shots, "phone.png") });
    await phone.click("#closeBtn");
    await phone.screenshot({ path: path.join(shots, "phone-closed.png") });
  }

  await browser.close();
  if (errors.length) results.push(["FAIL", "no page errors", errors.join(" | ")]);
  else results.push(["PASS", "no page errors"]);
  for (const r of results) console.log(r.join("  "));
  const failed = results.filter((r) => r[0] === "FAIL").length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();

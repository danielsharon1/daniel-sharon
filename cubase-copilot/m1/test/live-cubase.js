// Live run against the REAL Cubase on Daniel's PC (Windows). No computer-use needed:
// it drives the real Copilot page (the same HTML the VST3 plugin hosts) in Microsoft Edge through
// Playwright, with MIDI + SysEx permission granted, over the loopMIDI Mackie ports. After every
// command it saves a full-screen screenshot (so Cubase's state can be checked) and the app view.
//
// Setup (in an empty folder):  set PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 && npm i playwright@1.49.1
// Run:  node live-cubase.js [outDir]
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const os = require("os");
const cp = require("child_process");

const OUT = process.argv[2] || path.join(os.homedir(), "CubaseCopilot", "live-run");
fs.mkdirSync(OUT, { recursive: true });
const APP = process.env.COPILOT_HTML || path.join(process.env.LOCALAPPDATA || "", "CubaseCopilot", "Copilot.html");
const COMMANDS = (process.env.COPILOT_COMMANDS || [
  "אילו ערוצים יש?",
  "תפתח ערוץ אודיו",
  "אילו ערוצים יש?",
  "תשתיק את ערוץ 1",
  "תבטל מיוט לערוץ 1",
  "תשים רוורב על ערוץ 1",
  "בטל",
  "תפתח סינת",
  "בטל",
  "תנמיך את ערוץ 1 ב-3",
].join("\n")).split("\n").filter(Boolean);

function screen(name) {
  const file = path.join(OUT, name + ".png");
  const ps = "Add-Type -AssemblyName System.Windows.Forms,System.Drawing;" +
    "$b=[System.Windows.Forms.SystemInformation]::VirtualScreen;" +
    "$bmp=New-Object System.Drawing.Bitmap $b.Width,$b.Height;" +
    "$g=[System.Drawing.Graphics]::FromImage($bmp);" +
    "$g.CopyFromScreen($b.Left,$b.Top,0,0,$bmp.Size);" +
    `$bmp.Save('${file.replace(/'/g, "''")}');$g.Dispose();$bmp.Dispose()`;
  try { cp.execFileSync("powershell", ["-NoProfile", "-Command", ps], { stdio: "ignore" }); } catch (e) { return "screenshot failed: " + e.message; }
  return file;
}

(async () => {
  const results = [];
  const consoleLog = [];
  // PW_CHANNEL=chromium and MOCK_SCRIPT=<file> let this script be rehearsed against the simulator.
  const browser = await chromium.launch(process.env.PW_CHANNEL === "chromium" ? {} : { channel: "msedge", headless: false });
  const context = await browser.newContext({ viewport: { width: 460, height: 800 } });
  await context.grantPermissions(["midi", "midi-sysex"]);
  const page = await context.newPage();
  if (process.env.MOCK_SCRIPT) await page.addInitScript({ content: fs.readFileSync(process.env.MOCK_SCRIPT, "utf8") });
  page.on("console", (m) => consoleLog.push("console: " + m.text()));
  page.on("pageerror", (e) => consoleLog.push("pageerror: " + e.message));

  const step = async (name, fn) => {
    const t0 = Date.now();
    try { results.push({ name, ok: true, ms: Date.now() - t0, detail: await fn() }); }
    catch (e) { results.push({ name, ok: false, ms: Date.now() - t0, detail: String((e && e.message) || e).split("\n")[0] }); }
    results[results.length - 1].ms = Date.now() - t0;
  };
  const say = async (text, timeout = 45000) => {
    const n = await page.locator(".msg.bot").count();
    await page.fill("#input", text);
    await page.press("#input", "Enter");
    await page.waitForFunction((k) => document.querySelectorAll(".msg.bot").length > k, n, { timeout });
    await page.waitForTimeout(2000);   // let follow-up messages (read-back, guides) arrive
    return (await page.$$eval(".msg.bot", (els, k) => els.slice(k).map((e) => e.innerText.trim()), n)).join(" | ");
  };

  await page.goto("file:///" + APP.replace(/\\/g, "/"));
  await step("connect", async () => {
    await page.waitForFunction(() => /Mackie|MIDI Remote/.test(document.querySelector("#status").textContent), null, { timeout: 30000 });
    return await page.textContent("#status");
  });
  if (results[0].ok) {
    let i = 0;
    for (const cmd of COMMANDS) {
      i++;
      const tag = String(i).padStart(2, "0");
      await step(`${tag}. ${cmd}`, async () => {
        const reply = await say(cmd);
        screen(`screen-${tag}`);
        await page.screenshot({ path: path.join(OUT, `app-${tag}.png`) });
        return reply;
      });
    }
    await step("diagnostics", async () => {
      await page.click('.tab[data-view="diag"]');
      await page.click("#runChecks");
      await page.locator("#checks li", { hasText: "הבדיקה הסתיימה" }).waitFor({ timeout: 90000 });
      return (await page.$$eval("#checks li", (ls) => ls.map((l) => `${l.className || "info"}: ${l.innerText}`))).join("\n");
    });
    await step("display-mode capture", async () => {
      if (await page.locator("#mackieTools").isHidden()) return "not in Mackie mode";
      await page.click("#lcdModes");
      await page.locator("#checks li", { hasText: "נשמר" }).waitFor({ timeout: 90000 });
      return "saved to the log";
    });
  }
  const appLog = await page.evaluate(() => (window.__copilot && window.__copilot.LOG ? window.__copilot.LOG.join("\n") : ""));
  fs.writeFileSync(path.join(OUT, "copilot-log.txt"), appLog, "utf8");
  const md = [
    "# Copilot live run on the real Cubase",
    `Date: ${new Date().toISOString()}  ·  App: ${APP}`,
    "",
    "Each line shows that the app answered and what it said. Whether Cubase really changed is checked in the screen-NN.png screenshots.",
    "",
    ...results.map((r) => `- ${r.ok ? "OK" : "FAIL"} ${r.name} (${r.ms} ms): ${String(r.detail).replace(/\n/g, " / ").slice(0, 1500)}`),
    "",
    "## Page console",
    ...consoleLog.slice(-60),
    "",
    "## Copilot log (last 400 lines)",
    "```",
    appLog.split("\n").slice(-400).join("\n"),
    "```",
  ].join("\n");
  fs.writeFileSync(path.join(OUT, "report.md"), md, "utf8");
  console.log(md.slice(0, 30000));
  console.log(`\nOutput folder: ${OUT}`);
  await browser.close();
})();

// Live run against the REAL Cubase on Daniel's PC (Windows). No computer-use needed:
// it drives the real Copilot page (the same HTML the VST3 plugin hosts) in Microsoft Edge through
// Playwright, with MIDI + SysEx permission granted, over the loopMIDI Mackie ports. After every
// command it saves the app view and lists Cubase's open windows.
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
// Lines starting with "!" are what the user would do: "!confirm" presses Enter in Cubase's "Add Track" dialog
// (only when it is Cubase's foreground window) and waits for Copilot to report the new channel;
// "!click <text>" clicks the last active button with that text in the chat.
// Meant for an EMPTY, unsaved project: it adds 2 audio tracks, an instrument track and an FX channel.
const COMMANDS = (process.env.COPILOT_COMMANDS || [
  "אילו ערוצים יש?",
  "תפתח ערוץ אודיו", "!confirm",
  "תפתח ערוץ אודיו", "!confirm",
  "תפתח סינת", "!confirm",
  "תפתח ערוץ אפקט עם רוורב", "!confirm",
  "אילו ערוצים יש?",
  "תשתיק את ערוץ 1",
  "תבטל מיוט לערוץ 1",
  "תזיז את ערוץ 2 ימינה 30",
  "תנמיך את ערוץ 1 ב-3",
  "תשלח מערוץ 3 לרוורב",
  "בטל",
  "תשלח מערוץ 3 לרוורב",
  "תשים רוורב על ערוץ 1", "!click סיימתי",
  "תשים לימיטר על הסטריאו אאוט", "!click סיימתי",
  "אילו פלאגינים על ערוץ 4?",
  "תנגן", "עצור",
].join("\n")).split("\n").filter(Boolean);
const WIN_API = "Add-Type @'\nusing System;using System.Text;using System.Runtime.InteropServices;\n" +
  "public class W{public delegate bool CB(IntPtr h,IntPtr l);[DllImport(\"user32.dll\")]public static extern bool EnumWindows(CB f,IntPtr l);" +
  "[DllImport(\"user32.dll\")]public static extern int GetWindowText(IntPtr h,StringBuilder s,int n);[DllImport(\"user32.dll\")]public static extern bool IsWindowVisible(IntPtr h);" +
  "[DllImport(\"user32.dll\")]public static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);[DllImport(\"user32.dll\")]public static extern IntPtr GetForegroundWindow();" +
  "[DllImport(\"user32.dll\")]public static extern bool SetForegroundWindow(IntPtr h);}\n'@\n" +
  "$st=@{w=@{}}; $p=(Get-Process Cubase* | Select -First 1).Id;\n" +
  "[void][W]::EnumWindows({param($h,$l) $q=0;[void][W]::GetWindowThreadProcessId($h,[ref]$q); if($q -eq $p -and [W]::IsWindowVisible($h)){$s=New-Object System.Text.StringBuilder 256;[void][W]::GetWindowText($h,$s,256); if($s.Length){$st.w[$s.ToString()]=$h}}; $true},[IntPtr]::Zero)\n";
function ps(script) {
  try { return cp.execFileSync("powershell", ["-NoProfile", "-Command", script], { encoding: "utf8", timeout: 20000 }).trim(); }
  catch (e) { return "powershell failed: " + String(e.message).split("\n")[0]; }
}
const cubaseWindows = () => ps(WIN_API + "$st.w.Keys -join ' || '");
const confirmAddTrack = () => ps(WIN_API + "$f=$st.w['Add Track'];\nif(-not $f){'not found'} else { [void][W]::SetForegroundWindow($f); Start-Sleep -Milliseconds 300;\n" +
  "if([W]::GetForegroundWindow() -ne $f){'not foreground'} else { Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait('{ENTER}'); 'enter sent' } }");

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
    const botCount = () => page.locator(".msg.bot").count();
    const newBot = async (k) => (await page.$$eval(".msg.bot", (els, n) => els.slice(n).map((e) => e.innerText.trim()), k)).join(" | ");
    for (const cmd of COMMANDS) {
      i++;
      const tag = String(i).padStart(2, "0");
      await step(`${tag}. ${cmd}`, async () => {
        let reply;
        if (cmd === "!confirm") {
          const k = await botCount();
          await page.waitForTimeout(1500);
          const r = confirmAddTrack();
          await page.waitForFunction((n) => [...document.querySelectorAll(".msg.bot")].slice(n).some((e) => /נוצר ערוץ|לא ראיתי ערוץ/.test(e.innerText)), k, { timeout: 60000 }).catch(() => {});
          await page.waitForTimeout(4000);   // read-backs (instrument, FX insert) follow the "created" message
          reply = `[${r}] ` + (await newBot(k));
        } else if (cmd.startsWith("!click ")) {
          const k = await botCount();
          await page.locator(".msg.bot button:not([disabled])", { hasText: cmd.slice(7) }).last().click({ timeout: 10000 });
          await page.waitForFunction((n) => document.querySelectorAll(".msg.bot").length > n, k, { timeout: 45000 });
          await page.waitForTimeout(2000);
          reply = await newBot(k);
        } else reply = await say(cmd);
        await page.screenshot({ path: path.join(OUT, `app-${tag}.png`) });
        return reply + `  {windows: ${cubaseWindows()}}`;
      });
    }
    await step("diagnostics", async () => {
      await page.evaluate(() => window.__copilot.toggleSupport(true)); await page.click('.tab[data-view="diag"]');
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
    "Each line shows what the app said and which Cubase windows were open. Whether Cubase really changed is checked against Cubase itself (window captures).",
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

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
    try { ctx = await page.evaluate(() => [...document.querySelectorAll(".msg")].slice(-3).map((x) => x.innerText.replace(/\s+/g, " ")).join(" / ") + " || tracks: " + window.__mcu.S.tracks.map((t) => t.name + (t.sel ? "*" : "")).join(",") + (window.__copilotDebug ? "\n" + window.__copilot.LOG.slice(-40).join("\n") : "")); } catch (_) {}
    results.push(["FAIL", name, e.message.split("\n")[0], ctx]);
  }
};

(async () => {
  const browser = await chromium.launch();
  // bypassCSP: the checks' own helpers evaluate strings, which the page's CSP forbids; the app itself is run under it by
  // the "content security policy" check in e2e-plugin-shim.js
  page = await browser.newPage({ bypassCSP: true, viewport: { width: 420, height: 780 } });
  const errors = [];
  page.on("pageerror", (e) => { errors.push(e.message); if (process.env.STACK) console.log("PAGEERR", e.stack); });
  await page.addInitScript({ content: (process.env.DEBUG ? "window.__copilotDebug=1;" : "") + mockSrc });
  await page.goto("file://" + path.join(ROOT, "app/Copilot.html"));
  const M = (expr) => page.evaluate(`(() => { const S = window.__mcu.S; const T = window.__mcu.byName; return ${expr}; })()`);
  const until = (expr, ms = 8000) => page.waitForFunction(`(() => { const S = window.__mcu.S; const T = window.__mcu.byName; return ${expr}; })()`, null, { timeout: ms });
  // "בטל" through Cubase's own Undo asks first (live run 43); these checks answer yes
  const say = async (text) => {
    const k = await page.locator("button.btn.danger", { hasText: "לבטל ב-Cubase" }).count();
    const m0 = await page.locator(".msg.bot").count();
    await page.fill("#input", text); await page.press("#input", "Enter");
    if (/^\s*בטל\s*$/.test(text)) {
      // until the question shows (then yes) or the undo answered without one
      try {
        const asked = await page.waitForFunction(([n, m]) => { const q = [...document.querySelectorAll("button.btn.danger")].filter((b) => b.textContent.includes("לבטל ב-Cubase")).length > n; const done = [...document.querySelectorAll(".msg.bot")].slice(m).some((x) => /ביטלתי|אין פעולה|ניסיתי לבטל/.test(x.textContent)); return q ? "q" : done ? "done" : false; }, [k, m0], { timeout: 20000 });
        if ((await asked.jsonValue()) === "q") await page.locator("button.btn.danger", { hasText: "לבטל ב-Cubase" }).last().click();
      } catch (e) {}
    }
  };
  const botHas = (text, ms = 8000) => page.locator(".msg.bot", { hasText: text }).last().waitFor({ timeout: ms });
  // Wait for one more bot message containing `text` than there were before (`n` from countBot).
  const countBot = (text) => page.locator(".msg.bot", { hasText: text }).count();
  const botMore = (text, n, ms = 15000) => page.waitForFunction(([t, k]) => [...document.querySelectorAll(".msg.bot")].filter((e) => e.innerText.includes(t)).length > k, [text, n], { timeout: ms });
  const doneBtn = () => page.locator(".msg.bot button:not([disabled])", { hasText: "סיימתי" }).last();

  await check("connects through Mackie Control", async () => {
    await page.waitForFunction(() => document.querySelector("#status").textContent.includes("Mackie"), null, { timeout: 10000 });
  });
  await check("enumerates all 13 tracks from the lower LCD row (6-character names), across clamped banks", async () => {
    await page.waitForFunction(() => window.__copilot.P.channels.length === 13, null, { timeout: 10000 });
    const t = await page.evaluate(() => window.__copilot.P.channels.map((c) => c.title).join("|"));
    if (t !== "Kick|Bass|LeadSy|PadSyn|Hats|VocalC|FXRise|HN2_ki|TB-301|Snare|Clap|PercLo|FX1-Ro") throw new Error(t);
  });
  await check("answers Cubase's device query", async () => {
    await page.evaluate(() => window.__mcu.emit([0xF0, 0, 0, 0x66, 0x14, 0x00, 0xF7]));
    await until(`S.log.some(m => m[0] === 0xF0 && m[5] === 0x01)`);
  });
  await check("channel 2 (bass) −3 dB: the amount is 3, not the channel number (approximate fader position)", async () => {
    const want = await page.evaluate(() => Math.round(window.__copilot.dbToPos(Math.round((window.__copilot.posToDb(0.7) - 3) * 10) / 10) * 16383));
    await say("תנמיך את ערוץ 2 ב-3");
    await until(`Math.abs(T("Bass").fader - ${want}) < 3`);
    await botHas("≈");
  });
  await check("undo restores bass fader", async () => { await say("בטל"); await until(`T("Bass").fader === ${Math.round(0.7 * 16383)}`); await botHas("ביטלתי"); });
  await check("mute channel 9 (second bank), LED-verified", async () => { await say("תשתיק את ערוץ 9"); await until(`T("TB-303 01").mute === true`); await botHas("mute = On"); });
  await check("unmute it", async () => { await say("תבטל מיוט לערוץ 9"); await until(`T("TB-303 01").mute === false`); });
  await check("solo vocal", async () => { await say("סולו לווקאל"); await until(`T("Vocal Chop").solo === true`); });
  await check("absolute volume: 'תזיז את הפיידר של הבס ל-6-' (minus typed after the number) sets −6 dB, not pan", async () => {
    const want = await page.evaluate(() => Math.round(window.__copilot.dbToPos(-6) * 16383));
    const pan0 = await M(`T("Bass").pan`);
    await say("תזיז את הפיידר של הבס ל-6-"); await until(`Math.abs(T("Bass").fader - ${want}) < 3`);
    if ((await M(`T("Bass").pan`)) !== pan0) throw new Error("pan changed");
    await say("בטל"); await until(`T("Bass").fader === ${Math.round(0.7 * 16383)}`);
  });
  await check("absolute volume: 'תשים את הווליום של ערוץ 2 על מינוס 10'", async () => {
    const want = await page.evaluate(() => Math.round(window.__copilot.dbToPos(-10) * 16383));
    await say("תשים את הווליום של ערוץ 2 על מינוס 10"); await until(`Math.abs(T("Bass").fader - ${want}) < 3`);
    await say("בטל"); await until(`T("Bass").fader === ${Math.round(0.7 * 16383)}`);
  });
  await check("a request Copilot doesn't understand goes to the to-teach list", async () => {
    await say("תכין לי קפה עם הרבה קצף");
    await botHas("מחוץ למה ש-Copilot עושה", 10000);   // out of scope, said as such (local intents)
    const list = await page.evaluate(() => JSON.parse(localStorage.getItem("copilot.toTeach") || "[]").map((x) => x.text));
    if (!list.includes("תכין לי קפה עם הרבה קצף")) throw new Error(JSON.stringify(list));
  });
  await check("pan pad left 50, closed loop on the values Cubase shows in the upper row", async () => { await say("תזיז את הפד שמאלה"); await until(`T("Pad Synth").pan === -50`); await botHas("Pan מרכז → שמאלה 50"); });
  await check("pan pad right 30: 'ימינה' (regular nun) and the number is an amount, not a channel name", async () => {
    await say("תזיז את הפד ימינה 30"); await until(`T("Pad Synth").pan === 30`); await botHas("Pan שמאלה 50 → ימינה 30");
  });
  await check("play / stop with LED", async () => { await say("תנגן"); await until(`S.playing === true`); await say("עצור"); await until(`S.playing === false`); });
  await check("save (SAVE = 0x48)", async () => { await say("תשמור"); await until(`S.saved === true`); });
  await check("add audio track: F1 opens Add Track, the user confirms, Copilot verifies; rename → guide", async () => {
    await say("תפתח ערוץ אודיו בשם Vocal 2");
    await botHas("ללחוץ שם Enter", 15000);
    await page.evaluate(() => window.__mcu.confirm());
    await until(`S.tracks.length === 14`, 15000);
    await botHas("נוצר ערוץ", 20000);
    await botHas("לחיצה כפולה", 20000);
  });
  await check("undo removes the new track (UNDO = 0x46)", async () => { await say("בטל"); await until(`S.tracks.length === 13`, 15000); await botHas("ביטלתי", 15000); });
  await check("reverb on vocal: guided (MixConsole), then verified by reading the slots", async () => {
    await say("תשים רוורב על הווקאל");
    await doneBtn().waitFor({ timeout: 15000 });
    if (!(await M(`T("Vocal Chop").sel && !S.mixerOpen`))) throw new Error("channel not selected, or MIXER toggled blindly from the Edge app");
    await botHas("F3");
    await page.evaluate(() => { window.__mcu.byName("Vocal Chop").inserts[0] = "RoomWorks"; });
    await doneBtn().click();
    await botHas("אומת: RoomWorks", 15000);
    await until(`S.mode === "pan"`);
  });
  await check("Cubase's Compressor on the bass: guided, and a wrong plugin is reported", async () => {
    await say("תטען את הקומפרסור של קיוביס על הבס");
    await doneBtn().waitFor({ timeout: 15000 });
    await page.evaluate(() => { window.__mcu.byName("Bass").inserts[1] = "Vintage Compressor"; });
    await doneBtn().click();
    await botHas("את Compressor לא ראיתי", 15000);
  });
  await check("list plugins on the bass reads the slots", async () => { await say("אילו פלאגינים על הבס?"); await botHas("Vintage Compressor", 15000); });
  await check("HALion Sonic SE: F2 opens Add Track, the user picks it, Copilot reads the instrument back", async () => {
    await say("תפתח סינת' הליון סוניק");
    await botHas("בשדה Instrument", 15000);
    await page.evaluate(() => window.__mcu.confirm("HALion Sonic SE"));
    await botHas("פתחתי HALion Sonic SE", 20000);
    await say("בטל"); await until(`!S.tracks.some(t => t.instrument === "HALion Sonic SE")`, 15000);
  });
  await check("plain 'open a synth' suggests HALion and flags a different instrument", async () => {
    const n = await countBot("בשדה Instrument");
    await say("תפתח סינת");
    await botMore("בשדה Instrument", n);
    await page.evaluate(() => window.__mcu.confirm());
    await botHas("ביקשת HALion Sonic SE", 20000);
    await say("בטל"); await until(`S.tracks.length === 13`, 15000);
  });
  await check("Daniel's scenario: 'send from the synth to the reverb' finds the tracks Copilot created (TB-302, FX2-RE)", async () => {
    const k = await countBot("בשדה Instrument");
    await say("תפתח ערוץ אינסטרומנט"); await botMore("בשדה Instrument", k);
    await page.evaluate(() => window.__mcu.confirm()); await until(`S.tracks.length === 14`, 20000);
    const n = await countBot("בשדה Effect");
    await say("תפתח ערוץ אפקט עם רוורב"); await botMore("בשדה Effect", n);
    await page.evaluate(() => window.__mcu.confirm("REVerence")); await until(`S.tracks.length === 15`, 20000);
    await botHas("אומת: REVerence", 20000);
    await say("תשלח מהסינת לרוורב");
    await botHas("מאיזה ערוץ לשלוח", 15000);   // LeadSy, PadSyn by name, TB-303 02 (display TB-302) because Copilot created it as an instrument track
    await page.locator(".msg.bot button:not([disabled])", { hasText: "TB-303 02" }).last().click();   // Cubase's full name, from the instrument read back
    await until(`T("TB-303 02").sends[0].bus && T("TB-303 02").sends[0].bus.name === "FX 2-REVerence" && T("TB-303 02").sends[0].on`, 25000);
    await say("בטל"); await until(`!T("TB-303 02").sends[0].bus`, 20000);
    await say("בטל"); await until(`S.tracks.length === 14`, 20000);
    await say("בטל"); await until(`S.tracks.length === 13`, 20000);
  });
  await check("FX channel with reverb: F5, the user picks the effect, Copilot reads the insert", async () => {
    const k = await countBot("בשדה Effect"), v = await countBot("אומת: REVerence");
    await say("תפתח ערוץ אפקט עם רוורב");
    await botMore("בשדה Effect", k);
    await page.evaluate(() => window.__mcu.confirm("REVerence"));
    await botMore("אומת: REVerence", v, 20000);
    await say("בטל"); await until(`S.tracks.length === 13`, 15000);
  });
  await check("limiter on Stereo Out: guided, verified through MASTER (MFX slots)", async () => {
    await say("תשים לימיטר על הסטריאו אאוט");
    await doneBtn().waitFor({ timeout: 15000 });
    await page.evaluate(() => { window.__mcu.S.master[0] = "Limiter"; });
    await doneBtn().click();
    await botHas("אומת: Limiter", 15000);
  });
  await check("send from synth to reverb (asks which synth): bus picked on page 04, switched on via NAME/VALUE, read back", async () => {
    await page.evaluate(() => { window.__mcu.S.values = true; });   // NAME/VALUE left on (Cubase keeps the state): Copilot must detect it
    await say("תשלח מהסינת לרוורב");
    await botHas("מאיזה ערוץ לשלוח", 15000);   // two synths (LeadSy, PadSyn): Copilot asks instead of guessing
    await page.locator(".msg.bot button:not([disabled])", { hasText: "PadSyn" }).last().click();
    await until(`T("Pad Synth").sends[0].bus && T("Pad Synth").sends[0].bus.name === "FX 1-RoomWorks" && T("Pad Synth").sends[0].on`, 20000);
    await botHas("ופועל", 15000);
    await until(`S.mode === "pan" && !S.values`);
  });
  await check("undo the send: off and back to No Bus, NAME/VALUE left off", async () => {
    await say("בטל"); await until(`!T("Pad Synth").sends[0].bus && !T("Pad Synth").sends[0].on`, 20000); await botHas("ביטלתי", 15000);
    await until(`!S.values && S.mode === "pan"`, 15000);   // NAME/VALUE back off once the undo has finished
    await say("תשלח מהסינת לרוורב");   // the same send again after Undo (failed on the real Cubase in live run 2)
    await page.locator(".msg.bot button:not([disabled])", { hasText: "PadSyn" }).last().click();
    await until(`T("Pad Synth").sends[0].bus && T("Pad Synth").sends[0].bus.name === "FX 1-RoomWorks" && T("Pad Synth").sends[0].on`, 20000);
    await say("בטל"); await until(`!T("Pad Synth").sends[0].bus && !T("Pad Synth").sends[0].on`, 20000);
  });
  await check("Copilot never turned V-Pot 3 in PLUG-INS or MASTER (that would load plugins)", async () => {
    if (await M(`S.vpot3`)) throw new Error(`V-Pot 3 turned ${await M(`S.vpot3`)} times`);
  });
  await check("delete named track asks first, selects it, then undo", async () => {
    await say("תמחק את הקלאפ");
    await page.locator(".msg.bot button", { hasText: "מחיקה" }).last().click();
    await until(`!T("Clap")`, 15000); await botHas("נמחק", 15000);
    await say("בטל"); await until(`!!T("Clap")`, 15000);
  });
  await check("diagnostics pass; Mackie tools visible", async () => {
    await page.evaluate(() => window.__copilot.toggleSupport(true)); await page.click('.tab[data-view="diag"]'); await page.click("#runChecks");
    await page.locator("#checks li", { hasText: "הבדיקה הסתיימה" }).waitFor({ timeout: 20000 });
    const bad = await page.locator("#checks li.bad").allInnerTexts(); if (bad.length) throw new Error(bad.join(" | "));
    if (await page.locator("#mackieTools").isHidden()) throw new Error("tools hidden");
  });
  await check("display-mode snapshot is read-only and returns to Pan", async () => {
    const before = await M(`JSON.stringify(S.tracks)`);
    await page.click("#lcdModes"); await page.locator("#checks li", { hasText: "נשמר" }).waitFor({ timeout: 15000 });
    if (before !== (await M(`JSON.stringify(S.tracks)`)) || (await M(`S.vpot3`))) throw new Error("project changed");
    await until(`S.mode === "pan"`);
  });
  await check("write test toggles mute and restores", async () => {
    await page.click("#writeTest"); await page.locator("#checks li", { hasText: "החזרה" }).waitFor({ timeout: 10000 });
    const bad = await page.locator("#checks li.bad").allInnerTexts(); if (bad.length) throw new Error(bad.join(" | "));
    if (await M(`T("Kick").mute`)) throw new Error("mute left on");
  });
  await check("joining a running project: already-muted kick stays muted, faders known (MOTORS resync)", async () => {
    const p3 = await browser.newPage({ bypassCSP: true });
    p3.on("pageerror", (e) => errors.push("p3: " + e.message));
    await p3.addInitScript({ content: 'window.__MCU_PRESET = function (S) { S.tracks[0].mute = true; S.tracks[1].fader = 9000; };' + mockSrc });
    await p3.goto("file://" + path.join(ROOT, "app/Copilot.html"));
    await p3.waitForFunction(() => window.__copilot && window.__copilot.P.channels.length === 13, null, { timeout: 15000 });
    await p3.fill("#input", "תשתיק את הקיק"); await p3.press("#input", "Enter");
    await p3.locator(".msg.bot", { hasText: /mute = On|כבר מושתק/ }).last().waitFor({ timeout: 15000 });
    if (!(await p3.evaluate(() => window.__mcu.byName("Kick").mute))) throw new Error("kick was unmuted");
    const v = await p3.evaluate(() => window.__copilot.drv.getVolume(window.__copilot.P.channels[1]));
    if (!v.ok || v.raw !== 9000) throw new Error("fader unknown: " + JSON.stringify(v));
    await p3.close();
  });
  await check("custom port names (Windows MIDI Services loopback) via the port picker", async () => {
    const p2 = await browser.newPage({ bypassCSP: true });
    p2.on("pageerror", (e) => errors.push("p2: " + e.message));
    await p2.addInitScript({ content: 'window.__MCU_PORT_NAMES = { in: "Default App Loopback (A)", out: "Default App Loopback (A)" };' + mockSrc });
    await p2.goto("file://" + path.join(ROOT, "app/Copilot.html"));
    await p2.waitForFunction(() => document.querySelector("#status").textContent.includes("לא נמצאו"), null, { timeout: 8000 });
    await p2.evaluate(() => window.__copilot.toggleSupport(true)); await p2.click('.tab[data-view="diag"]'); await p2.click("#portsBox summary");
    await p2.selectOption("#mcuInSel", "Default App Loopback (A)"); await p2.selectOption("#mcuOutSel", "Default App Loopback (A)");
    await p2.click("#savePorts");
    await p2.waitForFunction(() => document.querySelector("#status").textContent.includes("Mackie"), null, { timeout: 10000 });
    await p2.close();
  });
  if (process.argv[2]) { await page.evaluate(() => window.__copilot.toggleSupport(false)); await page.screenshot({ path: process.argv[2] }); }
  results.push([errors.length ? "FAIL" : "PASS", "no page errors", errors.join(" | ")]);
  await browser.close();
  for (const r of results) console.log(r.join("  "));
  const failed = results.filter((r) => r[0] === "FAIL").length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();

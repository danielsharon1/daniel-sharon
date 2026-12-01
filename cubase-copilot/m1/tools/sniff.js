// Passive MCU sniffer: logs every MIDI message Cubase sends on "Copilot MCU From Cubase" for DUR ms.
// Optional: PRESS=0xNN AT=ms sends one button press (note on/off) on "Copilot MCU To Cubase" at that time.
// Usage: node sniff.js <out.json> ; env DUR, PRESS, AT
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const os = require("os");
const OUT = process.argv[2] || path.join(os.homedir(), "CubaseCopilot", "sniff.json");
const DUR = +(process.env.DUR || 15000);
const PRESS = process.env.PRESS ? parseInt(process.env.PRESS, 16) : null;
const AT = +(process.env.AT || 0);
const PAGE = `<!doctype html><meta charset="utf-8"><title>sniff</title><body>sniff</body><script>
window.S = { log: [], ready: false, err: null, out: null };
(async () => {
  try {
    const acc = await navigator.requestMIDIAccess({ sysex: true });
    const find = (m, n) => [...m.values()].find((p) => p.name.toLowerCase() === n.toLowerCase());
    const inp = find(acc.inputs, "Copilot MCU From Cubase"), out = find(acc.outputs, "Copilot MCU To Cubase");
    if (!inp || !out) { S.err = "ports not found"; return; }
    S.out = out;
    inp.onmidimessage = (ev) => { S.log.push({ t: Date.now(), d: Array.from(ev.data) }); };
    S.ready = true;
  } catch (e) { S.err = String(e); }
})();
window.press = (n) => { S.out.send([0x90, n, 0x7F]); setTimeout(() => S.out.send([0x90, n, 0x00]), 40); };
</script>`;
(async () => {
  const pageFile = path.join(os.tmpdir(), "mcu-sniff.html");
  fs.writeFileSync(pageFile, PAGE);
  const browser = await chromium.launch({ channel: "msedge", headless: false });
  const context = await browser.newContext({ viewport: { width: 300, height: 120 } });
  await context.grantPermissions(["midi", "midi-sysex"]);
  const page = await context.newPage();
  await page.goto("file:///" + pageFile.replace(/\\/g, "/"));
  for (let i = 0; i < 50; i++) { const s = await page.evaluate(() => ({ r: S.ready, e: S.err })); if (s.r || s.e) { if (s.e) { console.log("ERR " + s.e); process.exit(1); } break; } await new Promise((r) => setTimeout(r, 100)); }
  const t0 = Date.now();
  fs.writeFileSync(OUT + ".ready", String(t0));
  console.log("READY " + new Date(t0).toISOString());
  if (PRESS !== null) setTimeout(() => page.evaluate((n) => window.press(n), PRESS), AT);
  await new Promise((r) => setTimeout(r, DUR));
  const log = await page.evaluate(() => S.log);
  const hex = (a) => a.map((b) => b.toString(16).padStart(2, "0")).join(" ");
  const rows = log.map((m) => {
    const d = m.d; let desc = "";
    if (d[0] === 0xF0 && d[5] === 0x12) { const off = d[6]; const txt = String.fromCharCode(...d.slice(7, -1)); desc = `LCD off=${off} (${off < 56 ? "upper" : "lower"} col ${off % 56}) "${txt}"`; }
    else if ((d[0] & 0xF0) === 0x90) desc = `note 0x${d[1].toString(16)} vel ${d[2]}`;
    else if ((d[0] & 0xF0) === 0xB0) desc = `cc 0x${d[1].toString(16)} = ${d[2]}`;
    else if ((d[0] & 0xF0) === 0xE0) desc = `pitchbend ch${d[0] & 15} ${d[1] | (d[2] << 7)}`;
    else if ((d[0] & 0xF0) === 0xD0) desc = `meter ${d[1].toString(16)}`;
    return { ms: m.t - t0, utc: new Date(m.t).toISOString().slice(11, 23), hex: hex(d), desc };
  });
  fs.writeFileSync(OUT, JSON.stringify({ t0: new Date(t0).toISOString(), press: PRESS, at: AT, rows }, null, 1));
  console.log(`${rows.length} messages, ${rows.filter((r) => !r.desc.startsWith("meter")).length} non-meter`);
  await browser.close();
})();

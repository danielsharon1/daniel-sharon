// Probe of the REAL Cubase 11 Mackie Control behaviour, for the driver rewrite.
// Plays an MCU over the loopMIDI ports (Edge + Web MIDI through Playwright), runs a fixed list of
// steps on an EMPTY, unsaved project and records what Cubase shows and sends back after each step:
// both LCD rows, button LEDs, fader positions, V-Pot rings, and the list of open Cubase windows.
// Button numbers follow the Cubase/Nuendo-mode layout of Steinberg's "Remote Control Devices" manual.
//
// Run on Daniel's PC, with Cubase open on an empty project and the Mackie Control device set up:
//   node probe-mcu.js [outDir]
// Writes probe.json and probe.md to outDir (default %USERPROFILE%\CubaseCopilot\probe).
// The "Add Track" dialogs are confirmed with Enter through PowerShell (only when that dialog is the
// foreground window of Cubase).
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const os = require("os");
const cp = require("child_process");

const OUT = process.argv[2] || path.join(os.homedir(), "CubaseCopilot", "probe");
fs.mkdirSync(OUT, { recursive: true });
const PORT_TO = process.env.MCU_TO || "Copilot MCU To Cubase";
const PORT_FROM = process.env.MCU_FROM || "Copilot MCU From Cubase";
const N = {
  pan: 0x2A, plugins: 0x2B, eq: 0x2C, first: 0x28, last: 0x29, dynfx: 0x2D,
  bankL: 0x2E, bankR: 0x2F, pageL: 0x30, pageR: 0x31, nameValue: 0x34,
  f1: 0x36, f2: 0x37, f5: 0x3A,
  undo: 0x46, redo: 0x47, mixer: 0x4E, instrument: 0x50, master: 0x51, shift: 0x53,
  rec: 0x00, solo: 0x08, mute: 0x10, select: 0x18, touch: 0x68,
};

function ps(script) {
  try { return cp.execFileSync("powershell", ["-NoProfile", "-Command", script], { encoding: "utf8", timeout: 20000 }).trim(); }
  catch (e) { return "powershell failed: " + String(e.message).split("\n")[0]; }
}
const WIN_API = "Add-Type @'\nusing System;using System.Text;using System.Runtime.InteropServices;\n" +
  "public class W{public delegate bool CB(IntPtr h,IntPtr l);[DllImport(\"user32.dll\")]public static extern bool EnumWindows(CB f,IntPtr l);" +
  "[DllImport(\"user32.dll\")]public static extern int GetWindowText(IntPtr h,StringBuilder s,int n);[DllImport(\"user32.dll\")]public static extern bool IsWindowVisible(IntPtr h);" +
  "[DllImport(\"user32.dll\")]public static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);[DllImport(\"user32.dll\")]public static extern IntPtr GetForegroundWindow();" +
  "[DllImport(\"user32.dll\")]public static extern bool SetForegroundWindow(IntPtr h);}\n'@\n";
// Visible top-level windows of the Cubase process, as a hashtable title -> handle in $st.w.
const ENUM_CUBASE = "$st=@{w=@{}}; $p=(Get-Process Cubase* | Select -First 1).Id;\n" +
  "[void][W]::EnumWindows({param($h,$l) $q=0;[void][W]::GetWindowThreadProcessId($h,[ref]$q); if($q -eq $p -and [W]::IsWindowVisible($h)){$s=New-Object System.Text.StringBuilder 256;[void][W]::GetWindowText($h,$s,256); if($s.Length){$st.w[$s.ToString()]=$h}}; $true},[IntPtr]::Zero)\n";
function cubaseWindows() { return ps(WIN_API + ENUM_CUBASE + "$st.w.Keys -join ' || '"); }
// Press Enter in Cubase's dialog with this exact title, only if it is (or can be made) the foreground window.
function confirmDialog(title) {
  return ps(WIN_API + ENUM_CUBASE + "$f=$st.w['" + title.replace(/'/g, "''") + "'];\n" +
    "if(-not $f){'not found'} else { [void][W]::SetForegroundWindow($f); Start-Sleep -Milliseconds 300;\n" +
    "if([W]::GetForegroundWindow() -ne $f){'not foreground'} else { Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait('{ENTER}'); 'enter sent' } }");
}

const PAGE = `<!doctype html><meta charset="utf-8"><title>MCU probe</title><body>probe</body><script>
window.P = { lcd: Array(112).fill(" "), leds: {}, faders: {}, rings: {}, log: [], t0: Date.now(), out: null, ready: false, err: null };
(async () => {
  try {
    const acc = await navigator.requestMIDIAccess({ sysex: true });
    const find = (m, n) => [...m.values()].find((p) => p.name.toLowerCase() === n.toLowerCase());
    const inp = find(acc.inputs, ${JSON.stringify(PORT_FROM)}), out = find(acc.outputs, ${JSON.stringify(PORT_TO)});
    if (!inp || !out) { P.err = "ports not found: " + [...acc.inputs.values(), ...acc.outputs.values()].map((p) => p.name).join(" | "); return; }
    P.out = out;
    const SER = [0x43, 0x50, 0x4C, 0x54, 0x30, 0x30, 0x31];
    inp.onmidimessage = (ev) => {
      const d = Array.from(ev.data), st = d[0] & 0xF0, ch = d[0] & 0x0F;
      if (P.log.length < 6000) P.log.push([Date.now() - P.t0, d.slice(0, 40).map((x) => x.toString(16).padStart(2, "0")).join(" ")]);
      if (d[0] === 0xF0 && d[1] === 0 && d[2] === 0 && d[3] === 0x66) {
        if (d[5] === 0x12) { for (let i = 7; i < d.length - 1; i++) { const p = d[6] + i - 7; if (p < 112) P.lcd[p] = String.fromCharCode(d[i]); } }
        if (d[5] === 0x00) out.send([0xF0, 0, 0, 0x66, 0x14, 0x01, ...SER, 0, 0, 0, 0, 0xF7]);
        if (d[5] === 0x02) out.send([0xF0, 0, 0, 0x66, 0x14, 0x03, ...SER, 0xF7]);
        if (d[5] === 0x13) out.send([0xF0, 0, 0, 0x66, 0x14, 0x14, 0x31, 0x2E, 0x30, 0x32, 0xF7]);
        return;
      }
      if (st === 0x90 || st === 0x80) { P.leds[d[1]] = st === 0x90 && d[2] > 0 ? d[2] : 0; return; }
      if (st === 0xE0) { P.faders[ch] = d[1] | (d[2] << 7); return; }
      if (st === 0xB0) { P.rings[d[1]] = d[2]; return; }
    };
    P.ready = true;
  } catch (e) { P.err = String(e); }
})();
window.send = (b) => P.out.send(b);
window.snap = () => ({ up: P.lcd.slice(0, 56).join(""), low: P.lcd.slice(56).join(""),
  leds: Object.fromEntries(Object.entries(P.leds).filter(([, v]) => v)), faders: { ...P.faders }, rings: { ...P.rings }, rx: P.log.length });
</script>`;

(async () => {
  const pageFile = path.join(OUT, "probe-page.html");
  fs.writeFileSync(pageFile, PAGE, "utf8");
  const browser = await chromium.launch(process.env.PW_CHANNEL === "chromium" ? {} : { channel: "msedge", headless: false });
  const context = await browser.newContext({ viewport: { width: 400, height: 200 } });
  await context.grantPermissions(["midi", "midi-sysex"]);
  const page = await context.newPage();
  if (process.env.MOCK_SCRIPT) await page.addInitScript({ content: fs.readFileSync(process.env.MOCK_SCRIPT, "utf8") });
  await page.goto("file:///" + pageFile.replace(/\\/g, "/"));
  await page.waitForFunction(() => window.P && (window.P.ready || window.P.err), null, { timeout: 15000 });
  const err = await page.evaluate(() => P.err);
  if (err) { console.error(err); fs.writeFileSync(path.join(OUT, "probe.md"), "# Probe failed\n\n" + err + "\n"); await browser.close(); process.exit(1); }

  const steps = [];
  const wait = (ms) => page.waitForTimeout(ms);
  const send = (b) => page.evaluate((x) => window.send(x), b);
  const press = async (n) => { await send([0x90, n, 0x7F]); await wait(40); await send([0x90, n, 0x00]); };
  const shifted = async (n) => { await send([0x90, N.shift, 0x7F]); await wait(40); await press(n); await wait(40); await send([0x90, N.shift, 0x00]); };
  const turn = (v, ticks) => send([0xB0, 0x10 + v, (ticks < 0 ? 0x40 : 0) | Math.min(63, Math.abs(ticks))]);
  const snap = () => page.evaluate(() => window.snap());
  async function step(name, fn, { settle = 900, windows = false, again = 0 } = {}) {
    let note = "";
    try { note = (await fn()) || ""; } catch (e) { note = "error: " + e.message; }
    await wait(settle);
    const s = await snap();
    const rec = { name, note, up: s.up, low: s.low, leds: s.leds, faders: s.faders, rings: s.rings };
    if (again) { await wait(again); const s2 = await snap(); rec.upLater = s2.up; rec.lowLater = s2.low; }
    if (windows) rec.windows = cubaseWindows();
    steps.push(rec);
    console.log(`${name}${note ? " (" + note + ")" : ""}\n  U|${s.up}|\n  L|${s.low}|${rec.lowLater !== undefined ? "\n  L+" + again + "ms|" + rec.lowLater + "|" : ""}${rec.windows ? "\n  windows: " + rec.windows : ""}`);
    return rec;
  }
  const addTrack = async (fkey, label) => {
    await step(`${label}: F-key pressed`, () => press(fkey), { settle: 1800, windows: true });
    await step(`${label}: dialog confirmed`, () => confirmDialog("Add Track"), { settle: 2000, windows: true });
  };

  // PROBE=ticks: does one V-Pot message with N ticks move N entries (one plugin load) or one?
  // Runs on Audio 02's first insert slot, which must be empty. Cubase's "Cubase Pro" confirmation
  // ("Discard all changes…?") that can follow an unload is answered with Enter.
  if (process.env.PROBE === "ticks") {
    const fx = async () => { const s = await snap(); const m = s.up.match(/^\s*\S+ \d+\s+(?:(?:On|Off)\s+)?(.*?)\s*$/); return m ? m[1] : s.up.trim(); };
    const dialog = async () => { const w = cubaseWindows(); if (/(^|\|\| )Cubase Pro( \|\||$)/.test(w)) { const r = confirmDialog("Cubase Pro"); await wait(1200); return `dialog "Cubase Pro" → ${r}`; } return ""; };
    const backToEmpty = async () => { for (let k = 0; k < 12 && !/no effect/i.test(await fx()); k++) { await turn(2, -1); await wait(1500); await dialog(); } return fx(); };
    await step("PAN", () => press(N.pan), { settle: 1200, windows: true });
    await step("SELECT strip 2", () => press(N.select + 1));
    await step("PLUG-INS", () => press(N.plugins), { settle: 1200 });
    await step("slot to IFX 1", async () => { await turn(0, -63); await wait(500); await turn(0, -63); });
    if (!/no effect/i.test(await fx())) { await step("STOP: IFX 1 of Audio 02 is not empty", () => ""); }
    else {
      await step("V-Pot 3: one message, +5 ticks", () => turn(2, 5), { settle: 2500, windows: true });
      await step("dialog check", dialog, { settle: 300 });
      await step("V-Pot 3: one message, -5 ticks", () => turn(2, -5), { settle: 2500, windows: true });
      await step("dialog check", dialog, { settle: 300 });
      await step("back to No Effect", backToEmpty, { settle: 500 });
      await step("V-Pot 3: three messages of +1 within 30 ms", async () => { await turn(2, 1); await turn(2, 1); await turn(2, 1); }, { settle: 3000, windows: true });
      await step("dialog check", dialog, { settle: 300 });
      await step("back to No Effect", backToEmpty, { settle: 500, windows: true });
    }
    await step("PAN (end)", () => press(N.pan), { settle: 1200, windows: true });
  } else if (process.env.PROBE === "sends") {
    // PROBE=sends: what the LAST (sends) pages show with NAME/VALUE on and off, and after each V-Pot turn.
    // Runs on strip 1 (its send 1 must be empty) with an FX channel in the project; ends with send 1 back on "No Bus".
    await step("PAN", () => press(N.pan), { settle: 1200 });
    await step("SELECT strip 1", () => press(N.select));
    await step("LAST (sends), page 1", () => press(N.last), { settle: 1200 });
    await step("NAME/VALUE on (page 1)", () => press(N.nameValue));
    for (const pg of [2, 3, 4]) await step(`page right → ${pg} (values on)`, () => press(N.pageR));
    await step("NAME/VALUE off (page 4)", () => press(N.nameValue));
    await step("p4 V-Pot 1 -1 (reveal / No Bus?)", () => turn(0, -1), { settle: 900 });
    await step("p4 V-Pot 1 -1 again (wrap?)", () => turn(0, -1), { settle: 900 });
    await step("p4 V-Pot 1 +1", () => turn(0, 1), { settle: 900 });
    await step("p4 V-Pot 1 +1 again", () => turn(0, 1), { settle: 900 });
    await step("p4 V-Pot 1 +1 third (wrap?)", () => turn(0, 1), { settle: 900, again: 3000 });
    await step("p4 NAME/VALUE on", () => press(N.nameValue));
    await step("p4 NAME/VALUE off", () => press(N.nameValue));
    await step("page left → 3", () => press(N.pageL));
    await step("page left → 2", () => press(N.pageL));
    await step("p2 NAME/VALUE on", () => press(N.nameValue));
    await step("p2 V-Pot 1 -1 (values on)", () => turn(0, -1), { settle: 900 });
    await step("p2 V-Pot 1 +1 (values on)", () => turn(0, 1), { settle: 900 });
    await step("p2 NAME/VALUE off", () => press(N.nameValue));
    await step("page left → 1", () => press(N.pageL));
    await step("p1 NAME/VALUE on", () => press(N.nameValue));
    await step("p1 NAME/VALUE off", () => press(N.nameValue));
    await step("page right ×3 → 4", async () => { await press(N.pageR); await wait(300); await press(N.pageR); await wait(300); await press(N.pageR); });
    for (let k = 1; k <= 8; k++) {
      if (/^\s*no\s*bus/i.test((await snap()).up.slice(0, 7))) break;   // send 1 is back on "No Bus"
      await step(`cleanup: p4 V-Pot 1 -1 (#${k})`, () => turn(0, -1), { settle: 900 });
    }
    await step("PAN (end)", () => press(N.pan), { settle: 1200, windows: true });
  } else {
  await step("connected, PAN", () => press(N.pan), { settle: 2500, windows: true });
  await step("PAN page left", () => press(N.pageL));
  await addTrack(N.f1, "audio track 1");
  await addTrack(N.f1, "audio track 2");
  await addTrack(N.f2, "instrument track");
  await addTrack(N.f5, "FX channel");
  await step("PAN after adding tracks", () => press(N.pan), { settle: 1500 });
  await step("UNDO (0x46)", () => press(N.undo), { settle: 1500 });
  await step("REDO (0x47)", () => press(N.redo), { settle: 1500 });

  // Pan, values and faders on strip 1
  await step("V-Pot 1 +3 (pan right)", () => turn(0, 3), { settle: 300, again: 3500 });
  await step("V-Pot 1 -3 (pan back)", () => turn(0, -3), { settle: 300, again: 3500 });
  await step("NAME/VALUE on", () => press(N.nameValue));
  await step("NAME/VALUE off", () => press(N.nameValue));
  let fader0 = (await snap()).faders[0];
  await step("fader 1 touch + move to 0.6", async () => { await send([0x90, N.touch, 0x7F]); await send([0xE0, Math.round(0.6 * 16383) & 0x7F, Math.round(0.6 * 16383) >> 7]); return "was " + fader0; }, { settle: 300, again: 3000 });
  await step("fader 1 back + release", async () => { if (fader0 != null) await send([0xE0, fader0 & 0x7F, fader0 >> 7]); await wait(80); await send([0x90, N.touch, 0x00]); }, { settle: 600 });
  await step("MUTE strip 1", () => press(N.mute));
  await step("MUTE strip 1 again", () => press(N.mute));
  await step("SHIFT+BANK right", () => shifted(N.bankR));
  await step("SHIFT+BANK left", () => shifted(N.bankL));
  await step("SELECT strip 1", () => press(N.select));

  // Inserts of the selected channel
  await step("PLUG-INS", () => press(N.plugins), { settle: 1200 });
  await step("PLUG-INS page left", () => press(N.pageL));
  await step("V-Pot 1 +1 (next slot)", () => turn(0, 1));
  await step("V-Pot 1 -1 (slot 1)", () => turn(0, -1));
  for (let k = 1; k <= 6; k++) await step(`V-Pot 3 +1 (#${k})`, () => turn(2, 1), { settle: 1500, windows: k === 1 || k === 6 });
  await step("V-Pot 3 +5 (one message, 5 ticks)", () => turn(2, 5), { settle: 1500 });
  await step("V-Pot 3 -2 (one message, 2 ticks)", () => turn(2, -2), { settle: 1500 });
  for (let k = 1; k <= 4; k++) await step(`V-Pot 3 -63 (#${k})`, () => turn(2, -63), { settle: 1500 });
  await step("V-Pot 3 -1 at the start (wrap?)", () => turn(2, -1), { settle: 1500, windows: true });
  await step("PLUG-INS page right", () => press(N.pageR));
  await step("PLUG-INS page left", () => press(N.pageL));

  // Master inserts (Stereo Out)
  await step("MASTER (0x51)", () => press(N.master), { settle: 1200 });
  await step("MASTER page left", () => press(N.pageL));
  await step("MASTER V-Pot 1 +1", () => turn(0, 1));
  await step("MASTER V-Pot 1 -1", () => turn(0, -1));
  await step("MASTER V-Pot 3 +1", () => turn(2, 1), { settle: 1500 });
  await step("MASTER V-Pot 3 -1", () => turn(2, -1), { settle: 1500 });

  // Instruments: select the instrument track (strip 3)
  await step("PAN", () => press(N.pan));
  await step("SELECT strip 3", () => press(N.select + 2));
  await step("INSTRUMENT (0x50)", () => press(N.instrument), { settle: 1200 });
  await step("INSTRUMENT page left", () => press(N.pageL));
  await step("SHIFT+INSTRUMENT (rack)", () => shifted(N.instrument), { settle: 1200 });
  await step("rack page left", () => press(N.pageL));
  await step("rack V-Pot 1 +1", () => turn(0, 1));
  await step("rack V-Pot 1 -1", () => turn(0, -1));
  await step("rack V-Pot 1 +1 again", () => turn(0, 1));
  await step("rack V-Pot 3 +1 (empty slot)", () => turn(2, 1), { settle: 2500, windows: true });
  await step("rack V-Pot 3 -1", () => turn(2, -1), { settle: 2500, windows: true });

  // Sends of audio track 1
  await step("PAN", () => press(N.pan));
  await step("SELECT strip 1", () => press(N.select));
  await step("LAST (sends)", () => press(N.last), { settle: 1200 });
  for (let k = 0; k < 4; k++) await step(`sends page right #${k + 1}`, () => press(N.pageR));
  await step("sends V-Pot 1 +1 (bus of send 1?)", () => turn(0, 1), { settle: 1200 });
  await step("sends V-Pot 1 -1", () => turn(0, -1), { settle: 1200 });
  for (let k = 0; k < 4; k++) await step(`sends page left #${k + 1}`, () => press(N.pageL));
  await step("FIRST (routing)", () => press(N.first));

  // Windows
  await step("MIXER (0x4E)", () => press(N.mixer), { settle: 1500, windows: true });
  await step("MIXER again", () => press(N.mixer), { settle: 1500, windows: true });
  await step("PAN (end)", () => press(N.pan), { settle: 1200, windows: true });
  }

  const rx = await page.evaluate(() => P.log);
  fs.writeFileSync(path.join(OUT, "probe.json"), JSON.stringify({ date: new Date().toISOString(), steps, rx: rx.slice(0, 4000) }, null, 1), "utf8");
  const md = ["# MCU probe on the real Cubase", `Date: ${new Date().toISOString()}`, ""];
  for (const s of steps) {
    md.push(`### ${s.name}${s.note ? " — " + s.note : ""}`, "```", `U|${s.up}|`, `L|${s.low}|`);
    if (s.lowLater !== undefined) md.push(`U later|${s.upLater}|`, `L later|${s.lowLater}|`);
    md.push("```", `LEDs on: ${Object.keys(s.leds).map((k) => "0x" + (+k).toString(16)).join(" ") || "-"} · faders: ${JSON.stringify(s.faders)} · rings: ${JSON.stringify(s.rings)}`);
    if (s.windows) md.push(`Windows: ${s.windows}`);
    md.push("");
  }
  fs.writeFileSync(path.join(OUT, "probe.md"), md.join("\n"), "utf8");
  console.log(`\nWrote ${path.join(OUT, "probe.md")}`);
  await browser.close();
})();

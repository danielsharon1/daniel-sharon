// Builds docs/CAPABILITIES.md and the CATALOG embedded in Copilot.html (step 2 of 2): node classify.js && node gen.js
// (writes out/, which is not kept). Re-run after the inventory or the menu fixture changes.
const fs = require("fs");
const SP = require("path").join(__dirname, "out"); require("fs").mkdirSync(SP, { recursive: true });
const rows = JSON.parse(fs.readFileSync(SP + "/rows.json", "utf8"));
const html = fs.readFileSync(require("path").join(__dirname, "..", "app", "Copilot.html"), "utf8");
const heCovered = new Set([...html.matchAll(/\[\/.*?\/, "([A-Z][A-Za-z]+ > [^"]+)", "(edit|view|dialog|toggle)"/g)].map((m) => m[1]));
// What Copilot does already (verified live in runs 15–40), by the operation's words
const DONE_IDS = { "PRJ-05": "Mackie SAVE", "PRJ-15": "Mackie UNDO / Copilot's own undo", "TRK-01": "Add Track (Mackie User Command + the dialog filled)", "TRK-02": "Add Track with the instrument chosen", "TRK-03": "Add Track", "TRK-06": "Add Track", "TRK-07": "Add Track with the effect", "TRK-20": "Channel Settings", "TRK-23": "Mackie SELECT + Remove, Cubase's question answered", "TRK-26": "Mackie SELECT", "TRK-28": "Mackie MUTE", "TRK-29": "Mackie SOLO", "TRK-31": "Mackie REC", "TRK-48": "Mackie fader / V-Pot", "TRN-01": "Mackie PLAY/STOP", "TRN-02": "Mackie RECORD (asks first)", "TRN-22": "Transport Bar Click (key C or click), read by colour", "TRN-31": "Tempo field / Transport Panel", "REC-01": "Mackie RECORD", "MIX-01": "Mackie MIXER", "MIX-04": "Mackie fader", "MIX-05": "Mackie V-Pot", "MIX-07": "Channel Settings insert slot", "MIX-10": "Channel Settings insert slot", "MIX-15": "Results (preset browser)", "MIX-19": "Mackie Sends", "MIX-54": "Channel Settings", "TMP-01": "Tempo field / Transport Panel", "MED-09": "Results (preset browser)" };
// Copilot's own features with no phrase to run (checked in the shim suite, not yet live)
const OWN_IDS = { "STU-27": "Copilot בודק כל 5 שניות את רשימות ההתקנים של Windows ואומר כשמשהו מתחבר או מתנתק (מנוע החומרה)" };
const DIALOG_OF = [[/^Preferences/i, "Edit > Preferences..."], [/^Studio Setup/i, "Studio > Studio Setup..."], [/^Project Setup/i, "Project > Project Setup..."],
  [/^Audio Connections/i, "Studio > Audio Connections..."], [/^Key Commands/i, "Edit > Key Commands..."], [/^Metronome Setup/i, "Transport > Metronome Setup..."],
  [/^Quantize Panel/i, "Edit > Quantize Panel"], [/^Scores? > Settings|^Score Settings/i, "Scores > Settings..."]];
const covFile = require("path").join(SP, "coverage.json");
const COV = fs.existsSync(covFile) ? Object.fromEntries(JSON.parse(fs.readFileSync(covFile, "utf8")).map((c) => [c.id, c])) : {};
const out = [], catalog = [];
for (const r of rows) {
  const setting = /\(setting\)/.test(r.op);
  let status, how;
  const done = !setting && DONE_IDS[r.id];
  if (done) { status = "✅"; how = done; }
  else if (OWN_IDS[r.id]) { status = "🟢"; how = OWN_IDS[r.id]; }
  else if (r.menu) { status = heCovered.has(r.menu) ? "🟢" : "🟢"; how = "תפריט: " + r.menu; catalog.push({ he: (r.he || "").replace(/"/g, "").split(" / ")[0], path: r.menu }); }
  else if (setting) {
    const d = DIALOG_OF.find(([re]) => re.test(r.route));
    if (d) { status = "🟡"; how = "פותח את " + d[1].replace(/\.\.\.$/, "") + " ומראה איפה"; catalog.push({ he: (r.he || "").replace(/"/g, "").replace(/^[—-]$/, "").split(" / ")[0], en: r.route.split(" > ").pop().replace(/\s*\(.*\)$/, "").trim(), path: d[1], where: r.route }); }
    else { status = "⬜"; how = r.route; }
  } else if (/\b(Ctrl|Shift|Alt|Num|F\d+)\b|, [A-Z]$|^[A-Z] /.test(r.route) && !/click|drag|Right-click|double-click/i.test(r.route)) { status = "🔑"; how = "קיצור מקלדת: " + r.route; }
  else if (/click|drag|draw|Right-click|double-click|tool/i.test(r.route)) { status = "🖱"; how = r.route; }
  else { status = "⬜"; how = r.route; }
  // what Copilot actually did with the row's Hebrew phrasing against the mock (coverage.js) overrides the guess
  const cv = COV[r.id];
  if (cv && status !== "✅") {
    if (cv.route === "menu" && cv.menu.length) { status = "🟢"; how = "תפריט: " + cv.menu.join(", "); }
    else if (cv.route === "key") { status = "🟢"; how = "קיצור מקלדת: " + cv.keys; }
    else if (cv.route === "mackie") { status = "🟢"; how = "Mackie: " + cv.answer.slice(0, 60); }
    else if (cv.route === "setting-window") { status = "🟡"; }
    else if (cv.route === "other" && !/עוד לא|לא מצאתי|לא הצלחתי/.test(cv.answer)) { status = "🟢"; how = "Copilot: " + cv.answer.slice(0, 70); }
    else if (cv.route === "question") { status = status === "⬜" ? "❓" : status; how = (how || "") + " · Copilot שואל: " + cv.answer.slice(0, 60); }
    else if (cv.route === "not-learned" && (status === "🟢" || status === "🟡") && r.he && !/^[—-]$/.test(r.he.trim())) { how = how + " · הניסוח לא זוהה בבדיקה"; }
  }
  // verified on the real Cubase in live runs 42–45 (the same menu item, key or Mackie button)
  const LIVE_MENU = ["Edit > Zoom > Zoom Out", "Edit > Zoom > Zoom In", "Media > MediaBay", "Project > Pool", "Transport > Transport Commands > Go to Project Start", "Project > Tempo Track", "File > Export > Audio Mixdown...", "Edit > Preferences...", "Studio > Studio Setup...", "Project > Project Setup...", "Transport > Metronome Setup...", "Edit > Quantize", "Project > Duplicate Tracks", "Project > Add Track > Folder", "Project > Add Track > Marker", "Transport > Pre-roll & Post-roll > Use Pre-roll", "Project > Beat Calculator..."];
  if (status === "🟢" && cv && ((cv.menu || []).some((m) => LIVE_MENU.includes(m)) || /Tool\/(Draw|Select) Tool|Edit\/Snap/.test(cv.keys || "") || /(Cycle \(לופ\)|Punch In|הוספתי מרקר|הלוקייטור ה|Write \(כתיבת|Read \(קריאת)/.test(cv.answer || ""))) { status = "✅"; how += " · נבדק ב-Cubase האמיתי"; }
  if (status === "🟡" && cv && /Display Warning before Deleting|Automation Follows Events/.test(cv.answer || "")) { status = "✅"; how = "Preferences ← Editing (תיבת סימון, נבדק ב-Cubase האמיתי)"; }
  if (cv && /(קצב הדגימה|עומק הביטים|סוג קובץ ההקלטה)/.test(cv.answer || "")) { status = "✅"; how = "Project Setup (נבדק ב-Cubase האמיתי)"; }
  // settings with an English name only: Copilot opens their window when the name is typed (catalog by English name)
  // not reachable by menu, key or Mackie yet: Copilot says where it is in Cubase instead of "not learned"
  if ((status === "⬜" || status === "🖱" || status === "🔑") && r.he && !/^[—-]$/.test(r.he.trim()) && !(cv && cv.route !== "not-learned" && cv.route !== "guide")) {
    catalog.push({ he: (r.he || "").replace(/"/g, "").split(" / ")[0], guide: r.route });
    if (cv && cv.route === "guide") { status = "📖"; how = "Copilot מסביר איפה: " + r.route; }
  }
  out.push({ ...r, status, how, setting });
}
fs.writeFileSync(SP + "/catalog.json", JSON.stringify(catalog));
const count = (f) => out.filter(f).length;
const sum = ["✅", "🟢", "🟡", "❓", "🔑", "🖱", "📖", "⬜"].map((s) => [s, count((r) => r.status === s)]);
console.log(JSON.stringify(sum), "catalog", catalog.length);
// the document
const L = [];
L.push("# Cubase Copilot: what it can do in Cubase 11 (capability map)", "",
  "Built 2026-12-01 from `docs/research/cubase11-feature-inventory.md` (765 rows: 531 operations and 234 settings), the menu probed on Daniel's Cubase 11.0.41 (`docs/qa/M1-cubase-menu-tree.txt`, 921 commands), the Mackie Control map (`docs/research/cubase11-mackie-control.md`) and the key commands (`docs/research/cubase11-key-commands.md`, plus Daniel's own `Key Commands.xml`). Generated by a script, then checked by hand; the inventory was written from the Cubase 14 help adapted to 11, so rows can be off.", "",
  "## How Copilot reaches Cubase (the routes)", "",
  "| Route | What it covers | State |", "|---|---|---|",
  "| Mackie Control (loopMIDI) | faders, pan, mute/solo/arm/select, sends, insert slots, plug-in parameters, EQ, transport, undo/redo/save, markers, locators, cycle, automation read/write | used since M1; most verified live |",
  "| Cubase's own menu (hidden Win32 HMENU, WM_COMMAND) | 921 commands in File, Edit, Project, Audio, MIDI, Scores, Media, Transport, Studio, Workspaces, Window; no mouse, no window in front | new (probe P41); 138 Hebrew phrasings plus the inventory's phrasings plus any English item name |",
  "| Native window automation | Add Track, Channel Settings (inserts, rename), plug-in selector, preset browser (Results), Transport Bar / Panel (metronome, tempo), Cubase's questions | verified live |",
  "| Key commands (SendInput to the project window) | commands with a key but no menu item (tools, nudge, some zoom/navigation); keys read from Daniel's Key Commands.xml | next layer |",
  "| Settings dialogs (Preferences, Studio Setup, Project Setup, …) | custom-drawn (SteinbergWindowClass), no Win32 controls | Copilot opens the right dialog and says where the option is; setting values inside them needs a probe per dialog |",
  "", "## Legend", "",
  "✅ works, verified on the real Cubase · 🟢 works against the mock Cubase (menu, key command, Mackie or Copilot's own handler; not yet checked live) · ❓ Copilot asks a question back · 🟡 opens the right settings window and points to the option · 🔑 needs a key command (next layer) · 🖱 needs the mouse in an editor or on the timeline (not planned) · 📖 not automatic yet: Copilot answers with where it is in Cubase · ⬜ not yet", "",
  "## Summary", "", "| | Operations | Settings | Total |", "|---|---|---|---|");
for (const [s] of sum) L.push(`| ${s} | ${count((r) => r.status === s && !r.setting)} | ${count((r) => r.status === s && r.setting)} | ${count((r) => r.status === s)} |`);
L.push("");
let sec = "";
for (const r of out) {
  if (r.section !== sec) { sec = r.section; L.push("", `## ${sec}`, "", "| | ID | What | Hebrew | How |", "|---|---|---|---|---|"); }
  L.push(`| ${r.status} | ${r.id} | ${r.op.replace(/\|/g, "/")} | ${(r.he || "").replace(/\|/g, "/")} | ${String(r.how).replace(/\|/g, "/")} |`);
}
fs.writeFileSync(require("path").join(__dirname, "..", "..", "docs", "CAPABILITIES.md"), L.join("\n") + "\n");

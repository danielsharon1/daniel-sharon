// Step 1 of 2 for docs/CAPABILITIES.md: parses docs/research/cubase11-feature-inventory.md and matches each row to an
// item of the probed menu (test/fixtures/cubase-menu.json); writes out/rows.json. Then: node gen.js
const fs = require("fs"); fs.mkdirSync(require("path").join(__dirname, "out"), { recursive: true });
const menu = require(require("path").join(__dirname, "..", "test", "fixtures", "cubase-menu.json"));
const norm = (p) => String(p).toLowerCase().replace(/\.\.\.|…/g, "").replace(/&/g, "").replace(/\s+/g, " ").trim();
const inv = fs.readFileSync(require("path").join(__dirname, "..", "..", "docs", "research", "cubase11-feature-inventory.md"), "utf8").split("\n");
const rows = [];
let section = "";
for (const l of inv) {
  if (/^## \d+\./.test(l)) section = l.replace(/^## /, "");
  const m = l.match(/^\| ([A-Z]{2,4}-\d+) \| (.*?) \| (.*?) \| (.*?) \|(?: (.*?) \|)?(?: (.*?) \|)?$/);
  if (!m) continue;
  const setting = /\(setting\)/.test(m[2]);
  rows.push(setting ? { id: m[1], section, op: m[2], route: m[3], type: m[4], he: m[5] || "" } : { id: m[1], section, op: m[2], he: m[3], route: m[4] });
}
const menuNorm = menu.map((x) => ({ ...x, n: norm(x.path) }));
const leafN = (p) => norm(String(p).split(" > ").pop()).replace(/^(to|the) /, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
// the same item when the inventory's path differs a little from Cubase 11's ("Edit > Move > To Front" is
// "Edit > Move to > Front"; "Audio > Process > Stereo Flip" is "Audio > Processes > Stereo Flip"): same top menu,
// same last words
function looseMenu(c) {
  const parts = c.split(">").map((x) => x.trim()).filter(Boolean); if (parts.length < 2) return null;
  const top = norm(parts[0]), leaf = leafN(c);
  if (leaf.length < 4) return null;
  const hits = menuNorm.filter((x) => x.n.startsWith(top + " ") && !/^audio > plug-ins/.test(x.n) && (leafN(x.path) === leaf || leafN(x.path).startsWith(leaf + " ") || leaf.startsWith(leafN(x.path) + " ")));
  return hits.length === 1 ? hits[0].path : null;
}
function findMenu(route) {
  const cands = String(route).split(/[,;(]|\bor\b/).map((s) => s.trim()).filter((s) => / > /.test(s));
  for (const c of cands) {
    const n = norm(c.replace(/\s*>\s*/g, " > "));
    const hit = menuNorm.find((x) => x.n === n) || menuNorm.find((x) => x.n.endsWith(n.split(" > ").slice(-2).join(" > ")) && n.split(" > ").length >= 2);
    if (hit) return hit.path;
    const loose = looseMenu(c.replace(/\s*>\s*/g, " > ").replace(/ \/ .*$/, ""));
    if (loose) return loose;
  }
  return null;
}
const out = rows.map((r) => ({ ...r, menu: findMenu(r.route) }));
fs.writeFileSync(require("path").join(__dirname, "out", "rows.json"), JSON.stringify(out, null, 0));
const ops = out.filter((r) => !/\(setting\)/.test(r.op)), sets = out.filter((r) => /\(setting\)/.test(r.op));
console.log("rows", out.length, "ops", ops.length, "settings", sets.length, "ops with menu", ops.filter((r) => r.menu).length, "settings with menu", sets.filter((r) => r.menu).length);

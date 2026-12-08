// Local intent classifier, measured on phrasings it was not written from (node intent-eval.js).
// fixtures/intent-blind.json: 112 requests written by a separate agent that never saw the phrase bank (2026-12-08).
// fixtures/intent-heldout.json: 57 more, written before tuning (some later went into the bank, so it reads high).
// Gate as in Copilot.html: score >= 0.6 and margin >= 0.3 runs; score >= 0.4 asks with the next guess; else "not learned".
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "app", "Copilot.html"), "utf8");
const intentLocal = new Function(src.slice(src.indexOf("/* LOCAL-INTENT START */"), src.indexOf("// The intent, made into")) + "; return intentLocal;")();
const NAMES = ["kick", "bass", "lead synth", "pad synth", "hats", "vocal chop", "fx riser", "snare", "clap", "perc loop", "lead", "pad", "vocal", "vocals", "riser", "perc", "drums",
  "קיק", "בס", "לייד", "פד", "פאד", "פאד סינת", "היי האטס", "האטס", "ווקאל", "ווקאלים", "ריזר", "סנר", "קלאפ", "פרק לופ", "פרקשן", "תופים", "התוף"];
let failed = false;
for (const [file, minAll, minRun] of [["intent-blind.json", 0.85, 0.97], ["intent-heldout.json", 0.9, 0.97]]) {
  const cases = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", file), "utf8"));
  let ok = 0, run = 0, runOk = 0, asked = 0, askTop2 = 0;
  for (const [t, want] of cases) {
    const r = intentLocal(t, NAMES); ok += r.intent === want;
    if (r.score >= 0.6 && r.margin >= 0.3) { run++; runOk += r.intent === want; if (r.intent !== want) console.log(`  ran wrong: "${t}" → ${r.intent} (want ${want})`); }
    else if (r.score >= 0.4) { asked++; askTop2 += r.intent === want || r.second === want; }
  }
  const all = ok / cases.length, prec = runOk / (run || 1);
  console.log(`${file}: top-1 ${ok}/${cases.length}; run ${runOk}/${run} right; asked ${asked} (answer among the 2 offered: ${askTop2}); not learned ${cases.length - run - asked}`);
  if (all < minAll || prec < minRun) { failed = true; console.log(`  FAIL: top-1 ${all.toFixed(2)} < ${minAll} or run precision ${prec.toFixed(2)} < ${minRun}`); }
}
process.exit(failed ? 1 : 0);

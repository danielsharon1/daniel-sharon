# Puts out/catalog.json (made by gen.js) into Copilot.html as CATALOG. Usage: python3 embed-catalog.py
import json, os
here = os.path.dirname(os.path.abspath(__file__))
cat = json.load(open(os.path.join(here, "out", "catalog.json"), encoding="utf8"))
cat = [{k: v for k, v in c.items() if v} for c in cat if (c.get("he") or "").strip() or c.get("en")]
p = os.path.join(here, "..", "app", "Copilot.html")
s = open(p, encoding="utf8").read()
i = s.index("const CATALOG = "); j = s.index(";\n", i)
s = s[:i] + "const CATALOG = " + json.dumps(cat, ensure_ascii=False) + s[j:]
open(p, "w", encoding="utf8").write(s)
print(len(cat), "catalog entries embedded")

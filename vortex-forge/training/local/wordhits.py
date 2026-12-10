"""wordhits.py <tag> [<tag> ...]: for each compare.py run, how often each target word of the kh test is heard exactly.

The recogniser's overall letter score barely moves when one sound is wrong; this counts the words that hold the sounds
Daniel heard as wrong: ח / soft כ (sung as k by the model), the glottal stop of ע / א, and a few others he named."""
import json
import re
import sys
from pathlib import Path

HERE = Path("D:/vf-build/train/real/compare")
GROUPS = {
    "kh": "חוזר לחיים חברים חבורה לחשוש שתחנך מחפשים מחכה בחוץ החוף החיים חזקים חם".split(),
    "glottal": "פעמיים להאשים".split(),
    "other": "אנשים אימבצילים שקרנים אמיתיים".split(),
    "named": "אימבצילים ממי לחשוש שקרנים להאשים".split(),   # still wrong with the Hebrew layer (Daniel, round 4)
}


def words(text):
    return re.sub(r"[^\u05d0-\u05ea ]", " ", text).split()


def main(tags):
    for tag in tags:
        res = json.loads((HERE / tag / "results.json").read_text(encoding="utf-8"))
        heard = [set(words(v["heard"])) for v in res.values()]
        line = [f"{tag:10} letters {sum(v['letters'] for v in res.values()) / len(res):5.1f}"]
        for g, ws in GROUPS.items():
            hits = sum(w in h for h in heard for w in ws)
            line.append(f"{g} {hits}/{len(ws) * len(heard)}")
        missed = sorted({w for ws in GROUPS.values() for w in ws if sum(w in h for h in heard) == 0})
        print(" | ".join(line), "| never heard:", " ".join(missed))


if __name__ == "__main__":
    main(sys.argv[1:])

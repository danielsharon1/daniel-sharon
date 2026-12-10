"""Add the Hebrew lyric forms of Kaggle run 6 to dataset/dataset_phon.json (after romanize.py).

lyrics_hebclean: the Hebrew lyrics, a "line x2" written out as the line twice, as it is sung.
lyrics_hebniq:   the same with phonikud's niqqud on about a quarter of the words, so the layer learns to read a
                 niqqud hint on a hard word (אִימְבֶּצִילִים, לְהַאֲשִׁים) instead of guessing its vowels. Stress
                 and meteg marks are dropped, words in romanize.OVERRIDE (phonikud gets them wrong) stay plain,
                 and a clip stays under 500 tokens of the text encoder (the lyric encoder stops at 512).

Run: D:/vf-build/evalvenv/Scripts/python.exe -I -X utf8 hebrew_forms.py
"""
import json
import random
import re
from pathlib import Path

from tokenizers import Tokenizer

HERE = Path(__file__).resolve().parent
TOKENIZER = "C:/VortexForge/ACE-Step-1.5/checkpoints/Qwen3-Embedding-0.6B/tokenizer.json"
SHARE, MAX_TOKENS, SEED = 0.25, 500, 5

MARK = re.compile(r"[\u0591-\u05C7]")
DROP = re.compile(r"[\u05AB\u05BD]")
HEB = re.compile(r"[\u05d0-\u05ea]")
REP = re.compile(r"\s*[xX×]\s*(\d+)\s*$")
END = "<|endoftext|>"


def override_words():
    src = (HERE / "romanize.py").read_text(encoding="utf-8")
    return set(eval(re.search(r"OVERRIDE = (\{.*?\})\n", src, re.S).group(1)))


def expand(text):
    """'line x2' -> the line twice."""
    out = []
    for line in text.split("\n"):
        tail = END if line.endswith(END) else ""
        body = line[: -len(END)] if tail else line
        m = REP.search(body)
        if m:
            body = body[: m.start()]
            out += [body] * (int(m.group(1)) - 1)
        out.append(body + tail)
    return "\n".join(out)


def main():
    tok = Tokenizer.from_file(TOKENIZER)
    ntok = lambda t: len(tok.encode(t, add_special_tokens=False).ids)
    keep_plain = override_words()
    path = HERE / "dataset/dataset_phon.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    rng = random.Random(SEED)
    for s in data["samples"]:
        grid = [line.split(" ") for line in s["lyrics"].split("\n")]
        niq = [line.split(" ") for line in s["lyrics_niqqud"].split("\n")]
        cand = []
        for i, (wh, wn) in enumerate(zip(grid, niq)):
            if len(wh) != len(wn):
                continue
            for j, (a, b) in enumerate(zip(wh, wn)):
                b = DROP.sub("", b)
                if HEB.search(a) and MARK.sub("", b) == a and a.strip(",.?!") not in keep_plain:
                    cand.append((i, j, b))
        rng.shuffle(cand)
        target = int(SHARE * sum(1 for line in grid for w in line if HEB.search(w)))
        used = 0
        for i, j, b in cand:
            if used >= target:
                break
            old, grid[i][j] = grid[i][j], b
            if ntok(expand("\n".join(" ".join(line) for line in grid))) > MAX_TOKENS:
                grid[i][j] = old
                continue
            used += 1
        s["lyrics_hebclean"] = expand(s["lyrics"])
        s["lyrics_hebniq"] = expand("\n".join(" ".join(line) for line in grid))
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print("wrote", path)


if __name__ == "__main__":
    main()

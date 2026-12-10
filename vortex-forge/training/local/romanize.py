"""romanize.py: write Hebrew lyrics the way they sound, so the model need not guess the vowels.

Hebrew without niqqud leaves the vowels to the reader, and the music model guesses them. ACE-Step 1.5 was trained with
half the lyrics of non-Latin scripts turned into a phonemic Latin form, so Latin letters with the vowels written out are
a form it knows. Here: phonikud-onnx (MIT) adds the niqqud, phonikud turns it into IPA with stress, and the IPA becomes
plain Latin letters (sh, kh, ts, y), the stressed vowel marked with an acute accent (á é í ó ú).

    g2pvenv/Scripts/python.exe -I -X utf8 romanize.py <in.json> <out.json> [field]

<in.json> is a list of objects with a "lyrics" field (Hebrew); <out.json> gets the same list with "lyrics_roman" and
"lyrics_niqqud" added. Section tags ([Chorus]) and line breaks stay as they are.
"""
import json
import re
import sys
import unicodedata

from phonikud import phonemize
from phonikud_onnx import Phonikud

MODEL = "D:/vf-build/models/phonikud/phonikud-1.0.int8.onnx"
HEBREW = re.compile(r"[\u0590-\u05FF]")
ACUTE = {"a": "á", "e": "é", "i": "í", "o": "ó", "u": "ú"}
IPA = [("tʃ", "ch"), ("dʒ", "j"), ("ts", "ts"), ("ʃ", "sh"), ("χ", "kh"), ("ʒ", "zh"), ("ʁ", "r"), ("ɡ", "g"),
       ("j", "y"), ("ʔ", "")]


def ipa_to_latin(ipa):
    words = []
    for w in ipa.split(" "):
        stress = "ˈ" in w
        w = w.replace("ˈ", "'")                  # the stress mark comes before the stressed syllable
        for a, b in IPA:
            w = w.replace(a, b)
        if stress:                               # mark the first vowel after the stress mark
            i = w.index("'")
            rest = w[i + 1:]
            m = re.search(r"[aeiou]", rest)
            if m and len(re.findall(r"[aeiou]", w)) > 1:
                rest = rest[:m.start()] + ACUTE[m.group()] + rest[m.end():]
            w = w[:i] + rest
        words.append(w.replace("'", ""))
    return " ".join(words)


def convert(model, text):
    roman, niqqud = [], []
    for line in text.split("\n"):
        s = line.strip()
        if not s or not HEBREW.search(s) or (s.startswith("[") and s.endswith("]")):
            roman.append(line)
            niqqud.append(line)
            continue
        d = model.add_diacritics(s)
        niqqud.append(d.replace("|", ""))
        roman.append(ipa_to_latin(unicodedata.normalize("NFC", phonemize(d))))
    return "\n".join(roman), "\n".join(niqqud)


HEAD, TAIL = "# Lyric\n", "<|endoftext|>"


def convert_field(model, text):
    """Training lyrics come wrapped as the engine wraps them ('# Languages\\nhe\\n\\n# Lyric\\n...<|endoftext|>')."""
    if HEAD in text and text.endswith(TAIL):
        pre, body = text.split(HEAD, 1)
        r, n = convert(model, body[:-len(TAIL)])
        return pre + HEAD + r + TAIL, pre + HEAD + n + TAIL
    return convert(model, text)


def main(src, dst, field="lyrics"):
    model = Phonikud(MODEL)
    data = json.load(open(src, encoding="utf-8"))
    items = data["samples"] if isinstance(data, dict) else data          # dataset.json or heldout.json
    for it in items:
        if it.get(field):
            it["lyrics_roman"], it["lyrics_niqqud"] = convert_field(model, it[field])
    json.dump(data, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(len(items), "lyrics written to", dst)


if __name__ == "__main__":
    main(*sys.argv[1:])

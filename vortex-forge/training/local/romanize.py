"""romanize.py: write Hebrew lyrics the way they sound, so the model need not guess the vowels.

Hebrew without niqqud leaves the vowels to the reader, and the music model guesses them. ACE-Step 1.5 was trained with
half the lyrics of non-Latin scripts turned into a phonemic Latin form, so Latin letters with the vowels written out are
a form it knows. Here: phonikud-onnx (MIT) adds the niqqud, phonikud turns it into IPA with stress, and the IPA becomes
plain Latin letters (sh, kh, ts, y), the stressed vowel marked with an acute accent (á é í ó ú).

Daniel heard the words still wrong (2026-12-10), so on top of phonikud: pairs end in -áyim (yadáyim, not yadayím),
plurals in -ím, -ót and -út are stressed last, doubled consonants go, two vowels in a row get an apostrophe (na'ím), 'x2'
is dropped, and his spoken shortenings (תה, תצמי, תרגלים...) are spelled as he sings them (OVERRIDE).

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
PLAIN = {v: k for k, v in ACUTE.items()}
VOWEL = "aeiouáéíóú"
IPA = [("tʃ", "tsh"), ("dʒ", "j"), ("ts", "ts"), ("ʃ", "sh"), ("χ", "kh"), ("ʒ", "zh"), ("ʁ", "r"), ("ɡ", "g"),
       ("j", "y"), ("ʔ", "")]

# Words phonikud gets wrong in Daniel's lyrics, mostly his spoken shortenings: ת for 'את ה', תה for אתה.
OVERRIDE = {
    "תה": "ta", "תך": "tkha", "תצלמו": "tetsalmú", "תרגעים": "taregaím", "תרגלים": "taragláyim",
    "תהרגלים": "tahergelím", "תראש": "tarósh", "תצמי": "tatsmí", "תמשחק": "tamiskhák", "תהשלכות": "tahashlakhót",
    "תטוב": "tatóv", "תדרך": "tadérekh", "תכסף": "takésef", "תקו": "takúa", "תפחד": "tifkhád", "בשאול": "bisheól",
    "מנתב": "menatév", "הפרקט": "haparkét", "וורוד": "varód", "התמוטטות": "hitmotetút", "אימבצילים": "imbetsilím",
    "למשבצות": "lamishbetsót", "מסקנות": "maskanót", "מסדרון": "misderón", "טסף": "tas", "הדוושל": "hadavshá",
    "אההה": "aaa", "חווה": "khové", "בחרת": "bakhárta", "דפקט": "défekt", "ושאכטה": "veshákhta", "12": "shtéym esré",
    "לחשוש": "lakhshósh", "אנלא": "anló", "יו": "yu", "נואו": "nóu", "איט": "it",
}
# Pairs (dual) end in -áyim, stressed before the end; phonikud stresses the end. Prefixes are taken off first.
DUAL = {"ידיים", "ידים", "רגליים", "עיניים", "אוזניים", "אזניים", "שמיים", "מים", "ברכיים", "שיניים",
        "שפתיים", "כנפיים", "כפיים", "נעליים", "מכנסיים", "משקפיים", "אופניים", "מספריים", "צהריים", "פעמיים",
        "יומיים", "שבועיים", "חודשיים", "שנתיים", "מאתיים", "אלפיים", "ירושלים", "מצריים", "מותניים", "ירכיים"}
PREFIX = "והבלמשכ"
REPEAT = re.compile(r"\s*[xX×]\s*\d+\b")                  # 'x2' tells a singer to repeat; it is not sung
MARKS = re.compile(r"[\u0591-\u05AF\u05BD\u05C4\u05C5]")   # cantillation, meteg: not needed to read the vowels


def strip_prefix(word, known):
    for i in range(0, 3):
        if word[i:] in known:
            return word[i:]
        if i < len(word) and word[i] not in PREFIX:
            break
    return None


def stress_last(w, ending):
    """Put the accent on the vowel that starts `ending` (and take it off the others)."""
    bare = "".join(PLAIN.get(c, c) for c in w)
    if not bare.endswith(ending) or sum(c in "aeiou" for c in bare) < 2:
        return w
    w = bare
    i = len(w) - len(ending)
    return w[:i] + ACUTE[w[i]] + w[i + 1:]


def fix_word(word, niqqud, latin):
    """Hebrew stress rules phonikud misses, then spelling the model can't misread."""
    core = re.sub(r"[^\u05D0-\u05EA]", "", word)
    nq = MARKS.sub("", unicodedata.normalize("NFD", niqqud))
    nq = re.sub(r"[^\u05B0-\u05BC\u05C1\u05C2\u05C7\u05D0-\u05EA]", "", nq)
    dual = strip_prefix(core, DUAL) or (re.search("\u05B7\u05BC?י\u05B4(?!\u05BC)י?ם$", nq)
                                        and not strip_prefix(core, {"חיים"}))
    if dual:
        latin = stress_last(latin.replace("ayím", "ayim"), "ayim")
    elif re.search("\u05B4\u05BC?ים$", nq):              # plural -ím, and חיים: always the last syllable
        latin = stress_last(latin, "im")
    elif re.search("[\u05B9\u05BA]\u05BC?ת$", nq):        # -ót
        latin = stress_last(latin, "ot")
    elif re.search("ו\u05BCת$", nq):                      # -út
        latin = stress_last(latin, "ut")
    latin = latin.replace("ie", "i")                        # phonikud's 'mieskhák', 'biefním': a vowel too many
    latin = re.sub(r"(kh|sh|ts|[bdfgklmnprstvz])\1", r"\1", latin)    # no doubled consonants in spoken Hebrew
    return re.sub(f"([{VOWEL}])(?=[{VOWEL}])", r"\1'", latin)        # na'ím, not 'naím' read as one syllable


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


def latin_word(word, niqqud):
    """One word: Daniel's own form if listed, else phonikud's, with the stress and spelling fixed."""
    core = re.sub(r"[^א-ת\d]", "", word)
    tail = re.search(r"[,.!?;:…\"']*$", word).group()
    if core in OVERRIDE:
        latin = OVERRIDE[core]
    else:
        latin = ipa_to_latin(unicodedata.normalize("NFC", phonemize(niqqud)))
        latin = re.sub(r"[,.!?;:…\"]+$", "", latin)
    parts = [fix_word(word, niqqud, p) if core not in OVERRIDE else
             re.sub(f"([{VOWEL}])(?=[{VOWEL}])", r"\1'", p) for p in latin.split(" ")]
    return " ".join(parts) + tail


def convert(model, text):
    roman, niqqud = [], []
    for line in text.split("\n"):
        s = REPEAT.sub("", line).strip()
        if not s or not HEBREW.search(s) or (s.startswith("[") and s.endswith("]")):
            roman.append(line)
            niqqud.append(line)
            continue
        d = model.add_diacritics(s).replace("|", "")
        niqqud.append(d)
        words, marked = s.split(), d.split()
        if len(words) != len(marked):                      # can't pair the words up: the whole line as phonikud has it
            roman.append(ipa_to_latin(unicodedata.normalize("NFC", phonemize(d))))
            continue
        roman.append(" ".join(latin_word(w, m) for w, m in zip(words, marked)))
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

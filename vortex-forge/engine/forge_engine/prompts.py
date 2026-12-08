"""The caption: what the music model is told about the track.

ACE-Step was trained on captions that describe the sound in two or three sentences, and gives back something generic
for a bare "trance". Suno's Simple mode expands short requests in the same way. So the genre that was named
(genres.py) adds its own description to whatever the user wrote.
"""
from __future__ import annotations

import re

from .genres import Genre, find_genre

MAX_CAPTION = 500      # ACE-Step's own limit is 512 characters
DETAILED = 120         # a request this long describes its own sound: the genre only adds its groove

_VOCALS = re.compile(r"\b(vocals?|vocalist|voices?|sing(s|er|ers|ing)?|sung|rap(s|per|ping)?|chants?|choirs?|choral|lyrics)\b", re.I)
_SUNG = re.compile(r"\b(vocals?|voices?|singing|sung|rapper|chants?)\b", re.I)     # in a genre's caption
_SUNG_SECTION = re.compile(r"\b(vocals?|voices?|sing-along|sung|rap(ped)?|chant(ed)?|choir)\b", re.I)
_NO_VOCALS = re.compile(r"\b(no|without)\s+(any\s+)?(vocals?|singing|voices?|lyrics)\b|\binstrumental\b", re.I)

# The model reads English. A Hebrew word that isn't here is left out of the caption.
_HEBREW = {
    "בלי שירה": "instrumental", "ללא שירה": "instrumental", "בלי מילים": "instrumental", "אינסטרומנטלי": "instrumental",
    "קול נשי": "female vocal", "קול גברי": "male vocal", "קול של אישה": "female vocal", "קול של גבר": "male vocal",
    "זמרת": "female singer", "זמר": "male singer", "ראפר": "male rapper", "ראפרית": "female rapper", "מקהלה": "choir",
    "שירה": "vocals", "קולות": "vocals", "בעברית": "in Hebrew", "ישראלי": "Israeli", "ישראלית": "Israeli", "מזרחי": "Mizrahi",
    "מזרחית": "Mizrahi", "ערבי": "Arabic", "ערבית": "Arabic", "אוריינטלי": "oriental", "ים תיכוני": "Mediterranean",
    "גיטרה חשמלית": "electric guitar", "גיטרה אקוסטית": "acoustic guitar", "גיטרה": "guitar", "גיטרות": "guitars",
    "פסנתר": "piano", "כינור": "violin", "כינורות": "violins", "צ'לו": "cello", "כלי מיתר": "strings", "מיתרים": "strings",
    "חליל": "flute", "חצוצרה": "trumpet", "סקסופון": "saxophone", "קלרינט": "clarinet", "כלי נשיפה": "brass", "אקורדיון": "accordion",
    "עוד": "oud", "קאנון": "qanun", "דרבוקה": "darbuka", "סיטאר": "sitar", "בוזוקי": "bouzouki", "תופים": "drums", "תוף": "drum",
    "כלי הקשה": "percussion", "פרקשן": "percussion", "בס": "bass", "קיק": "kick", "סנייר": "snare", "סינתיסייזר": "synthesizer",
    "סינתי": "synth", "סינת": "synth", "ליד": "lead", "פאדים": "pads", "אסיד": "acid", "תזמורת": "orchestra", "אורגן": "organ",
    "אפל": "dark", "אפלה": "dark", "חשוך": "dark", "כבד": "heavy", "כבדה": "heavy", "שמח": "happy", "שמחה": "happy", "עצוב": "sad",
    "עצובה": "sad", "רומנטי": "romantic", "מרגש": "emotional", "מרגשת": "emotional", "אנרגטי": "energetic", "אנרגטית": "energetic",
    "אגרסיבי": "aggressive", "אגרסיבית": "aggressive", "רגוע": "calm", "רגועה": "calm", "חלומי": "dreamy", "אווירתי": "atmospheric",
    "היפנוטי": "hypnotic", "היפנוטית": "hypnotic", "מלודי": "melodic", "מלודית": "melodic", "קצבי": "rhythmic", "קצבית": "rhythmic",
    "מהיר": "fast", "מהירה": "fast", "איטי": "slow", "איטית": "slow", "חזק": "powerful", "חזקה": "powerful", "אפי": "epic",
    "מסתורי": "mysterious", "פסיכדלי": "psychedelic", "פסיכדלית": "psychedelic", "פסיכדליים": "psychedelic", "מסיבה": "party",
    "מסיבות": "party", "מועדון": "club", "חתונה": "wedding", "קיץ": "summer", "לילה": "night", "מודרני": "modern", "מודרנית": "modern",
    "ישן": "old-school", "רטרו": "retro", "שנות השמונים": "1980s", "שנות ה-80": "1980s", "שנות התשעים": "1990s", "שנות ה-90": "1990s",
    "אקוסטי": "acoustic", "אקוסטית": "acoustic", "אלקטרוני": "electronic", "אלקטרונית": "electronic", "קליט": "catchy", "קליטה": "catchy",
    "עמוק": "deep", "עמוקה": "deep", "עם": "with",
}
_HEBREW_RE = re.compile(r"(?<![א-ת])[ובהלמשכ]?(" + "|".join(re.escape(w) for w in sorted(_HEBREW, key=len, reverse=True))
                        + r")(?![א-ת])")


def to_english(text: str) -> str:
    """A Hebrew description as English caption words: the genre, then the words this knows."""
    if not re.search("[א-ת]", text):
        return text.strip()
    genre = find_genre(text)
    english = _HEBREW_RE.sub(lambda m: _HEBREW[m[1]], text)
    english = re.sub(r"[א-ת][א-ת'\"׳״-]*", " ", english)
    english = re.sub(r"\s+", " ", english)
    english = re.sub(r"\s*([,.])(\s*[,.])*", r"\1", english)
    english = re.sub(r"^(\s*(with|and)\b\s*|[\s,.-]+)+|((\s|^)(with|and)|[\s,.-])+$", "", english)
    if genre and find_genre(english) is not genre:
        english = f"{genre.name}, {english}" if english else genre.name
    return english.strip()


def wants_vocals(text: str) -> bool:
    """Whether a description asks for a voice."""
    text = to_english(text)
    return bool(_VOCALS.search(text)) and not _NO_VOCALS.search(text)


def arrangement(genre: Genre, vocals: bool) -> str:
    """The genre's sections as tags, for a track nobody wrote lyrics for."""
    tags = []
    for section in genre.sections:
        name, _, what = section.partition(" - ")
        if not vocals and _SUNG_SECTION.search(what):
            what = ""
        if vocals or not _SUNG_SECTION.search(name):
            tags.append(f"[{name} - {what}]" if what else f"[{name}]")
    return "\n\n".join(tags)


def _sentences(text: str) -> list[str]:
    return [s.strip() for s in re.findall(r"[^.]+\.", text.rstrip(".") + ".")]


def build_caption(text: str, vocals: bool, vocal_gender: str | None = None) -> str:
    """The user's words, then what the genre they named is made of.

    vocals: somebody sings or raps. The caption must agree with the lyrics, so without them it doesn't mention a voice.
    """
    genre = find_genre(text)
    text = to_english(text)
    parts = [text.rstrip(". ") + "."] if text else []
    voice = ""
    if vocals and vocal_gender in ("male", "female"):
        voice = f"{vocal_gender.capitalize()} vocal."
    elif vocals and genre and genre.vocals and not _VOCALS.search(text):
        voice = genre.vocals[0].upper() + genre.vocals[1:].rstrip(". ") + "."
    if genre:
        for s in _sentences(genre.caption)[:1 if len(text) > DETAILED else None]:
            if (vocals or not _SUNG.search(s)) and len(" ".join([*parts, s, voice])) <= MAX_CAPTION:
                parts.append(s)
    return " ".join([*parts, voice]).strip()

"""Which genre a description asks for, in English or Hebrew, and the tempo that suits it."""
from __future__ import annotations

import re
from dataclasses import dataclass

from .genre_data import GENRES as _DATA


@dataclass(frozen=True)
class Genre:
    id: str
    name: str
    family: str
    bpm: tuple[int, int, int]      # low, high, usual
    aliases: list[str]             # names for it, normalised
    weak: list[str]                # more often a mood or an instrument ("cinematic", "choir"): only if nothing else matches
    caption: str                   # how it sounds, as the model's training captions put it
    vocals: str                    # the singing or rapping that belongs to it
    instrumental: bool             # usually has no lyrics
    sections: list[str]

    @property
    def sung(self) -> bool:
        """Whether to expect a voice if the request doesn't say."""
        return not (self.instrumental or self.family in _CLUB) or self.id == "israeli-psy-pop"


# Measured: without words to sing, asking for a voice turns deep house into hip-hop and trance into dubstep.
_CLUB = {"trance", "psytrance", "hard-dance", "house", "techno", "garage", "drum-and-bass", "bass"}
GENRES: dict[str, Genre] = {g["id"]: Genre(**g) for g in _DATA}

# Menu headings, where the id alone doesn't read well.
_FAMILY_NAMES = {"edm": "EDM & Disco", "rnb": "R&B & Soul", "drum-and-bass": "Drum and Bass", "blues-jazz": "Blues & Jazz",
                 "hip-hop": "Hip-Hop & Rap", "synth": "Synth & Retro", "downtempo": "Chill & Ambient", "bass": "Dubstep & Bass",
                 "folk": "Folk & Country", "garage": "UK Garage"}

# Broad names. "rap, drill beat" asks for drill, "electronic, psytrance" for psytrance.
_BROAD = {"trance", "psytrance", "house", "techno", "hip-hop", "israeli-hip-hop", "rock", "metal", "jazz", "folk"}
_BROADEST = {"edm-festival-anthem", "pop", "rap"}


def family_name(genre: Genre) -> str:
    return _FAMILY_NAMES.get(genre.family) or genre.family.replace("-", " ").title()


def normalise(text: str) -> str:
    """Hyphens, slashes and Hebrew punctuation don't make it another genre."""
    text = (text or "").lower().replace("׳", "'").replace("’", "'")
    return re.sub(r"\s+", " ", re.sub(r"[-_/־]", " ", text)).strip()


def _matcher(names: list[str]) -> re.Pattern:
    longest = sorted(names, key=len, reverse=True)
    hebrew = "|".join(re.escape(n) for n in longest if re.match("[א-ת]", n))
    other = "|".join(re.escape(n) for n in longest if not re.match("[א-ת]", n))
    # Hebrew glues "the", "in", "and"... to the front of the word.
    return re.compile(rf"(?<!\w)(?:[ובהלמשכ]{{0,2}}(?P<he>{hebrew})|(?P<en>{other}))(?!\w)")


_STRONG_OWNER = {a: g for g in GENRES.values() for a in g.aliases}
_WEAK_OWNER = {a: g for g in GENRES.values() for a in g.weak}
_STRONG, _WEAK = _matcher(list(_STRONG_OWNER)), _matcher(list(_WEAK_OWNER))


def find_genre(text: str) -> Genre | None:
    """The main genre of a description: the first one named, unless a later one says it more exactly."""
    text = normalise(text)
    found = [_STRONG_OWNER[m["he"] or m["en"]] for m in _STRONG.finditer(text)]
    if not found:
        m = _WEAK.search(text)
        return _WEAK_OWNER[m["he"] or m["en"]] if m else None
    first = found[0]
    if first.id in _BROADEST:
        return next((g for g in found if g.id not in _BROADEST), first)
    if first.id in _BROAD:
        return next((g for g in found if g.family == first.family and g.id not in _BROAD | _BROADEST), first)
    return first


def fit_tempo(genre: Genre | None, project_bpm: float | None) -> float | None:
    """A tempo that suits the genre and, where it can, the Cubase project's grid.

    A genre played far off its tempo turns into another genre. 120 is what a project nobody set a tempo for has.
    """
    if not genre:
        return project_bpm
    low, high, usual = genre.bpm
    unset = round(project_bpm or 120) == 120
    if not project_bpm or unset and abs(usual - 120) > 12:
        return usual
    for bpm in (project_bpm, project_bpm * 2, project_bpm / 2):
        if low - 1 <= bpm <= high + 1:
            return bpm
    return usual if unset else project_bpm

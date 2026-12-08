"""Instrument names -> General MIDI programs.

The hum-to-instrument feature writes a MIDI file whose track carries the
chosen instrument's GM program and name. Dropped on an instrument track in
Cubase it plays on whatever sound the user loads (HALion Sonic, a sampler,
a synth); the GM program makes it also play correctly on any GM device.
"""
from __future__ import annotations

# name -> (GM program 0-127, sensible octave shift from a hummed range, MIDI range lo, hi)
INSTRUMENTS: dict[str, tuple[int, int, int, int]] = {
    "piano": (0, 0, 21, 108),
    "electric piano": (4, 0, 28, 103),
    "organ": (16, 0, 36, 96),
    "acoustic guitar": (24, 0, 40, 84),
    "electric guitar": (27, 0, 40, 86),
    "bass": (33, -2, 28, 55),
    "synth bass": (38, -2, 24, 60),
    "violin": (40, 1, 55, 103),
    "viola": (41, 0, 48, 91),
    "cello": (42, -1, 36, 76),
    "strings": (48, 0, 28, 96),
    "choir": (52, 0, 48, 81),
    "trumpet": (56, 0, 54, 86),
    "trombone": (57, -1, 40, 72),
    "french horn": (60, 0, 41, 77),
    "brass": (61, 0, 36, 84),
    "saxophone": (65, 0, 49, 81),
    "oboe": (68, 1, 58, 91),
    "clarinet": (71, 0, 50, 91),
    "flute": (73, 1, 60, 96),
    "pan flute": (75, 1, 60, 96),
    "synth lead": (81, 1, 36, 96),
    "pad": (89, 0, 36, 96),
    "sitar": (104, 0, 48, 77),
    "oud": (105, 0, 40, 77),  # GM "Banjo" slot is the closest plucked timbre; name is kept on the track
}

ALIASES: dict[str, str] = {
    "חצוצרה": "trumpet", "פסנתר": "piano", "גיטרה": "acoustic guitar", "גיטרה חשמלית": "electric guitar",
    "בס": "bass", "כינור": "violin", "צ'לו": "cello", "צלו": "cello", "כלי קשת": "strings", "מקהלה": "choir",
    "טרומבון": "trombone", "קרן יער": "french horn", "סקסופון": "saxophone", "סקס": "saxophone",
    "חליל": "flute", "קלרינט": "clarinet", "אבוב": "oboe", "סינת'": "synth lead", "סינט": "synth lead",
    "ליד": "synth lead", "פד": "pad", "עוד": "oud", "סיטאר": "sitar", "אורגן": "organ",
    "sax": "saxophone", "lead": "synth lead", "horn": "french horn", "guitar": "acoustic guitar",
    "keys": "electric piano", "rhodes": "electric piano",
}


def resolve_instrument(name: str) -> tuple[str, int, int, int, int]:
    """Return (canonical name, program, octave shift, lo, hi). Unknown names fall back to synth lead."""
    key = (name or "").strip().lower()
    key = ALIASES.get(key, key)
    if key not in INSTRUMENTS:
        # Loose match: "a warm trumpet" -> trumpet
        for cand in sorted(list(INSTRUMENTS) + list(ALIASES), key=len, reverse=True):
            if cand in key:
                key = ALIASES.get(cand, cand)
                break
        else:
            key = "synth lead"
    prog, octave, lo, hi = INSTRUMENTS[key]
    return key, prog, octave, lo, hi

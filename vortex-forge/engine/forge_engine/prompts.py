"""Style prompts.

Suno's Simple mode expands a short request ("psytrance") into a rich style
description before generating (observed in testing: a one-line request came
back with a ~90-word style prompt covering tempo, bass, drums, arrangement and
mix). We reproduce that with genre presets, and let the model's own language
model (ACE-Step `sample_mode`) do the free-form expansion when available.
"""
from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class GenrePreset:
    key: str
    caption: str
    bpm: int
    key_scale: str = ""


GENRE_PRESETS: dict[str, GenrePreset] = {p.key: p for p in [
    GenrePreset("psytrance", "full-on psychedelic trance, rolling offbeat bassline, four-on-the-floor kick, "
                "acid squelches, hypnotic arpeggios, swirling FX, euphoric lead, punchy club mix", 142, "F# minor"),
    GenrePreset("progressive psytrance", "progressive psytrance, deep rolling bass, groovy percussion, "
                "evolving pads, hypnotic plucks, tension and release, clean wide mix", 138, "A minor"),
    GenrePreset("dark psytrance", "dark forest psytrance, fast twisted bassline, glitchy FX, eerie atmospheres, "
                "aggressive leads, relentless energy", 150, "D minor"),
    GenrePreset("goa trance", "goa trance, analog acid lines, layered arpeggios, oriental melodies, "
                "303 squelches, driving kick and bass", 145, "E minor"),
    GenrePreset("uplifting trance", "uplifting trance, supersaw lead, emotional breakdown with piano, "
                "big build-up, euphoric drop, sidechained pads", 138, "A minor"),
    GenrePreset("melodic techno", "melodic techno, dark driving bassline, analog synth arpeggios, "
                "atmospheric pads, hypnotic groove, deep club mix", 124, "D minor"),
    GenrePreset("techno", "peak-time techno, pounding kick, rumble bass, metallic percussion, "
                "hypnotic stabs, warehouse atmosphere", 132, "A minor"),
    GenrePreset("progressive house", "deep progressive house, warm analog pads, rolling sub bass, "
                "hypnotic plucks, sunset vibe", 122, "G minor"),
    GenrePreset("house", "classic house, piano chords, groovy bassline, shuffled hats, soulful energy", 124, "C minor"),
    GenrePreset("drum and bass", "liquid drum and bass, fast breakbeats, deep reese bass, lush pads", 174, "F minor"),
    GenrePreset("ambient", "ambient, evolving textures, soft pads, field recordings, no drums, spacious reverb", 80, "C major"),
    GenrePreset("pop", "modern pop, catchy hook, punchy drums, polished vocal production", 118, "C major"),
    GenrePreset("hip hop", "hip hop, boom bap drums, deep 808, dusty samples, laid-back groove", 90, "A minor"),
    GenrePreset("rock", "alternative rock, driving electric guitars, live drums, energetic", 128, "E minor"),
    GenrePreset("mizrahi", "mizrahi pop, oud and darbuka, middle eastern scales, festive dance groove", 100, "D minor"),
]}


def find_preset(text: str) -> GenrePreset | None:
    """Best preset whose name appears in the user's text (longest match wins)."""
    t = (text or "").lower()
    hits = [p for k, p in GENRE_PRESETS.items() if k in t]
    return max(hits, key=lambda p: len(p.key)) if hits else None


def build_caption(style: str, instrumental: bool, bpm: float | None = None,
                  key_scale: str | None = None, vocal_gender: str | None = None) -> str:
    """Compose the style caption sent to the model in Advanced mode."""
    parts = [style.strip()] if style and style.strip() else []
    preset = find_preset(style)
    if preset and preset.caption not in parts[0:1]:
        # Enrich a terse genre name with the preset's production vocabulary.
        if len(style.split()) <= 4:
            parts.append(preset.caption)
    if bpm:
        parts.append(f"{int(round(bpm))} bpm")
    if key_scale:
        parts.append(key_scale)
    if instrumental:
        parts.append("instrumental")
    elif vocal_gender in ("male", "female"):
        parts.append(f"{vocal_gender} vocal")
    return ", ".join(parts)

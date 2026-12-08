"""Song-structure parser for the Advanced mode.

Accepts the formats a producer actually types and normalises them to the
bracketed section tags that music models (ACE-Step, Suno) understand:

    Chorus:                 [Chorus]
    We are the vortex       We are the vortex
                     --->
    Verse: first line       [Verse 1]
                            first line
    פזמון:                  [Chorus]

It also produces a section plan with estimated start/end times, so the
plugin can drop markers into the Cubase project before the audio arrives.
"""
from __future__ import annotations

import re
from dataclasses import asdict, dataclass, field

# Canonical section names -> aliases (lower-case, English + Hebrew).
SECTION_ALIASES: dict[str, list[str]] = {
    "Intro": ["intro", "opening", "אינטרו", "פתיחה"],
    "Verse": ["verse", "בית", "בית ראשון", "בית שני", "בית שלישי"],
    "Pre-Chorus": ["pre-chorus", "pre chorus", "prechorus", "pre", "פרה-פזמון", "פרה פזמון", "קדם פזמון", "קדם-פזמון"],
    "Chorus": ["chorus", "hook", "refrain", "פזמון", "הוק"],
    "Post-Chorus": ["post-chorus", "post chorus", "פוסט-פזמון", "פוסט פזמון"],
    "Bridge": ["bridge", "גשר"],
    "Build": ["build", "build-up", "buildup", "riser", "בילד", "בילדאפ", "בנייה"],
    "Drop": ["drop", "דרופ"],
    "Breakdown": ["breakdown", "break", "ברייק", "ברייקדאון", "שבירה"],
    "Instrumental": ["instrumental", "instrumental break", "interlude", "solo", "אינסטרומנטלי", "קטע כלי", "סולו"],
    "Outro": ["outro", "ending", "end", "אאוטרו", "אוטרו", "סיום"],
    "Fade Out": ["fade out", "fadeout", "פייד", "פייד אאוט"],
}

# Sections that are numbered when they repeat with *different* content.
NUMBERED = {"Verse"}
# Sections that carry no vocals by default.
INSTRUMENTAL_SECTIONS = {"Intro", "Build", "Drop", "Breakdown", "Instrumental", "Outro", "Fade Out"}

# Default length in bars for a section with no lyric lines.
DEFAULT_EMPTY_BARS = {
    "Intro": 8, "Build": 8, "Drop": 16, "Breakdown": 16, "Instrumental": 8,
    "Outro": 8, "Fade Out": 4, "Bridge": 8, "Chorus": 8, "Verse": 8,
    "Pre-Chorus": 4, "Post-Chorus": 4,
}
BARS_PER_LYRIC_LINE = 2
SECONDS_PER_LYRIC_LINE = 4.5        # sung, with the breath after it

_ALIAS_LOOKUP: dict[str, str] = {}
for canon, aliases in SECTION_ALIASES.items():
    _ALIAS_LOOKUP[canon.lower()] = canon
    for a in aliases:
        _ALIAS_LOOKUP[a.lower()] = canon

# "[Chorus]", "[Chorus 2]", "[Chorus - anthemic]"
_BRACKET_RE = re.compile(r"^\s*\[(?P<body>[^\]]+)\]\s*$")
# "Chorus:", "Verse 2:", "פזמון:", "Chorus: inline text", "Chorus (anthemic):"
_COLON_RE = re.compile(r"^\s*(?P<name>[^\W\d_][\w\s\-']*?)\s*(?P<num>\d+)?\s*(?:\((?P<desc>[^)]*)\))?\s*[:：]\s*(?P<rest>.*)$")


@dataclass
class Section:
    name: str                      # canonical, e.g. "Verse"
    label: str                     # display/tag, e.g. "Verse 2"
    lines: list[str] = field(default_factory=list)
    description: str = ""          # e.g. "anthemic" from "[Chorus - anthemic]"
    bars: int = 0
    start_s: float = 0.0
    end_s: float = 0.0

    @property
    def instrumental(self) -> bool:
        return not self.lines

    def tag(self) -> str:
        return f"[{self.label} - {self.description}]" if self.description else f"[{self.label}]"


@dataclass
class ParsedSong:
    sections: list[Section]
    warnings: list[str] = field(default_factory=list)

    @property
    def instrumental(self) -> bool:
        return all(s.instrumental for s in self.sections)

    def to_tagged_lyrics(self) -> str:
        """Lyrics in the bracket-tag format ACE-Step and Suno both read."""
        if not self.sections:
            return ""
        blocks = []
        for s in self.sections:
            blocks.append("\n".join([s.tag(), *s.lines]))
        return "\n\n".join(blocks)

    def to_dict(self) -> dict:
        return {
            "sections": [{**asdict(s), "tag": s.tag(), "instrumental": s.instrumental} for s in self.sections],
            "tagged_lyrics": self.to_tagged_lyrics(),
            "instrumental": self.instrumental,
            "warnings": self.warnings,
        }


def _canonical(name: str) -> str | None:
    key = re.sub(r"\s+", " ", name.strip().lower())
    if key in _ALIAS_LOOKUP:
        return _ALIAS_LOOKUP[key]
    # "verse two" / "בית 2" etc.: strip trailing number words.
    key2 = re.sub(r"\s*(\d+|one|two|three|four|ראשון|שני|שלישי|רביעי)$", "", key)
    return _ALIAS_LOOKUP.get(key2)


def _match_header(line: str) -> tuple[str, str, str] | None:
    """Return (canonical, description, inline_text) if the line is a section header."""
    m = _BRACKET_RE.match(line)
    if m:
        body = m.group("body")
        name, _, desc = body.partition(" - ")
        name = re.sub(r"\s*\d+\s*$", "", name).strip()
        canon = _canonical(name)
        if canon:
            return canon, desc.strip(), ""
        # Unknown bracket tags ([whispered], [Guitar Solo]) are kept verbatim as lyric lines.
        return None
    m = _COLON_RE.match(line)
    if m:
        canon = _canonical(m.group("name"))
        if canon:
            return canon, (m.group("desc") or "").strip(), m.group("rest").strip()
    return None


def parse_lyrics(text: str) -> ParsedSong:
    """Parse free-form structured lyrics into sections."""
    sections: list[Section] = []
    warnings: list[str] = []
    current: Section | None = None

    for raw in (text or "").splitlines():
        line = raw.rstrip()
        if not line.strip():
            continue
        header = _match_header(line)
        if header:
            canon, desc, inline = header
            current = Section(name=canon, label=canon, description=desc)
            sections.append(current)
            if inline:
                current.lines.append(inline)
            continue
        if current is None:
            # Lyrics before any header: treat as a first verse.
            current = Section(name="Verse", label="Verse")
            sections.append(current)
            warnings.append("Lyrics started without a section header; treated them as a Verse.")
        current.lines.append(line.strip())

    _number_sections(sections)
    return ParsedSong(sections=sections, warnings=warnings)


def _number_sections(sections: list[Section]) -> None:
    """Number repeated verses (Verse 1, Verse 2). Repeated choruses keep one label."""
    counts: dict[str, int] = {}
    for s in sections:
        if s.name in NUMBERED:
            counts[s.name] = counts.get(s.name, 0) + 1
    seen: dict[str, int] = {}
    for s in sections:
        if s.name in NUMBERED and counts[s.name] > 1:
            seen[s.name] = seen.get(s.name, 0) + 1
            s.label = f"{s.name} {seen[s.name]}"


def plan_timeline(song: ParsedSong, bpm: float, duration_s: float | None = None,
                  beats_per_bar: int = 4) -> ParsedSong:
    """Estimate where each section starts and ends.

    Bars are derived from the number of lyric lines (or a per-section default
    for instrumental sections). If a target duration is given, bar counts are
    scaled to fit it, rounded to whole bars. The result is an estimate: the
    model decides the final arrangement, and the real timings should be
    re-read from the rendered audio (beat/section analysis) when available.
    """
    if not song.sections:
        return song
    bar_s = beats_per_bar * 60.0 / bpm
    for s in song.sections:
        s.bars = max(len(s.lines) * BARS_PER_LYRIC_LINE, 0) or DEFAULT_EMPTY_BARS.get(s.name, 8)
    total_bars = sum(s.bars for s in song.sections)
    if duration_s:
        target_bars = max(len(song.sections), round(duration_s / bar_s))
        scale = target_bars / total_bars
        scaled = [max(1, round(s.bars * scale)) for s in song.sections]
        # Fix rounding drift on the longest section.
        drift = target_bars - sum(scaled)
        idx = max(range(len(scaled)), key=lambda i: scaled[i])
        scaled[idx] = max(1, scaled[idx] + drift)
        for s, b in zip(song.sections, scaled):
            s.bars = b
    t = 0.0
    for s in song.sections:
        s.start_s = round(t, 3)
        t += s.bars * bar_s
        s.end_s = round(t, 3)
    return song


def natural_length(song: ParsedSong, bpm: float) -> float:
    """Seconds it takes to sing the whole song. In less, the model leaves lines out."""
    total = 0.0
    for s in song.sections:
        played = DEFAULT_EMPTY_BARS.get(s.name, 8) * 240 / bpm
        sung = len(s.lines) * SECONDS_PER_LYRIC_LINE
        total += max(sung, played) if s.name in INSTRUMENTAL_SECTIONS else sung or played
    return min(300.0, max(30.0, 5.0 * round(total / 5)))


def lyric_template(style: str = "song") -> str:
    """A starter template shown in the plugin's Advanced tab."""
    if style == "edm":
        return "Intro:\n\nBuild:\n\nDrop:\n\nBreakdown:\nwrite a vocal line here\n\nBuild:\n\nDrop:\n\nOutro:\n"
    return ("Intro:\n\nVerse:\nfirst line\nsecond line\n\nPre-Chorus:\nline\n\n"
            "Chorus:\nhook line\nhook line\n\nVerse:\nline\nline\n\nChorus:\nhook line\n\n"
            "Bridge:\nline\n\nChorus:\nhook line\n\nOutro:\n")

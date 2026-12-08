from forge_engine.lyrics import natural_length, parse_lyrics, plan_timeline


def test_colon_format_with_inline_text_and_numbering():
    song = parse_lyrics("""Intro:

Verse:
Lights go down
Every signal fading

Chorus: We are the vortex
Pulling the night inside

Verse:
Silver wires

Chorus:
We are the vortex

Outro:
""")
    labels = [s.label for s in song.sections]
    assert labels == ["Intro", "Verse 1", "Chorus", "Verse 2", "Chorus", "Outro"]
    assert song.sections[2].lines == ["We are the vortex", "Pulling the night inside"]
    assert song.sections[0].instrumental and song.sections[-1].instrumental
    tagged = song.to_tagged_lyrics()
    assert tagged.startswith("[Intro]\n\n[Verse 1]\nLights go down")
    assert "[Chorus]\nWe are the vortex\nPulling the night inside" in tagged


def test_hebrew_section_names():
    song = parse_lyrics("פתיחה:\n\nבית:\nשורה אחת\n\nפזמון:\nאנחנו הסערה\n\nגשר:\nשורה\n\nסיום:")
    assert [s.name for s in song.sections] == ["Intro", "Verse", "Chorus", "Bridge", "Outro"]
    assert song.sections[2].lines == ["אנחנו הסערה"]


def test_bracket_format_and_unknown_tags_kept_as_lines():
    song = parse_lyrics("[Intro - ambient]\n[Verse 1]\nline\n[whispered] secret\n[Chorus]\nhook\n[Drop]")
    assert song.sections[0].description == "ambient"
    assert song.sections[0].tag() == "[Intro - ambient]"
    assert "[whispered] secret" in song.sections[1].lines
    assert song.sections[-1].name == "Drop"


def test_lyric_lines_with_colons_are_not_headers():
    song = parse_lyrics("Verse:\nLove: is all we need\nTime: running out")
    assert len(song.sections) == 1
    assert song.sections[0].lines == ["Love: is all we need", "Time: running out"]


def test_text_without_header_becomes_verse_with_warning():
    song = parse_lyrics("just some words\nmore words")
    assert song.sections[0].name == "Verse"
    assert song.warnings


def test_edm_aliases():
    song = parse_lyrics("Intro:\nBuildup:\nDrop:\nBreak:\nBuild:\nDrop:\nOutro:")
    assert [s.name for s in song.sections] == ["Intro", "Build", "Drop", "Breakdown", "Build", "Drop", "Outro"]
    assert song.instrumental


def test_timeline_fits_duration_on_whole_bars():
    song = parse_lyrics("Intro:\n\nVerse:\na\nb\nc\nd\n\nChorus:\nx\ny\n\nOutro:")
    plan_timeline(song, bpm=120, duration_s=120)       # 2 s per bar -> 60 bars
    assert sum(s.bars for s in song.sections) == 60
    assert song.sections[0].start_s == 0
    assert abs(song.sections[-1].end_s - 120) < 1e-6
    for a, b in zip(song.sections, song.sections[1:]):
        assert a.end_s == b.start_s


def test_timeline_without_duration_uses_line_counts():
    song = parse_lyrics("Intro:\n\nVerse:\na\nb\n\nChorus:\nx")
    plan_timeline(song, bpm=120)
    assert [s.bars for s in song.sections] == [8, 4, 2]


def test_natural_length_leaves_time_for_every_line():
    verse = "Verse:\n" + "line\n" * 8
    assert natural_length(parse_lyrics(verse * 4), 120) == 145            # 32 lines of 4.5 s
    assert natural_length(parse_lyrics("Intro:\n" + verse * 4), 120) == 160     # and 8 bars
    # a drop lasts its 16 bars, whatever is sung over it
    assert natural_length(parse_lyrics("Drop:\none line"), 120) == natural_length(parse_lyrics("Drop:"), 120) == 30
    assert natural_length(parse_lyrics(verse * 40), 120) == 300

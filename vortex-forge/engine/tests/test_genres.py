import pytest

from forge_engine.genres import GENRES, find_genre, fit_tempo
from forge_engine.prompts import MAX_CAPTION, arrangement, build_caption, to_english, wants_vocals


@pytest.mark.parametrize("text, genre", [
    ("trance", "trance"), ("uplifting full-on psytrance with acid lines", "full-on-psytrance"), ("dark psytrance please", "darkpsy"),
    ("hip hop", "hip-hop"), ("Hip-Hop", "hip-hop"), ("rap", "rap"), ("Hebrew drill, male rap, dark piano", "hebrew-drill"),
    ("d&b", "drum-and-bass"), ("R&B", "rnb"), ("lo-fi beats", "lofi-hip-hop"), ("K-Pop", "k-pop"),
    ("טרנס", "trance"), ("הטראנס", "trance"), ("בסגנון טראפ", "trap"), ("היפ-הופ ישראלי", "israeli-hip-hop"), ("מזרחית", "mizrahi-mediterranean"),
    ("rap, drill beat", "drill"), ("electronic, psytrance", "psytrance"),           # the exact name wins over the broad one
    ("cinematic trance with choir", "trance"), ("cinematic", "film-score"),           # a mood only if nothing else was named
    ("a rolling bassline and dreamy piano", None), ("קול גבר", None), ("רגע של שקט", None), ("", None),
])
def test_find_genre(text, genre):
    found = find_genre(text)
    assert (found.id if found else None) == genre


def test_every_genre_is_found_by_its_name():
    assert len(GENRES) > 300
    for g in GENRES.values():
        assert find_genre(g.name) is g, g.name
        low, high, usual = g.bpm
        assert low <= usual <= high and g.caption


def test_tempo_follows_the_project_only_where_the_genre_can():
    drill = find_genre("drill")
    assert fit_tempo(drill, 145) == 145                   # in range
    assert fit_tempo(drill, 70) == 140                    # double time sits on the same grid
    assert fit_tempo(drill, 120) == drill.bpm[2]          # a project nobody set a tempo for
    rap, techno, house = find_genre("rap"), find_genre("techno"), find_genre("house")
    assert fit_tempo(rap, 120) == 95 and fit_tempo(rap, 119) == 119     # 120 suits some rap, but nobody chose it
    assert fit_tempo(techno, 120) == 130 and fit_tempo(house, 120) == 120
    assert fit_tempo(drill, 100) == 100                   # a tempo somebody chose
    assert fit_tempo(drill, None) == drill.bpm[2] and fit_tempo(None, 97) == 97


def test_caption_describes_the_genre_after_the_users_words():
    cap = build_caption("trance", vocals=False)
    assert cap.startswith("trance. ") and "supersaw" in cap and len(cap) <= MAX_CAPTION
    detailed = "melodic techno with a dark driving bass, analog arps, a long hypnotic build and a vocoder hook that returns in every break"
    assert build_caption(detailed, vocals=True).startswith(detailed)
    assert len(build_caption(detailed, vocals=True)) < len(detailed) + 250
    assert build_caption("something nice", vocals=False) == "something nice."


def test_caption_agrees_with_the_lyrics():
    assert "rapper" in build_caption("rap", vocals=True) and "rapper" not in build_caption("rap", vocals=False)
    assert build_caption("pop", vocals=True, vocal_gender="female").endswith("Female vocal.")
    for g in GENRES.values():
        assert len(build_caption(g.name, vocals=True)) <= MAX_CAPTION, g.name


def test_an_instrumental_s_arrangement_mentions_no_voice():
    house = find_genre("house")
    assert "[Breakdown - vocal chop]" in arrangement(house, vocals=True)
    assert "[Breakdown]" in arrangement(house, vocals=False) and "vocal" not in arrangement(house, vocals=False)
    assert "Vocal" not in arrangement(find_genre("future garage"), vocals=False)


def test_only_a_request_for_a_voice_puts_one_in_club_music():
    assert not any(find_genre(g).sung for g in ("trance", "deep house", "techno", "drum and bass", "psytrance"))
    assert all(find_genre(g).sung for g in ("rap", "pop", "reggae", "mizrahi", "rock"))
    assert wants_vocals("vocal trance") and wants_vocals("deep house עם זמרת")


def test_hebrew_descriptions_reach_the_model_in_english():
    assert to_english("טראנס אנרגטי עם כינור") == "Trance, energetic with violin"
    assert build_caption("דריל ישראלי אפל", vocals=False).startswith("Israeli Drill, Israeli dark.")
    assert not any("א" <= c <= "ת" for c in build_caption("שיר מזרחית שמח על אהבה", vocals=True))
    assert wants_vocals("פופ עם קול נשי") and wants_vocals("house with a male vocal")
    assert not wants_vocals("techno, no vocals") and not wants_vocals("טכנו בלי שירה")

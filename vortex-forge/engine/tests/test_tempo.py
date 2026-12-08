import numpy as np
import pytest
import soundfile

from forge_engine import tempo
from forge_engine.genres import find_genre
from forge_engine.providers.mock import MockProvider
from forge_engine.service import KEEPS_TEMPO

from .test_api import make_client, wait


def beat(path, bpm, seconds=20, rate=44100, pitch=440.0):
    t = np.arange(int(seconds * rate)) / rate
    since = t % (60 / bpm)
    click = np.random.default_rng(1).standard_normal(len(t)) * np.exp(-since * 60)
    x = 0.3 * click + 0.1 * np.sin(2 * np.pi * pitch * t)
    soundfile.write(path, np.stack([x, x], 1), rate)
    return path


@pytest.mark.parametrize("bpm", [85, 97.3, 120, 128])
def test_hears_the_tempo(tmp_path, bpm):
    heard = tempo.estimate(beat(tmp_path / "x.wav", bpm))
    assert min(abs(heard * k / bpm - 1) for k in (0.5, 1, 2)) < 0.005


def test_hears_no_tempo_where_there_is_none(tmp_path):
    soundfile.write(tmp_path / "short.wav", np.zeros(1000), 44100)
    soundfile.write(tmp_path / "silence.wav", np.zeros(20 * 44100), 44100)
    (tmp_path / "text.wav").write_text("not audio")
    assert [tempo.estimate(tmp_path / f) for f in ("short.wav", "silence.wav", "text.wav")] == [None] * 3


@pytest.mark.parametrize("ratio", [1.45, 0.8])
def test_stretch_changes_the_tempo_and_not_the_pitch(tmp_path, ratio):
    assert tempo.stretch_file(beat(tmp_path / "שיר.wav", 100), tmp_path / "out.wav", ratio)
    y, rate = soundfile.read(tmp_path / "out.wav")
    assert y.shape[1] == 2 and abs(len(y) / rate - 20 / ratio) < 0.1
    heard = tempo.estimate(tmp_path / "out.wav")
    assert min(abs(heard * k / (100 * ratio) - 1) for k in (0.5, 1, 2)) < 0.01
    spectrum = np.abs(np.fft.rfft(y[:, 0]))
    assert abs(spectrum.argmax() * rate / len(y) - 440) < 3


def test_suit_changes_only_what_does_not_suit_the_genre():
    house, dnb, techno = (find_genre(g) for g in ("house", "drum and bass", "techno"))
    assert tempo.suit(house, 122) == (1, 122) and tempo.suit(dnb, 87) == (1, 174) and tempo.suit(None, 93) == (1, 93)
    assert tempo.suit(house, 85) == pytest.approx((118 / 85, 118))
    assert tempo.suit(dnb, 120) == pytest.approx((90 / 120, 180))           # nobody sings at 165
    assert tempo.suit(techno, 78) == pytest.approx((70 / 78, 140))          # half time, rather than 1.6 times as fast


def test_a_remix_moves_to_its_genres_tempo(tmp_path):
    class Spy(MockProvider):
        def remix(self, req, *a):
            self.seen = (req.bpm, soundfile.info(req.source_path).duration)
            return super().remix(req, *a)
    spy = Spy()
    c = make_client(tmp_path, spy)
    src = beat(tmp_path / "song.wav", 100)

    def remix(**kw):
        j = wait(c, c.post("/v1/remix", json={"source_path": str(src), "duration_s": 10, "variations": 1, **kw}).json()["id"])
        assert j["status"] == "done", j
        return j["result"]["tempo_ratio"], round(spy.seen[0] or 0), round(spy.seen[1], 1)

    assert remix(style="house", bpm=100) == (1.18, 118, 17)
    assert remix(style="house") == (1.18, 118, 17)                          # heard in the audio
    assert remix(style="house", bpm=100, keep_tempo=True) == (1, 100, 20)
    assert remix(style="house", bpm=100, strength=KEEPS_TEMPO) == (1, 100, 20)
    assert remix(style="something nice", bpm=100) == (1, 100, 20)

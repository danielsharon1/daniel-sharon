import wave

import mido
import numpy as np
import pytest

from forge_engine import hum2midi, performance, voice_notes
from forge_engine.hum2midi import load_audio, transcribe
from forge_engine.instruments import resolve_instrument

MELODY = [(69, 1), (72, 1), (76, 1), (74, .5), (72, .5), (71, 1), (69, 1), (67, 1), (69, 2)]


def synth_hum(path, melody=MELODY, bpm=100, sr=44100, detune_cents=0.0, noise=0.003,
              vibrato=0.004, gap=0.0, width=2, seed=0):
    rng = np.random.default_rng(seed)
    beat = 60 / bpm
    parts = [np.zeros(sr // 2)]
    for n, b in melody:
        f = 440 * 2 ** ((n - 69 + detune_cents / 100) / 12)
        dur = b * beat - gap
        t = np.arange(int(sr * dur)) / sr
        ph = 2 * np.pi * f * np.cumsum(1 + vibrato * np.sin(2 * np.pi * 5.5 * t)) / sr
        s = 0.6 * np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.1 * np.sin(3 * ph)
        env = np.minimum(1, np.minimum(t / 0.04, (t[-1] - t + 1e-9) / 0.06))
        parts.append(0.5 * s * env)
        if gap:
            parts.append(np.zeros(int(sr * gap)))
    parts.append(np.zeros(sr // 2))
    x = np.concatenate(parts) + noise * rng.standard_normal(sum(len(p) for p in parts))
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(width)
        w.setframerate(sr)
        if width == 2:
            w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
        else:  # 24-bit
            v = (np.clip(x, -1, 1) * (2**23 - 1)).astype("<i4")
            w.writeframes(b"".join(int(s).to_bytes(3, "little", signed=True) for s in v))
    return path


def pitches(res):
    return [n["pitch"] for n in res.notes]


def test_exact_melody_and_rhythm(tmp_path):
    res = transcribe(synth_hum(tmp_path / "h.wav"), tmp_path / "o.mid", instrument="trumpet", bpm=100)
    assert pitches(res) == [m for m, _ in MELODY]
    durations = [round(n["end_s"] - n["start_s"], 2) for n in res.notes]
    assert durations == [round(b * 0.6, 2) for _, b in MELODY]
    assert res.key == "A minor"
    assert res.program == 56 and res.instrument == "trumpet"


def test_out_of_tune_singer_is_corrected(tmp_path):
    # 35 cents flat throughout, which a real voice often is
    res = transcribe(synth_hum(tmp_path / "h.wav", detune_cents=-35), tmp_path / "o.mid", bpm=100)
    assert pitches(res) == [m for m, _ in MELODY]


def test_detached_notes_and_noise(tmp_path):
    res = transcribe(synth_hum(tmp_path / "h.wav", gap=0.08, noise=0.02, seed=3), tmp_path / "o.mid", bpm=100)
    assert pitches(res) == [m for m, _ in MELODY]


def test_24bit_and_repeated_notes(tmp_path):
    mel = [(64, 1), (64, 1), (67, 1), (64, 1)]
    res = transcribe(synth_hum(tmp_path / "h.wav", melody=mel, gap=0.1, width=3), tmp_path / "o.mid", bpm=100)
    assert pitches(res) == [64, 64, 67, 64]


def test_instrument_range_shift_and_midi_file(tmp_path):
    res = transcribe(synth_hum(tmp_path / "h.wav"), tmp_path / "o.mid", instrument="bass", bpm=100)
    assert res.octave_shift == -24
    assert pitches(res)[0] == 69 - 24
    mid = mido.MidiFile(tmp_path / "o.mid")
    msgs = [m for tr in mid.tracks for m in tr]
    assert any(m.type == "program_change" and m.program == 33 for m in msgs)
    assert any(m.type == "track_name" and m.name == "Bass" for m in msgs)
    assert sum(1 for m in msgs if m.type == "note_on") == len(MELODY)
    tempo = next(m.tempo for m in msgs if m.type == "set_tempo")
    assert mido.tempo2bpm(tempo) == pytest.approx(100)


def rhythm(res):
    return [round(n["start_s"] * res.bpm / 60, 3) for n in res.notes]


@pytest.mark.parametrize("project", [88, 100, 112])
def test_the_rhythm_survives_humming_at_another_tempo(tmp_path, project):
    res = transcribe(synth_hum(tmp_path / "h.wav", bpm=100), tmp_path / "o.mid", bpm=project)
    assert rhythm(res) == [0, 1, 2, 3, 3.5, 4, 5, 6, 7]
    assert res.hummed_bpm == pytest.approx(100, rel=0.03)


def test_the_timing_is_kept_when_asked(tmp_path):
    res = transcribe(synth_hum(tmp_path / "h.wav", bpm=100), tmp_path / "o.mid", bpm=112, quantize_grid=None)
    assert [n["start_s"] for n in res.notes] == pytest.approx([0, .6, 1.2, 1.8, 2.1, 2.4, 3, 3.6, 4.2], abs=0.05)
    assert res.hummed_bpm is None


def sung(monkeypatch, notes):
    """As if the neural model had heard these (start, end, pitch)."""
    monkeypatch.setattr(voice_notes, "available", lambda: True)
    monkeypatch.setattr(voice_notes, "voice_notes", lambda x: notes)


def test_hummed_to_the_playing_project_keeps_its_place_in_the_bar(tmp_path, monkeypatch):
    wav = synth_hum(tmp_path / "h.wav", bpm=120)
    sung(monkeypatch, [(0.5 + i * 0.5, 0.95 + i * 0.5, 60.0 + i) for i in range(4)])
    assert rhythm(transcribe(wav, tmp_path / "o.mid", bpm=120, start_beat=32.0)) == [1, 2, 3, 4]
    assert rhythm(transcribe(wav, tmp_path / "o.mid", bpm=120)) == [0, 1, 2, 3]
    assert rhythm(transcribe(wav, tmp_path / "o.mid", bpm=100, start_beat=32.0)) == [0, 1, 2, 3]   # not in its time after all


def test_repeated_notes_and_a_flat_singer(tmp_path, monkeypatch):
    wav = synth_hum(tmp_path / "h.wav", bpm=120)
    tune = [60, 60, 60, 61, 60, 58, 60]         # phrygian: the semitone is meant
    sung(monkeypatch, [(0.5 + i * 0.25, 0.75 + i * 0.25, p - 0.4) for i, p in enumerate(tune)])
    assert pitches(transcribe(wav, tmp_path / "o.mid", bpm=120)) == tune


def test_a_close_call_goes_to_the_scale(tmp_path, monkeypatch):
    wav = synth_hum(tmp_path / "h.wav", bpm=120)
    heard = [60, 62, 64, 65, 67, 69, 71, 72, 64.0, 65.6, 64.0]
    sung(monkeypatch, [(0.5 + i * 0.25, 0.75 + i * 0.25, p) for i, p in enumerate(heard)])
    assert pitches(transcribe(wav, tmp_path / "o.mid", bpm=120))[9] == 65
    assert pitches(transcribe(wav, tmp_path / "o.mid", bpm=120, snap_key=False))[9] == 66


def test_the_recording_comes_as_a_wav_that_starts_with_the_midi(tmp_path):
    res = transcribe(synth_hum(tmp_path / "h.wav"), tmp_path / "o.mid", bpm=100, sample_rate=48000)
    voice = next(w["path"] for w in res.wavs if w["label"] == "your voice")
    x, sr = load_audio(voice)
    assert sr == 48000 and len(x) / sr == pytest.approx(0.6 * 9 + 0.5, abs=0.06)     # the half second before it is gone
    assert np.abs(x).max() == pytest.approx(0.89, abs=0.01)


@pytest.mark.skipif(not performance.available(), reason="needs the instrument sounds")
def test_the_melody_played_on_the_instrument(tmp_path):
    res = transcribe(synth_hum(tmp_path / "h.wav"), tmp_path / "o.mid", bpm=100, instrument="trumpet")
    x, sr = load_audio(res.wavs[0]["path"])
    assert res.wavs[0]["label"] == "trumpet" and len(x) / sr == pytest.approx(0.6 * 9 + performance.TAIL_S, abs=0.05)
    again = transcribe(res.wavs[0]["path"], tmp_path / "p.mid", bpm=100)
    assert pitches(again)[:4] == [m for m, _ in MELODY][:4]


def test_silence_gives_no_notes(tmp_path):
    p = tmp_path / "s.wav"
    with wave.open(str(p), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(44100)
        w.writeframes(np.zeros(44100, "<i2").tobytes())
    assert transcribe(p, tmp_path / "o.mid").notes == []


@pytest.mark.parametrize("name,expected", [
    ("חצוצרה", "trumpet"), ("Trumpet", "trumpet"), ("a warm sax", "saxophone"),
    ("כינור", "violin"), ("something weird", "synth lead"),
])
def test_instrument_names(name, expected):
    assert resolve_instrument(name)[0] == expected


def test_melody_over_bass_accompaniment(tmp_path):
    """A hum recorded with a backing track bleeding in: the bass must not end up in the melody."""
    import wave as _w
    mel = synth_hum(tmp_path / "m.wav")
    bass = synth_hum(tmp_path / "b.wav", melody=[(45, 2), (41, 2), (48, 2), (43, 3)], seed=1)
    def read(p):
        with _w.open(str(p)) as f:
            return np.frombuffer(f.readframes(f.getnframes()), "<i2").astype(np.float32) / 32768
    m, b = read(mel), read(bass)
    n = max(len(m), len(b))
    mix = np.pad(m, (0, n - len(m))) + 0.35 * np.pad(b, (0, n - len(b)))
    out = tmp_path / "mix.wav"
    with _w.open(str(out), "wb") as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(44100)
        f.writeframes((np.clip(mix, -1, 1) * 32767).astype("<i2").tobytes())
    res = transcribe(out, tmp_path / "o.mid", bpm=100)
    assert all(p >= 60 for p in pitches(res)), pitches(res)
    assert [m for m, _ in MELODY] == pitches(res)[: len(MELODY)]

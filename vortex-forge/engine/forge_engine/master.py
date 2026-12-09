"""Finishing a generated track: its tonal balance, stereo width and loudness moved toward real songs of its genre.

Measured on 78 of our songs against released ones, the model's mixes have about 2 dB too much in 250-500 Hz, 2.4 dB too
little from 6 to 11 kHz, are wider and a little quieter. Matched fully, the mix score went from 9.1 to 9.7, but a speech
recogniser heard 3 to 4% fewer of the letters of Hebrew lyrics, from both the EQ and the louder, limited level. So a third of
each band's difference is made up, the level is raised by 1.5 dB at most, and the limiter holds its gain around each peak
instead of following it: mix 9.4, genre 8.35 instead of 8.3, production quality unchanged, and the Hebrew heard as well as
before (26 songs, and 12 in Hebrew).
"""
from __future__ import annotations

from math import pi, sqrt, tan
from pathlib import Path

import numpy as np
import soundfile
from scipy.ndimage import minimum_filter1d, uniform_filter1d
from scipy.signal import lfilter, welch

from .genres import Genre
from .sound_targets import TARGETS

STRENGTH = 0.35         # how much of the difference in each band is made up
MOST = 4.0              # dB, at most, per band
LOUDEST = -8.0          # LUFS: a genre mastered louder is made only this loud
MOST_UP = 1.5           # dB: raised by at most this much
HOLD = 0.060            # s: the limiter's gain held around a peak
CEILING = 10 ** (-1 / 20)
EDGES = [31.25 * 2 ** i for i in range(-1, 10)]        # octave bands, each from edge * sqrt(2) to the next one's
CENTRES = [2 * e for e in EDGES[:-1]]

# Genres measured under another name, and families measured through one of their genres.
_SAME = {"alternative-rnb": "contemporary-rnb", "rnb": "contemporary-rnb", "edm-festival-anthem": "edm", "jazz": "vocal-jazz"}
_FAMILY = {"africa": "afrobeats", "bass": "dubstep", "blues-jazz": "vocal-jazz", "drum-and-bass": "drum-and-bass", "edm": "edm",
           "folk": "country", "garage": "house", "hard-dance": "edm", "hip-hop": "rap", "house": "house", "israeli": "israeli-pop",
           "latin": "reggaeton", "metal": "heavy-metal", "pop": "pop", "psytrance": "psytrance", "reggae": "reggae",
           "rnb": "contemporary-rnb", "rock": "rock", "synth": "synthwave", "techno": "techno", "trance": "trance",
           "middle-east": "mizrahi-mediterranean", "europe": "pop", "asia": "pop"}


def target(genre: Genre | None) -> dict | None:
    """What the genre sounds like; None for one nobody measured, or that isn't mixed loud (classical, film, ambient)."""
    if not genre:
        return None
    name = _SAME.get(genre.id, genre.id)
    return TARGETS.get(name) or TARGETS.get(_FAMILY.get(genre.family, ""))


def bands(mono: np.ndarray, rate: int) -> np.ndarray:
    f, p = welch(mono, rate, nperseg=min(8192, len(mono)))
    b = np.array([p[(f >= lo * sqrt(2)) & (f < hi * sqrt(2))].sum() for lo, hi in zip(EDGES, EDGES[1:])])
    return 10 * np.log10(b / max(b.sum(), 1e-30) + 1e-9)


def _biquad(kind: str, f0: float, q: float, gain_db: float, rate: int):
    a = 10 ** (gain_db / 40)
    w = 2 * pi * f0 / rate
    alpha = np.sin(w) / (2 * q)
    c = np.cos(w)
    if kind == "highshelf":
        s = 2 * sqrt(a) * alpha
        b = [a * ((a + 1) + (a - 1) * c + s), -2 * a * ((a - 1) + (a + 1) * c), a * ((a + 1) + (a - 1) * c - s)]
        d = [(a + 1) - (a - 1) * c + s, 2 * ((a - 1) - (a + 1) * c), (a + 1) - (a - 1) * c - s]
    else:   # highpass
        b = [(1 + c) / 2, -(1 + c), (1 + c) / 2]
        d = [1 + alpha, -2 * c, 1 - alpha]
    return np.array(b) / d[0], np.array(d) / d[0]


def loudness(x: np.ndarray, rate: int) -> float:
    """Integrated loudness in LUFS (ITU-R BS.1770-4: K-weighted, gated)."""
    for kind, f0, q, g in (("highshelf", 1681.974450955533, 0.7071752369554196, 3.999843853973347),
                           ("highpass", 38.13547087602444, 0.5003270373238773, 0.0)):
        b, a = _biquad(kind, f0, q, g, rate)
        x = lfilter(b, a, x, axis=0)
    block, hop = int(0.4 * rate), int(0.1 * rate)
    if len(x) < block:
        return -70.0
    power = np.cumsum(np.concatenate([np.zeros((1, x.shape[1])), x ** 2]), axis=0)
    starts = np.arange(0, len(x) - block + 1, hop)
    z = ((power[starts + block] - power[starts]) / block).sum(axis=1)
    lk = -0.691 + 10 * np.log10(z + 1e-12)
    z = z[lk > -70]
    if not len(z):
        return -70.0
    z = z[-0.691 + 10 * np.log10(z) > -0.691 + 10 * np.log10(z.mean()) - 10]
    return float(-0.691 + 10 * np.log10(z.mean()))


def limit(x: np.ndarray, rate: int) -> np.ndarray:
    """Never above -1 dBFS: the gain lowered ahead of each peak, held around it and brought back smoothly (a gain that
    follows every peak within 10 ms distorts, and made Hebrew words harder to make out)."""
    n = max(3, int(rate * HOLD) | 1)
    g = np.minimum(1.0, CEILING / np.maximum(np.abs(x).max(axis=1), 1e-9))
    g = minimum_filter1d(g, 2 * n + 1)
    # Averaged over less than the hold on each side, so the gain stays at or under what each peak needs.
    return x * uniform_filter1d(uniform_filter1d(g, n | 1), (n // 2) | 1)[:, None]


def finish(x: np.ndarray, rate: int, t: dict) -> np.ndarray:
    """`x` (samples, channels) with its balance, width and loudness moved toward `t`."""
    gain = np.append(np.clip(-STRENGTH * (bands(x.mean(axis=1), rate) - np.array(t["band"])), -MOST, MOST)[1:9], 0.0)
    centres = np.append(CENTRES[1:9], 16000.0)    # above 8 kHz back to no change: the real songs were lossy previews
    f = np.fft.rfftfreq(len(x), 1 / rate)
    curve = 10 ** (np.interp(np.log2(np.maximum(f, 1)), np.log2(centres), gain) / 20)
    y = np.fft.irfft(np.fft.rfft(x, axis=0) * curve[:, None], n=len(x), axis=0)
    if y.shape[1] == 2:
        mid, side = y.mean(axis=1), (y[:, 0] - y[:, 1]) / 2
        over = 20 * np.log10((side.std() + 1e-9) / (mid.std() + 1e-9)) - t["width"]
        if over > 0:
            side = side * 10 ** (-min(3.0, 0.5 * over) / 20)
            y = np.stack([mid + side, mid - side], axis=1)
    now = loudness(y, rate)
    if now > -70:
        y = y * 10 ** (np.clip(min(t["lufs"], LOUDEST) - now, -6, MOST_UP) / 20)
    return limit(y, rate).astype(np.float32)


def finish_file(path: str | Path, genre: Genre | None) -> bool:
    """Finish a WAV file in place; False if its genre wasn't measured or the file can't be read."""
    t = target(genre)
    if not t:
        return False
    try:
        x, rate = soundfile.read(path, dtype="float64", always_2d=True)
    except (soundfile.SoundFileError, RuntimeError):
        return False
    if len(x) < rate:
        return False
    info = soundfile.info(str(path))
    soundfile.write(path, finish(x, rate, t), rate, subtype=info.subtype if info.subtype in ("PCM_16", "PCM_24", "FLOAT") else "PCM_16")
    return True

"""The tempo of a recording, and the recording at another one: for remixes into a genre that is played faster or slower.

The music model takes the beat of a remix from its source. A soul song at 85 bpm asked to become house stays an 85 bpm
song, whatever the caption says, so the source is first stretched to a tempo the genre is played at.
"""
from __future__ import annotations

from math import gcd, log
from pathlib import Path

import numpy as np
import soundfile
from scipy.ndimage import uniform_filter1d
from scipy.signal import resample_poly, stft

from .genres import Genre


def suit(genre: Genre | None, bpm: float) -> tuple[float, float]:
    """How much faster music at `bpm` must be played to suit the genre, and the tempo it then has.

    A song at 87 bpm is at home on 174 bpm drums, so half or double the genre's tempo will do, as long as it can be sung:
    measured, at 124 bpm instead of 62 a soul song became house, and at 174 instead of 87 a pop song lost most of its words.
    """
    if not genre:
        return 1.0, bpm
    low, high, _ = genre.bpm
    for b in (bpm, bpm * 2, bpm / 2):
        if low - 1 <= b <= high + 1:
            return 1.0, b
    change = []
    for k in (0.5, 1, 2):
        sung = min(max(bpm, low * k), high * k)
        if 66 <= sung <= 150:
            change.append((abs(log(sung / bpm)), sung / bpm, sung / k))
    return min(change)[1:] if change else (1.0, bpm)


def estimate(path: str | Path) -> float | None:
    """The tempo of a recording in beats per minute (perhaps its half or double), or None if it has no beat."""
    try:
        x, rate = soundfile.read(path, dtype="float32", always_2d=True, frames=120 * 48000)
    except soundfile.SoundFileError:
        return None
    g = gcd(rate, 22050)
    mono = resample_poly(x.mean(1), 22050 // g, rate // g)
    if len(mono) < 8 * 22050:
        return None
    hop = 256
    _, _, z = stft(mono, 22050, nperseg=1024, noverlap=1024 - hop, boundary=None)
    onset = np.maximum(0, np.diff(np.log1p(1000 * np.abs(z)), axis=1)).sum(0)
    onset -= uniform_filter1d(onset, 43)                        # half a second
    n = len(onset)
    acf = np.fft.irfft(np.abs(np.fft.rfft(onset, 2 * n)) ** 2)[:n] / np.arange(n, 0, -1)
    if acf[0] <= 0:
        return None
    acf /= acf[0]
    per_minute = 60 * 22050 / hop

    def comb(bpm, beats):
        return np.interp(np.outer(per_minute / bpm, np.arange(1, beats + 1)), np.arange(n), acf).mean(1)

    bpm = np.arange(60, 200, 0.5)
    score = comb(bpm, 8) * np.exp(-0.5 * (np.log2(bpm / 115) / 0.9) ** 2)
    best = bpm[score.argmax()]
    if comb(np.array([best]), 8)[0] < 0.02:
        return None
    fine = np.arange(best * 0.98, best * 1.02, 0.05)
    return float(round(fine[comb(fine, 32).argmax()], 1))


def stretch(x: np.ndarray, rate: int, ratio: float) -> np.ndarray:
    """`x` (samples, channels) `ratio` times faster at the same pitch: overlapping pieces, each taken where it joins the one
    before it best (WSOLA)."""
    size = int(rate * 0.04) * 2
    hop, reach, step = size // 2, int(rate * 0.015), max(1, rate // 12000)
    window = 0.5 - 0.5 * np.cos(2 * np.pi * np.arange(size) / size)
    pad = np.zeros((size + reach, x.shape[1]), x.dtype)
    x = np.concatenate([pad, x, pad, pad])
    mono = x.mean(1)
    frames = max(1, int((len(x) - 3 * len(pad)) / ratio / hop) + 1)
    out = np.zeros(((frames + 1) * hop, x.shape[1]))
    at = len(pad)
    for k in range(frames):
        want = min(len(pad) + int(k * hop * ratio), len(x) - size - reach - 1)
        if k:
            follows = mono[at + hop:at + hop + size:step]
            near = mono[want - reach:want + reach + size:step]
            match = np.correlate(near, follows[:len(near)], "valid")
            at = want - reach + int(match.argmax()) * step
        else:
            at = want
        out[k * hop:k * hop + size] += x[at:at + size] * window[:, None]
    return out.astype(np.float32)


def stretch_file(source: str | Path, dest: Path, ratio: float) -> bool:
    """False if the source is of a kind that can't be read."""
    try:
        x, rate = soundfile.read(source, dtype="float32", always_2d=True)
    except soundfile.SoundFileError:
        return False
    y = stretch(x, rate, ratio)
    soundfile.write(dest, y / max(1.0, float(np.abs(y).max(initial=0))), rate, subtype="PCM_16")
    return True

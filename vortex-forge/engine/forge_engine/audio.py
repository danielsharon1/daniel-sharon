"""Audio files as Cubase needs them: without silence at the end, and at the project's sample rate.

The music model writes 48 kHz. Cubase doesn't convert a file it imports or is
dragged unless its Import Options say so: in a 44.1 kHz project the music would
play slow and 1.5 semitones low.
"""
from __future__ import annotations

from math import gcd
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly


def convert_rate(path: str | Path, rate: int) -> bool:
    """Rewrite a WAV file at `rate`; False when it already is, or isn't a WAV we can read."""
    path = Path(path)
    if path.suffix.lower() != ".wav":
        return False
    try:
        src_rate, data = wavfile.read(path)
    except (ValueError, EOFError):
        return False
    if src_rate == rate or not len(data):
        return False
    g = gcd(src_rate, rate)
    out = resample_poly(data.astype(np.float64), rate // g, src_rate // g, axis=0)
    if np.issubdtype(data.dtype, np.floating):
        out = out.astype(np.float32)
    else:
        info = np.iinfo(data.dtype)
        out = np.clip(np.rint(out), info.min, info.max).astype(data.dtype)
    wavfile.write(path, rate, out)
    return True


def trim_end(path: str | Path) -> None:
    """Cut the silence off the end of a WAV file. One that is silent all through stays as it is."""
    rate, data = wavfile.read(path)
    block = rate // 20
    mono = np.abs(data.astype(np.float64).reshape(len(data), -1)).max(axis=1)
    level = mono[:len(mono) // block * block].reshape(-1, block).max(axis=1)
    heard = np.flatnonzero(level > level.max(initial=0) * 10 ** (-50 / 20))
    if not len(heard):
        return
    end = (int(heard[-1]) + 1) * block
    if end + block >= len(data):
        return
    fade = np.linspace(1, 0, block).reshape((block,) + (1,) * (data.ndim - 1))
    out = data[:end].copy()
    out[-block:] = (out[-block:] * fade).astype(data.dtype)
    wavfile.write(path, rate, out)

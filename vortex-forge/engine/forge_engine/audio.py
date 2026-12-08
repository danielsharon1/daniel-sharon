"""Audio files at the Cubase project's sample rate.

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

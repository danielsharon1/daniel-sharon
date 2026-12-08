"""A melody played on a sampled instrument: the same notes as the MIDI file, as audio."""
from __future__ import annotations

import wave
from pathlib import Path

import numpy as np

from .assets import asset

TAIL_S = 1.5


def available() -> bool:
    if not asset("GeneralUser-GS.sf2"):
        return False
    try:
        import tinysoundfont  # noqa: F401
    except ImportError:
        return False
    return True


def play(notes, program: int, rate: int) -> np.ndarray:
    """Stereo audio of hum2midi Notes on a General MIDI program."""
    import tinysoundfont

    synth = tinysoundfont.Synth(gain=0, samplerate=rate)
    synth.program_select(0, synth.sfload(str(asset("GeneralUser-GS.sf2"))), 0, program)
    events = sorted([(n.start_s, 1, n) for n in notes] + [(n.end_s, 0, n) for n in notes], key=lambda e: e[:2])
    parts, at = [], 0
    for t, on, n in events:
        upto = int(round(t * rate))
        if upto > at:
            parts.append(np.frombuffer(bytes(synth.generate(upto - at)), np.float32))
            at = upto
        synth.noteon(0, int(n.pitch), n.velocity) if on else synth.noteoff(0, int(n.pitch))
    parts.append(np.frombuffer(bytes(synth.generate(int(TAIL_S * rate))), np.float32))
    return np.concatenate(parts).reshape(-1, 2)


def write_wav(path: str | Path, x: np.ndarray, rate: int) -> Path:
    """24-bit, at a healthy level."""
    x = np.atleast_2d(x.T).T
    peak = float(np.abs(x).max(initial=0))
    v = np.round(x * (0.89 / peak if peak > 0 else 1) * (2 ** 23 - 1)).astype("<i4")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(x.shape[1])
        w.setsampwidth(3)
        w.setframerate(rate)
        w.writeframes(v.reshape(-1, 1).view(np.uint8)[:, :3].tobytes())
    return Path(path)

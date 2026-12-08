"""The notes of a hummed or sung recording, from GAME (github.com/openvpi/GAME, MIT), a neural singing transcriber.

It hears what a pitch tracker can't: that "da da da" on one pitch is three notes, that a scoop is one, and low or breathy
voices. Measured on 90 hums with known notes (HumTrans): onsets within 100 ms F1 .85, and with the pitch .69, against .75 and
.57 for the pitch tracker in hum2midi.py, which is used where the model isn't installed.
"""
from __future__ import annotations

from functools import lru_cache
from pathlib import Path

import numpy as np

from .assets import asset

RATE, HOP = 44100, 441          # 10 ms
STEPS = 8                       # passes over the note boundaries
THRESHOLD = 0.2                 # of a boundary, and of a note against a breath, as its authors recommend
SILENCE_DB, PAUSE_S, CHUNK_S = -38.0, 0.4, 15.0


@lru_cache(maxsize=1)
def _sessions(folder: Path) -> dict:
    import onnxruntime as ort

    options = ort.SessionOptions()
    options.log_severity_level = 3
    return {n: ort.InferenceSession(str(folder / f"{n}.onnx"), options, providers=["CPUExecutionProvider"])
            for n in ("encoder", "segmenter", "estimator", "bd2dur", "dur2bd")}


def available() -> bool:
    if not asset("notes/encoder.onnx"):
        return False
    try:
        import onnxruntime  # noqa: F401
    except ImportError:
        return False
    return True


def _chunks(x: np.ndarray) -> list[tuple[int, int]]:
    """Where to cut a long recording: in its pauses."""
    n = len(x) // HOP
    rms = np.sqrt(np.mean(x[: n * HOP].reshape(n, HOP) ** 2, axis=1)) if n else np.zeros(0)
    quiet = rms < rms.max(initial=0) * 10 ** (SILENCE_DB / 20)
    cuts, i = [0], 0
    while i < n:
        j = i
        while j < n and quiet[j]:
            j += 1
        middle = (i + j) // 2 * HOP
        if (j - i) * HOP >= PAUSE_S * RATE and middle - cuts[-1] >= CHUNK_S * RATE:
            cuts.append(middle)
        i = max(j, i + 1)
    out = []
    for a, b in zip(cuts, [*cuts[1:], len(x)]):
        while b - a > 3 * CHUNK_S * RATE:        # nobody breathed: cut anyway, at the quietest moment
            lo, hi = int((a + 2 * CHUNK_S * RATE) // HOP), int((a + 3 * CHUNK_S * RATE) // HOP)
            cut = (lo + int(rms[lo:hi].argmin())) * HOP
            out.append((a, cut))
            a = cut
        out.append((a, b))
    return out


def _transcribe(x: np.ndarray) -> list[tuple[float, float, float]]:
    s = _sessions(asset("notes"))
    length = np.array([len(x) / RATE], np.float32)
    seg, est, mask = s["encoder"].run(None, {"waveform": x[None], "duration": length})
    known = s["dur2bd"].run(None, {"durations": length[None], "maskT": mask})[0]
    bounds = known
    for i in range(STEPS):
        bounds = s["segmenter"].run(None, {
            "x_seg": seg, "language": np.zeros(1, np.int64), "known_boundaries": known, "prev_boundaries": bounds,
            "t": np.array([i / STEPS], np.float32), "maskT": mask, "threshold": np.array(THRESHOLD, np.float32),
            "radius": np.array(2, np.int64)})[0]
    lengths, mask_n = s["bd2dur"].run(None, {"boundaries": bounds, "maskT": mask})
    sung, pitch = s["estimator"].run(None, {"x_est": est, "boundaries": bounds, "maskT": mask, "maskN": mask_n,
                                            "threshold": np.array(THRESHOLD, np.float32)})
    ends = np.cumsum(lengths[0])
    return [(float(e - d), float(e), float(p))
            for d, e, p, v, m in zip(lengths[0], ends, pitch[0], sung[0], mask_n[0]) if v and m]


def voice_notes(x: np.ndarray) -> list[tuple[float, float, float]]:
    """(start, end, pitch in fractional MIDI semitones) of each note in mono audio at RATE."""
    peak = float(np.abs(x).max(initial=0))
    if peak < 1e-3 or len(x) < RATE // 5:
        return []
    x = (x * (0.5 / peak)).astype(np.float32)
    return [(a / RATE + s, a / RATE + e, p) for a, b in _chunks(x) if b - a > RATE // 10 for s, e, p in _transcribe(x[a:b])]

"""Hummed / sung / whistled melody -> MIDI.

A monophonic voice is exactly the case the YIN pitch estimator is built for,
so we use it instead of a heavy neural transcriber: it runs in real time on
a CPU with only NumPy, and its behaviour is predictable.

Pipeline:
  audio -> mono 16 kHz -> YIN f0 + voicing per 10 ms frame
        -> median-smoothed MIDI pitch track
        -> note segmentation (pitch jumps, voicing gaps, energy onsets)
        -> optional key snap and tempo-grid quantisation
        -> MIDI file on the chosen instrument (GM program + track name)

Spotify's Basic Pitch (Apache-2.0) is supported as an optional backend for
polyphonic material; humming does not need it.
"""
from __future__ import annotations

import wave
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from .instruments import resolve_instrument

SR = 16000
HOP = 160            # 10 ms
FRAME = 1024         # 64 ms window -> lowest f0 ~ 60 Hz with tau_max below
FMIN, FMAX = 65.0, 1100.0
YIN_THRESHOLD = 0.15

MAJOR_PROFILE = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MINOR_PROFILE = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11]
MINOR_STEPS = [0, 2, 3, 5, 7, 8, 10]


@dataclass
class Note:
    pitch: int
    start_s: float
    end_s: float
    velocity: int = 90


# ---------------------------------------------------------------- audio I/O

def read_wav(path: str | Path) -> tuple[np.ndarray, int]:
    """Read a PCM WAV (8/16/24/32-bit int or 32-bit float) as mono float32."""
    with wave.open(str(path), "rb") as w:
        n_ch, width, sr, n = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()
        raw = w.readframes(n)
    if width == 1:
        x = (np.frombuffer(raw, np.uint8).astype(np.float32) - 128) / 128
    elif width == 2:
        x = np.frombuffer(raw, "<i2").astype(np.float32) / 32768
    elif width == 3:
        b = np.frombuffer(raw, np.uint8).reshape(-1, 3).astype(np.int32)
        v = b[:, 0] | (b[:, 1] << 8) | (b[:, 2] << 16)
        v = np.where(v >= 1 << 23, v - (1 << 24), v)
        x = v.astype(np.float32) / (1 << 23)
    elif width == 4:
        x = np.frombuffer(raw, "<i4").astype(np.float32) / 2**31
    else:
        raise ValueError(f"Unsupported WAV sample width: {width}")
    if n_ch > 1:
        x = x.reshape(-1, n_ch).mean(axis=1)
    return x, sr


def _read_float_wav_fallback(path: str | Path) -> tuple[np.ndarray, int]:
    """32-bit float WAVs (format tag 3) are rejected by the wave module; parse them directly."""
    data = Path(path).read_bytes()
    if data[:4] != b"RIFF" or data[8:12] != b"WAVE":
        raise ValueError("Not a WAV file")
    pos, fmt, sr, n_ch, bits = 12, None, None, None, None
    while pos + 8 <= len(data):
        cid, size = data[pos:pos + 4], int.from_bytes(data[pos + 4:pos + 8], "little")
        body = data[pos + 8:pos + 8 + size]
        if cid == b"fmt ":
            fmt = int.from_bytes(body[0:2], "little")
            n_ch = int.from_bytes(body[2:4], "little")
            sr = int.from_bytes(body[4:8], "little")
            bits = int.from_bytes(body[14:16], "little")
        elif cid == b"data":
            if fmt in (3, 0xFFFE) and bits == 32:
                x = np.frombuffer(body[: len(body) // 4 * 4], "<f4").astype(np.float32)
            else:
                raise ValueError(f"Unsupported WAV format {fmt}/{bits}-bit")
            if n_ch and n_ch > 1:
                x = x[: len(x) // n_ch * n_ch].reshape(-1, n_ch).mean(axis=1)
            return x, sr
        pos += 8 + size + (size & 1)
    raise ValueError("WAV has no data chunk")


def load_audio(path: str | Path) -> tuple[np.ndarray, int]:
    try:
        return read_wav(path)
    except wave.Error:
        return _read_float_wav_fallback(path)


def resample(x: np.ndarray, sr: int, target: int = SR) -> np.ndarray:
    if sr == target:
        return x.astype(np.float32)
    try:
        from math import gcd

        from scipy.signal import resample_poly
        g = gcd(sr, target)
        return resample_poly(x, target // g, sr // g).astype(np.float32)
    except ImportError:  # linear fallback, fine for voice pitch tracking
        t_old = np.arange(len(x)) / sr
        t_new = np.arange(int(len(x) * target / sr)) / target
        return np.interp(t_new, t_old, x).astype(np.float32)


# ---------------------------------------------------------------- pitch tracking

def yin_track(x: np.ndarray, sr: int = SR) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Return per-frame (f0 Hz or 0, aperiodicity 0..1, rms)."""
    tau_min, tau_max = int(sr / FMAX), min(int(sr / FMIN), FRAME // 2)
    n_frames = max(0, 1 + (len(x) - FRAME) // HOP)
    f0 = np.zeros(n_frames, np.float32)
    ap = np.ones(n_frames, np.float32)
    rms = np.zeros(n_frames, np.float32)
    if n_frames == 0:
        return f0, ap, rms
    idx = np.arange(FRAME)[None, :] + HOP * np.arange(n_frames)[:, None]
    frames = x[idx]
    rms[:] = np.sqrt(np.mean(frames ** 2, axis=1))
    w = FRAME // 2
    # Difference function via FFT autocorrelation, vectorised over frames.
    fft_n = 1 << int(np.ceil(np.log2(FRAME * 2)))
    # r(tau) = sum_{j<w} x[j] * x[j+tau]: cross-correlate the first half-window with the frame.
    spec_frame = np.fft.rfft(frames, fft_n, axis=1)
    spec_head = np.fft.rfft(frames[:, :w], fft_n, axis=1)
    acf = np.fft.irfft(np.conj(spec_head) * spec_frame, fft_n, axis=1)[:, : w + 1]
    cs = np.cumsum(np.pad(frames ** 2, ((0, 0), (1, 0))), axis=1)
    taus = np.arange(w + 1)
    e0 = cs[:, w][:, None]                                   # energy of x[0:w]
    et = cs[:, taus + w] - cs[:, taus]                       # energy of x[tau:tau+w]
    d = e0 + et - 2 * acf
    d[:, 0] = 0
    # Cumulative mean normalised difference.
    cmnd = np.ones_like(d)
    running = np.cumsum(d[:, 1:], axis=1)
    cmnd[:, 1:] = d[:, 1:] * taus[1:][None, :] / np.maximum(running, 1e-12)
    for i in range(n_frames):
        c = cmnd[i]
        cand = np.where(c[tau_min:tau_max] < YIN_THRESHOLD)[0]
        if len(cand):
            t = cand[0] + tau_min
            while t + 1 < tau_max and c[t + 1] < c[t]:   # walk to the local minimum
                t += 1
        else:
            t = int(np.argmin(c[tau_min:tau_max])) + tau_min
        ap[i] = c[t]
        # Parabolic interpolation for sub-sample period.
        if 1 <= t < w:
            a, b, g = c[t - 1], c[t], c[t + 1]
            denom = a - 2 * b + g
            shift = 0.5 * (a - g) / denom if abs(denom) > 1e-12 else 0.0
        else:
            shift = 0.0
        f0[i] = sr / (t + shift)
    return f0, ap, rms


def _median(x: np.ndarray, k: int) -> np.ndarray:
    if k <= 1 or len(x) < k:
        return x
    pad = k // 2
    xp = np.pad(x, pad, mode="edge")
    return np.median(np.lib.stride_tricks.sliding_window_view(xp, k), axis=1)


# ---------------------------------------------------------------- notes

def segment_notes(f0: np.ndarray, ap: np.ndarray, rms: np.ndarray, *, min_note_s: float = 0.07,
                  max_aperiodicity: float = 0.3, silence_db: float = -45.0) -> list[Note]:
    hop_s = HOP / SR
    peak = float(rms.max()) if len(rms) else 0.0
    if peak <= 0:
        return []
    db = 20 * np.log10(np.maximum(rms, 1e-9) / peak)
    voiced = (ap < max_aperiodicity) & (db > silence_db) & (f0 > FMIN) & (f0 < FMAX)
    midi = np.where(voiced, 69 + 12 * np.log2(np.maximum(f0, 1e-6) / 440.0), np.nan)
    # Smooth within voiced runs only.
    sm = midi.copy()
    sm[voiced] = _median(midi[voiced], 5) if voiced.sum() >= 5 else midi[voiced]
    notes: list[Note] = []
    min_frames = max(1, int(round(min_note_s / hop_s)))
    i, n = 0, len(sm)
    while i < n:
        if not voiced[i]:
            i += 1
            continue
        j = i
        seg_pitch = [sm[i]]
        while j + 1 < n and voiced[j + 1]:
            ref = float(np.median(seg_pitch[-8:]))
            nxt = sm[j + 1]
            if abs(nxt - ref) > 0.6:
                # Require the jump to persist (vibrato / scoops shouldn't split notes).
                k_end = min(n, j + 1 + 4)
                ahead = sm[j + 1:k_end]
                if np.all(np.abs(ahead[~np.isnan(ahead)] - ref) > 0.6):
                    break
            seg_pitch.append(nxt)
            j += 1
        if j - i + 1 >= min_frames:
            pitch = int(round(float(np.median(seg_pitch))))
            seg_db = float(np.mean(db[i:j + 1]))
            vel = int(np.clip(64 + (seg_db + 20) * 2.5, 40, 120))
            centre = FRAME / 2 / SR   # frame index -> time of the window centre
            notes.append(Note(pitch, i * hop_s + centre, (j + 1) * hop_s + centre, vel))
        i = j + 1
    return _merge_repeats(notes)


def _merge_repeats(notes: list[Note], gap_s: float = 0.03) -> list[Note]:
    out: list[Note] = []
    for nt in notes:
        if out and out[-1].pitch == nt.pitch and nt.start_s - out[-1].end_s < gap_s:
            out[-1].end_s = nt.end_s
        else:
            out.append(nt)
    return out


def drop_outliers(notes: list[Note], max_interval: int = 12) -> list[Note]:
    """Keep the melodic line: drop notes more than an octave away from the line's duration-weighted
    median pitch (stray bass/accompaniment notes, octave errors of the pitch tracker)."""
    if len(notes) < 4:
        return notes
    pitches = np.array([n.pitch for n in notes], float)
    weights = np.array([n.end_s - n.start_s for n in notes], float)
    order = np.argsort(pitches)
    cum = np.cumsum(weights[order])
    median = pitches[order][np.searchsorted(cum, cum[-1] / 2)]
    return [n for n in notes if abs(n.pitch - median) <= max_interval]


def detect_key(notes: list[Note]) -> tuple[int, str]:
    """Krumhansl-Schmuckler key estimate weighted by note duration. Returns (tonic pc, 'major'|'minor')."""
    hist = np.zeros(12)
    for nt in notes:
        hist[nt.pitch % 12] += nt.end_s - nt.start_s
    if hist.sum() == 0:
        return 0, "major"
    best, best_r = (0, "major"), -2.0
    for tonic in range(12):
        for mode, prof in (("major", MAJOR_PROFILE), ("minor", MINOR_PROFILE)):
            r = np.corrcoef(hist, np.roll(prof, tonic))[0, 1]
            if r > best_r:
                best, best_r = (tonic, mode), r
    return best


def snap_to_key(notes: list[Note], tonic: int, mode: str) -> None:
    steps = MAJOR_STEPS if mode == "major" else MINOR_STEPS
    allowed = {(tonic + s) % 12 for s in steps}
    for nt in notes:
        if nt.pitch % 12 not in allowed:
            # Move to the nearer scale tone; ties go down (hummed notes tend to drift sharp).
            nt.pitch = nt.pitch - 1 if (nt.pitch - 1) % 12 in allowed else nt.pitch + 1


def quantize(notes: list[Note], bpm: float, grid: float = 0.25, strength: float = 1.0) -> None:
    """Move note starts/ends toward a grid (grid in beats: 0.25 = 1/16 note)."""
    step = 60.0 / bpm * grid
    for nt in notes:
        qs = round(nt.start_s / step) * step
        qe = max(qs + step, round(nt.end_s / step) * step)
        nt.start_s += (qs - nt.start_s) * strength
        nt.end_s += (qe - nt.end_s) * strength
    for a, b in zip(notes, notes[1:]):       # no overlaps in a monophonic line
        if a.end_s > b.start_s:
            a.end_s = b.start_s


def fit_range(notes: list[Note], octave_shift: int, lo: int, hi: int) -> int:
    """Shift by whole octaves so the line sits in the instrument's playable range."""
    if not notes:
        return 0
    shift = 12 * octave_shift
    pitches = np.array([n.pitch for n in notes]) + shift
    while pitches.mean() < lo + 6 and pitches.max() + 12 <= hi:
        pitches += 12
        shift += 12
    while pitches.mean() > hi - 6 and pitches.min() - 12 >= lo:
        pitches -= 12
        shift -= 12
    for nt in notes:
        nt.pitch = int(np.clip(nt.pitch + shift, 0, 127))
    return shift


# ---------------------------------------------------------------- MIDI

def write_midi(notes: list[Note], path: str | Path, *, bpm: float, program: int, track_name: str,
               ppq: int = 480, channel: int = 0) -> Path:
    import mido

    mid = mido.MidiFile(ticks_per_beat=ppq, type=1)
    meta = mido.MidiTrack()
    meta.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(bpm), time=0))
    meta.append(mido.MetaMessage("time_signature", numerator=4, denominator=4, time=0))
    mid.tracks.append(meta)
    tr = mido.MidiTrack()
    tr.append(mido.MetaMessage("track_name", name=track_name, time=0))
    tr.append(mido.Message("program_change", program=program, channel=channel, time=0))
    events: list[tuple[int, int, mido.Message]] = []
    for nt in notes:
        on = int(round(nt.start_s * bpm / 60 * ppq))
        off = max(on + 1, int(round(nt.end_s * bpm / 60 * ppq)))
        events.append((on, 1, mido.Message("note_on", note=nt.pitch, velocity=nt.velocity, channel=channel)))
        events.append((off, 0, mido.Message("note_off", note=nt.pitch, velocity=0, channel=channel)))
    events.sort(key=lambda e: (e[0], e[1]))   # note-offs before note-ons at the same tick
    last = 0
    for tick, _, msg in events:
        tr.append(msg.copy(time=tick - last))
        last = tick
    mid.tracks.append(tr)
    path = Path(path)
    mid.save(str(path))
    return path


# ---------------------------------------------------------------- public API

@dataclass
class Hum2MidiResult:
    midi_path: str
    instrument: str
    program: int
    notes: list[dict]
    key: str
    bpm: float
    octave_shift: int

    def to_dict(self) -> dict:
        return self.__dict__.copy()


def transcribe(audio_path: str | Path, out_path: str | Path, *, instrument: str = "piano",
               bpm: float = 120.0, quantize_grid: float | None = 0.25, quantize_strength: float = 1.0,
               snap_key: bool = True, trim_leading_silence: bool = True,
               melody_only: bool = True) -> Hum2MidiResult:
    x, sr = load_audio(audio_path)
    x = resample(x, sr, SR)
    # Gentle high-pass to drop breath rumble.
    if len(x) > 1:
        x = np.append(x[0], x[1:] - 0.97 * x[:-1]).astype(np.float32)
    f0, ap, rms = yin_track(x)
    notes = segment_notes(f0, ap, rms)
    if melody_only:
        notes = _merge_repeats(drop_outliers(notes), gap_s=0.0)
    if trim_leading_silence and notes:
        offset = notes[0].start_s
        if quantize_grid:   # keep the bar phase: trim only whole grid steps
            step = 60.0 / bpm * quantize_grid
            offset = np.floor(offset / step) * step
        for nt in notes:
            nt.start_s -= offset
            nt.end_s -= offset
    tonic, mode = detect_key(notes)
    if snap_key:
        snap_to_key(notes, tonic, mode)
    if quantize_grid:
        quantize(notes, bpm, quantize_grid, quantize_strength)
    name, program, octave, lo, hi = resolve_instrument(instrument)
    shift = fit_range(notes, octave, lo, hi)
    write_midi(notes, out_path, bpm=bpm, program=program, track_name=name.title())
    return Hum2MidiResult(
        midi_path=str(out_path), instrument=name, program=program,
        notes=[{"pitch": n.pitch, "start_s": round(float(n.start_s), 4), "end_s": round(float(n.end_s), 4), "velocity": n.velocity}
               for n in notes],
        key=f"{NOTE_NAMES[tonic]} {mode}", bpm=bpm, octave_shift=shift,
    )

"""Hummed / sung / whistled melody -> MIDI.

  audio -> notes (start, end, pitch between the semitones): voice_notes.py's neural model, or, where that isn't installed,
           YIN pitch tracking cut at pitch jumps and silences
        -> semitones: the singer's own tuning first, then the nearest one, leaning to the scale when it is a close call
        -> rhythm: the tempo the singer really kept, so that their quarter note is a quarter note in the project
        -> MIDI file on the chosen instrument (GM program + track name)
"""
from __future__ import annotations

import wave
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from . import performance, voice_notes
from .instruments import resolve_instrument

SR = 16000
HOP = 160            # 10 ms
FRAME = 1024         # 64 ms window -> lowest f0 ~ 60 Hz with tau_max below
FMIN, FMAX = 65.0, 1100.0
YIN_THRESHOLD = 0.15

MAJOR_PROFILE = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MINOR_PROFILE = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
# Scales a melody may be in, as sets of notes: the first holds every church mode, the second also phrygian dominant.
SCALES = ([0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 11])
SCALE_PULL = 0.25    # semitones a note outside the scale counts as further away (measured on hums with known notes)

# How likely two notes are to start this many beats apart.
NOTE_VALUES = {0.25: .2, 0.5: .28, 0.75: .07, 1.0: .24, 1.5: .07, 2.0: .1, 3.0: .02, 4.0: .02}
RARE_VALUE = .004
TIMING_S, TIMING_REL = 0.03, 0.05     # how far off the beat a voice is: seconds, and part of the note's length
TEMPO_SPREAD, TEMPO_RANGE = 0.1, 1.42  # how far from the project's tempo people hum, as a ratio
IN_TIME = 0.04                         # and within this of it, they hummed along


@dataclass
class Note:
    pitch: float            # whole semitones once choose_pitches() has run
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
            pitch = float(np.median(seg_pitch))
            seg_db = float(np.mean(db[i:j + 1]))
            vel = int(np.clip(64 + (seg_db + 20) * 2.5, 40, 120))
            centre = FRAME / 2 / SR   # frame index -> time of the window centre
            notes.append(Note(pitch, i * hop_s + centre, (j + 1) * hop_s + centre, vel))
        i = j + 1
    return _merge_repeats(notes)


def _merge_repeats(notes: list[Note], gap_s: float = 0.03) -> list[Note]:
    out: list[Note] = []
    for nt in notes:
        if out and abs(out[-1].pitch - nt.pitch) < 0.5 and nt.start_s - out[-1].end_s < gap_s:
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


def choose_pitches(notes: list[Note], scale: bool = True) -> None:
    """Round each note to a semitone: after the singer's own tuning, and leaning to the scale when it is a close call."""
    if not notes:
        return
    p = np.array([n.pitch for n in notes])
    w = np.array([min(n.end_s - n.start_s, 1.0) for n in notes])
    offs = np.arange(-25, 25) * 0.02
    q = p[None, :] - offs[:, None]
    p = p - offs[np.argmin((np.abs(q - np.round(q)) * w).sum(1) / w.sum() + 0.1 * np.abs(offs))]
    outside = np.zeros(12)
    if scale:
        heard = np.zeros(12)
        low = np.floor(p).astype(int)
        np.add.at(heard, low % 12, w * (1 - (p - low)))
        np.add.at(heard, (low + 1) % 12, w * (p - low))
        fits = {(kind, tonic): heard[[(tonic + st) % 12 for st in steps]].sum() / heard.sum() - 0.03 * kind
                for kind, steps in enumerate(SCALES) for tonic in range(12)}
        kind, tonic = max(fits, key=fits.get)
        outside[:] = SCALE_PULL
        outside[[(tonic + st) % 12 for st in SCALES[kind]]] = 0
    for n, x in zip(notes, p):
        near = np.arange(int(np.floor(x)) - 1, int(np.floor(x)) + 3)
        n.pitch = int(near[np.argmin(np.abs(near - x) + outside[near % 12])])


def drop_stray_ends(notes: list[Note]) -> list[Note]:
    """A throat cleared before the melody, a breath after it: far from the tune, and softer."""
    while len(notes) >= 5:
        rest = notes[1:-1]
        pitch, loud = np.median([n.pitch for n in rest]), np.median([n.velocity for n in rest])
        stray = [n for n in (notes[0], notes[-1]) if abs(n.pitch - pitch) > 8 and n.velocity < loud - 3]
        if not stray:
            break
        notes = [n for n in notes if n is not stray[0]]
    return notes


def fit_rhythm(starts: list[float], bpm: float, grid: float = 0.25) -> tuple[float, list[float]]:
    """The tempo the melody was really hummed at, near the project's, and where its notes start, in beats on the grid.

    Nobody hums exactly at the project's tempo without a click. Rounding the seconds to the project's grid then turns even
    notes into uneven ones (measured: 64% of the distances between notes right at a tempo 12% off, 97% this way).
    """
    gaps = np.maximum(np.diff(starts), 1e-3)
    if not len(gaps):
        return bpm, [0.0] * len(starts)
    steps = np.arange(1, int(16 / grid) + 1)
    likely = np.log([NOTE_VALUES.get(round(k * grid, 4), RARE_VALUE if k * grid <= 8 else RARE_VALUE / 4) for k in steps])
    spread = np.hypot(TIMING_S, TIMING_REL * gaps)[:, None]
    best, best_fit = (bpm, steps[:0]), -np.inf
    for ratio in np.exp(np.linspace(-np.log(TEMPO_RANGE), np.log(TEMPO_RANGE), 161)):
        step_s = 60 / (bpm * ratio) * grid
        fit = likely - 0.5 * ((gaps[:, None] - steps * step_s) / spread) ** 2 - np.log(spread)
        total = np.maximum(fit.max(1), -8).sum() - 0.5 * (np.log(ratio) / TEMPO_SPREAD) ** 2
        if total > best_fit:
            best, best_fit = (bpm * ratio, steps[fit.argmax(1)]), total
    tempo, chosen = best
    return float(tempo), [0.0, *(np.cumsum(chosen) * grid).tolist()]


def set_rhythm(notes: list[Note], bpm: float, grid: float, start_beat: float | None = None) -> float:
    """Put the notes on the project's grid, from its first beat. Returns the tempo they were hummed at.

    start_beat: the song position of the recording's start, if the project was playing. If the hum follows its tempo, the
    notes keep their place in the bar.
    """
    tempo, beats = fit_rhythm([n.start_s for n in notes], bpm, grid)
    if start_beat is not None and abs(np.log(tempo / bpm)) < IN_TIME:
        tempo = bpm
        beats = [round((start_beat + n.start_s * bpm / 60) / grid) * grid for n in notes]
        bar = beats[0] // 4 * 4
        beats = [b - bar for b in beats]
        for i in range(1, len(beats)):
            beats[i] = max(beats[i], beats[i - 1] + grid)
    for n, beat, following in zip(notes, beats, [*beats[1:], np.inf]):
        length = max(grid, round((n.end_s - n.start_s) * tempo / 60 / grid) * grid)
        n.start_s, n.end_s = beat * 60 / bpm, min(beat + length, following) * 60 / bpm
    return tempo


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
    hummed_bpm: float | None      # the tempo the melody was hummed at; None = its timing was left as it was
    wavs: list[dict]              # the same melody as audio: {"path", "label"}

    def to_dict(self) -> dict:
        return self.__dict__.copy()


def _notes(x: np.ndarray, sr: int) -> list[Note]:
    if not voice_notes.available():
        y = resample(x, sr, SR)
        if len(y) > 1:     # gentle high-pass to drop breath rumble
            y = np.append(y[0], y[1:] - 0.97 * y[:-1]).astype(np.float32)
        return _merge_repeats(drop_outliers(segment_notes(*yin_track(y))), gap_s=0.0)
    y = resample(x, sr, voice_notes.RATE)
    found = []
    for a, b, pitch in voice_notes.voice_notes(y):
        part = y[int(a * voice_notes.RATE): int(b * voice_notes.RATE)]
        found.append((a, b, pitch, 20 * np.log10(np.sqrt(np.mean(part ** 2)) + 1e-9)))
    loud = max((db for *_, db in found), default=0)
    return drop_stray_ends([Note(pitch, a, b, int(np.clip(112 + (db - loud) * 2.5, 40, 112)))
                            for a, b, pitch, db in found if db > loud - 30])


def transcribe(audio_path: str | Path, out_path: str | Path, *, instrument: str = "piano",
               bpm: float = 120.0, quantize_grid: float | None = 0.25, snap_key: bool = True,
               start_beat: float | None = None, sample_rate: int | None = None) -> Hum2MidiResult:
    """quantize_grid: in beats, None = keep the timing as hummed. start_beat: see set_rhythm()."""
    x, sr = load_audio(audio_path)
    notes = _notes(x, sr)
    choose_pitches(notes, scale=snap_key)
    tonic, mode = detect_key(notes)
    first_s = notes[0].start_s if notes else 0.0
    tempo = None
    if quantize_grid and notes:
        tempo = set_rhythm(notes, bpm, quantize_grid, start_beat)
    else:
        for nt in notes:
            nt.start_s -= first_s
            nt.end_s -= first_s
    name, program, octave, lo, hi = resolve_instrument(instrument)
    shift = fit_range(notes, octave, lo, hi)
    out_path = Path(out_path)
    write_midi(notes, out_path, bpm=bpm, program=program, track_name=name.title())
    wavs = []
    if notes:
        rate = sample_rate or sr
        if performance.available():
            wavs.append({"path": str(performance.write_wav(out_path.with_suffix(".wav"),
                                                           performance.play(notes, program, rate), rate)), "label": name})
        # The recording itself, cut so that it starts where the MIDI does.
        skip = int(round((first_s - notes[0].start_s) * sr))
        voice = np.concatenate([np.zeros(max(0, -skip), np.float32), x[max(0, skip):]])
        wavs.append({"path": str(performance.write_wav(out_path.with_name(out_path.stem + "-voice.wav"),
                                                       resample(voice, sr, rate), rate)), "label": "your voice"})
    return Hum2MidiResult(
        midi_path=str(out_path), instrument=name, program=program,
        notes=[{"pitch": n.pitch, "start_s": round(float(n.start_s), 4), "end_s": round(float(n.end_s), 4), "velocity": n.velocity}
               for n in notes],
        key=f"{NOTE_NAMES[tonic]} {mode}", bpm=bpm, octave_shift=shift,
        hummed_bpm=round(tempo, 1) if tempo else None, wavs=wavs,
    )

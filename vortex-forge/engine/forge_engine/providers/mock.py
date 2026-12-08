"""Mock provider: synthesises a simple placeholder arrangement.

It is NOT a music model. It exists so the plugin, the Copilot bridge and the
whole request/response flow can be developed and tested on a machine without
a GPU: it honours duration, tempo and the section plan (drums drop out in
instrumental intros/breakdowns, energy rises in choruses/drops), so section
markers can be checked by ear in Cubase.
"""
from __future__ import annotations

import uuid
import wave
from pathlib import Path

import numpy as np

from ..lyrics import ParsedSong, plan_timeline
from ..models import GenerateRequest, RemixRequest, RepaintRequest
from .base import MusicProvider, Progress, Track

SR = 44100
HIGH_ENERGY = {"Chorus", "Drop", "Post-Chorus"}
NO_DRUMS = {"Intro", "Breakdown", "Fade Out"}


def _write_wav(path: Path, stereo: np.ndarray) -> None:
    pcm = (np.clip(stereo, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def _render(duration: float, bpm: float, song: ParsedSong | None, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(duration * SR)
    out = np.zeros(n, np.float32)
    beat = 60.0 / bpm
    t = np.arange(n) / SR
    # section energy envelope
    energy = np.full(n, 0.6, np.float32)
    drums = np.ones(n, bool)
    if song and song.sections:
        for s in song.sections:
            a, b = int(s.start_s * SR), min(n, int(s.end_s * SR))
            energy[a:b] = 1.0 if s.name in HIGH_ENERGY else 0.6
            drums[a:b] = s.name not in NO_DRUMS
    # kick
    klen = int(0.25 * SR)
    kt = np.arange(klen) / SR
    kick = np.sin(2 * np.pi * (50 + 100 * np.exp(-kt * 30)) * kt) * np.exp(-kt * 12)
    for k in range(int(duration / beat) + 1):
        i = int(k * beat * SR)
        if i < n and drums[i]:
            m = min(klen, n - i)
            out[i:i + m] += 0.8 * kick[:m]
    # bass + pad on a minor progression
    roots = [45, 41, 48, 43]  # A F C G
    root = rng.integers(0, 4)
    bar = 4 * beat
    chord_idx = ((t // bar).astype(int) + root) % 4
    f_root = 440 * 2 ** ((np.array(roots)[chord_idx] - 69) / 12)
    phase_off = (t % beat) / beat
    bass_env = np.where(phase_off > 0.5, 1.0, 0.0) * np.exp(-((t % (beat / 2)) * 8))
    out += 0.35 * np.sin(2 * np.pi * f_root * t) * bass_env
    pad = sum(np.sin(2 * np.pi * f_root * 2 * r * t) for r in (1, 1.189, 1.498)) / 3
    out += 0.15 * pad * energy
    out *= energy
    fade = int(min(2.0, duration / 10) * SR)
    out[-fade:] *= np.linspace(1, 0, fade)
    out /= max(1e-6, np.abs(out).max()) / 0.8
    return np.stack([out, out], axis=1)


class MockProvider(MusicProvider):
    name = "mock"

    def capabilities(self) -> set[str]:
        return {"generate", "remix", "repaint", "render_instrument"}

    def generate(self, req: GenerateRequest, song: ParsedSong | None, caption: str,
                 out_dir: Path, progress: Progress) -> list[Track]:
        bpm = req.bpm or 128
        if song and song.sections and not song.sections[-1].end_s:
            plan_timeline(song, bpm, req.duration_s)
        duration = req.duration_s or (song.sections[-1].end_s if song and song.sections else 60)
        tracks = []
        for v in range(req.variations):
            progress((v + 0.5) / req.variations, f"rendering variation {v + 1}")
            path = out_dir / f"mock-{uuid.uuid4().hex[:6]}-v{v + 1}.wav"
            _write_wav(path, _render(duration, bpm, song, (req.seed or 0) + v))
            tracks.append(Track(path=str(path), duration_s=duration, bpm=bpm, key_scale="A minor",
                                seed=(req.seed or 0) + v, caption=caption or req.description,
                                lyrics=song.to_tagged_lyrics() if song else "", extra={"mock": True}))
        progress(1.0, "done")
        return tracks

    def remix(self, req: RemixRequest, out_dir: Path, progress: Progress) -> list[Track]:
        g = GenerateRequest(mode="advanced", style=req.style, duration_s=req.duration_s or 30,
                            bpm=req.bpm, variations=req.variations, seed=req.seed)
        return self.generate(g, None, req.style, out_dir, progress)

    def repaint(self, req: RepaintRequest, out_dir: Path, progress: Progress) -> list[Track]:
        g = GenerateRequest(mode="advanced", style=req.style or "repaint", duration_s=max(10, req.end_s - req.start_s),
                            variations=req.variations, seed=req.seed)
        return self.generate(g, None, req.style, out_dir, progress)

    def render_instrument(self, audio_path: str, instrument: str, style: str, bpm: float,
                          out_dir: Path, progress: Progress) -> list[Track]:
        g = GenerateRequest(mode="advanced", style=f"{instrument} {style}", duration_s=15, bpm=bpm, variations=1)
        return self.generate(g, None, g.style, out_dir, progress)

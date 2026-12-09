"""ACE-Step 1.5 through acestep.cpp (github.com/ServeurpersoCom/acestep.cpp, MIT): a native program, run once per track.

It runs compressed models, so the large one (XL, 4 billion parameters), for which ACE-Step itself asks for 12 GB of GPU
memory, fits a 4 GB card: 80 s of music in about 35 s on a GTX 1650 SUPER. Nothing stays loaded between tracks.

Installed, next to the engine's own folder: acestep.cpp/ace-synth.exe and models/*.gguf (Setup-ACEStep.ps1).
"""
from __future__ import annotations

import json
import os
import random
import re
import shutil
import subprocess
import sys
import threading
import uuid
import wave
from pathlib import Path

from ..audio import trim_end
from ..lyrics import ParsedSong
from ..models import GenerateRequest, RemixRequest, RepaintRequest
from .acestep import lyrics_language
from .base import MusicProvider, Progress, ProviderError, Track

ENDING = 3      # the model ends its music 2 to 5 s before the length asked for, and the rest is silence
CLOSE = 0.6     # a remix strength from which the source's details are kept too
PROGRAM = "ace-synth.exe" if sys.platform == "win32" else "ace-synth"


def installed() -> AceCppProvider | None:
    """The provider, if the program and the models are there."""
    here = Path(sys.executable).parent if getattr(sys, "frozen", False) else Path(__file__).parents[2]
    for root in (os.environ.get("FORGE_HOME"), here.parent):
        if root and (Path(root) / "acestep.cpp" / PROGRAM).is_file() and _music_model(Path(root) / "models"):
            return AceCppProvider([str(Path(root) / "acestep.cpp" / PROGRAM)], Path(root) / "models")
    return None


def _music_model(models: Path) -> Path | None:
    """The best turbo model there: XL if installed, the one merged with the fine-tuned model (sftturbo50) before the plain one,
    then the least compressed. Measured on 26 genres, sftturbo50 sounds better than turbo (production quality higher in 24)."""
    found = sorted(models.glob("acestep-v15-*turbo*.gguf"), key=lambda p: ("-xl-" in p.name, "sftturbo" in p.name, p.stat().st_size))
    return found[-1] if found else None


class AceCppProvider(MusicProvider):
    name = "acestep"

    def __init__(self, command: list[str], models: Path, timeout_s: float = 3600):
        self.command = command
        self.models = models
        self.timeout_s = timeout_s

    def capabilities(self) -> set[str]:
        return {"generate", "remix", "repaint", "render_instrument"}

    def health(self) -> dict:
        model = _music_model(self.models)
        out = {"ok": bool(model), "models_ready": bool(model), "model": model.stem if model else None, "llm_ready": False}
        return out if model else {**out, "error": f"No music model in {self.models}"}

    # ------------------------------------------------------------ requests

    def generate(self, req: GenerateRequest, song: ParsedSong | None, caption: str,
                 out_dir: Path, progress: Progress) -> list[Track]:
        if req.mode == "simple":
            lyrics = req.lyrics or ("[Instrumental]" if req.instrumental else "")
        elif req.instrumental and song:
            lyrics = "\n\n".join(s.tag() for s in song.sections)
        else:
            lyrics = song.to_tagged_lyrics() if song else req.lyrics
        p = {"caption": caption, "lyrics": lyrics or "[Instrumental]",
             "vocal_language": req.vocal_language or lyrics_language(lyrics or req.description),
             "duration": (req.duration_s or 120) + ENDING, "keyscale": req.key_scale or ""}
        return self._run(p, req.bpm, None, req, out_dir, progress, req.title or "track")

    def remix(self, req: RemixRequest, out_dir: Path, progress: Progress) -> list[Track]:
        # The model follows the source for the first audio_cover_strength of its 8 steps: "cover" its outline (measured, its
        # chords and words from a quarter of the steps up), "cover-nofsq" every detail (at half of them, a near copy).
        near = req.strength - CLOSE
        p = {"task_type": "cover" if near < 0 else "cover-nofsq", "caption": req.style, "lyrics": req.lyrics or "[Instrumental]",
             "vocal_language": lyrics_language(req.lyrics),
             "audio_cover_strength": round(0.25 + (1.25 * req.strength if near < 0 else 0.625 * near), 3)}
        return self._run(p, req.bpm, req.source_path, req, out_dir, progress, req.title or "remix")

    def repaint(self, req: RepaintRequest, out_dir: Path, progress: Progress) -> list[Track]:
        p = {"task_type": "repaint", "caption": req.style, "lyrics": req.lyrics or "[Instrumental]",
             "vocal_language": lyrics_language(req.lyrics),
             "repainting_start": req.start_s, "repainting_end": req.end_s}
        return self._run(p, None, req.source_path, req, out_dir, progress, "repaint")

    def render_instrument(self, audio_path: str, instrument: str, style: str, bpm: float,
                          out_dir: Path, progress: Progress) -> list[Track]:
        # A high-strength cover keeps the hummed melody and swaps the timbre.
        caption = f"solo {instrument}, {style}".strip(", ") + ", single melodic line, no vocals"
        p = {"task_type": "cover", "caption": caption, "lyrics": "[Instrumental]", "audio_cover_strength": 0.85}
        return self._run(p, bpm, audio_path, None, out_dir, progress, f"hum-{instrument}")

    # ------------------------------------------------------------ plumbing

    def _run(self, params: dict, bpm: float | None, source: str | None, req, out_dir: Path,
             progress: Progress, stem: str) -> list[Track]:
        model = _music_model(self.models)
        if not model:
            raise ProviderError(f"No music model in {self.models}. Run Setup-ACEStep.ps1.")
        if source and Path(source).suffix.lower() not in (".wav", ".mp3"):
            raise ProviderError("Only WAV and MP3 files can be remixed")
        params["caption"] = params["caption"].strip() or "A song."      # it refuses an empty one
        if bpm:
            params["bpm"] = int(round(bpm))
        count = req.variations if req else 1
        seed = req.seed if req and req.seed is not None else random.randrange(2 ** 31 - count)
        safe = "".join(c if c.isalnum() or c in "-_" else "_" for c in stem)[:40] or "track"
        tracks = []
        for i in range(count):
            def step(done, what, i=i):
                progress((i + done) / count, what + (f" ({i + 1}/{count})" if count > 1 else ""))
            # The program gets its paths in the Windows code page, where a Hebrew user name may not exist: plain ones, then.
            work = self.models.parent / "tmp" / uuid.uuid4().hex[:8]
            work.mkdir(parents=True)
            try:
                args = ["--models", str(self.models), "--request", str(work / "r.json"), "--vae-chunk", "256"]   # 4 GB cards
                if source:
                    args += ["--src-audio", str(shutil.copy(source, work / f"source{Path(source).suffix.lower()}"))]
                (work / "r.json").write_text(json.dumps({**params, "seed": seed + i, "synth_model": model.name,
                                                         "output_format": "wav16"}, ensure_ascii=False), encoding="utf-8")
                self._call(args, work, step)
                made = list(work.glob("r*.wav"))
                if not made:
                    raise ProviderError("The music model wrote no audio")
                if params.get("task_type") != "repaint":
                    trim_end(made[0])
                number = f"-{i + 1}" if count > 1 else ""
                dest = Path(shutil.move(made[0], out_dir / f"{safe}{number}-{uuid.uuid4().hex[:6]}.wav"))
            finally:
                shutil.rmtree(work, ignore_errors=True)
            with wave.open(str(dest)) as w:
                seconds = w.getnframes() / w.getframerate()
            tracks.append(Track(path=str(dest), duration_s=seconds, bpm=params.get("bpm"), key_scale=params.get("keyscale") or None,
                                seed=seed + i, caption=params["caption"], lyrics=params["lyrics"]))
        progress(1.0, "done")
        return tracks

    def _call(self, args: list[str], cwd: Path, step: Progress) -> None:
        step(0.02, "loading the model")
        # Below Cubase's priority, and without a window of its own.
        flags = (subprocess.CREATE_NO_WINDOW | subprocess.BELOW_NORMAL_PRIORITY_CLASS) if sys.platform == "win32" else 0
        p = subprocess.Popen([*self.command, *args], cwd=cwd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                             stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace", creationflags=flags)
        timer = threading.Timer(self.timeout_s, p.kill)
        timer.start()
        log = []
        try:
            for line in p.stdout:
                log.append(line.strip())
                if m := re.search(r"\[DiT\] Step (\d+)/(\d+)", line):
                    step(0.1 + 0.6 * (int(m[1]) - 1) / int(m[2]), "generating")
                elif "[VAE] Tiled decode:" in line:
                    step(0.75, "finishing the sound")
            code = p.wait()
        finally:
            timer.cancel()
            if p.poll() is None:
                p.kill()
        if code:
            errors = [x for x in log if re.search(r"FATAL|ERROR|failed|out of memory", x)] or log[-1:]
            if any(re.search(r"out of memory|failed to allocate|OOM", x, re.I) for x in errors):
                raise ProviderError("The graphics card ran out of memory. Close other programs that use it (games, video), or ask "
                                    "for a shorter track.")
            raise ProviderError(f"The music model failed: {errors[-1] if errors else f'exit code {code}'}")

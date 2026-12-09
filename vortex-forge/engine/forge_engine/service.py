"""Job orchestration: one place that the REST API, the plugin and the Copilot bridge all go through."""
from __future__ import annotations

import os
import tempfile
import threading
import time
import traceback
import uuid
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from . import master, tempo
from .audio import convert_rate
from .genres import find_genre, fit_tempo
from .hum2midi import transcribe
from .instruments import resolve_instrument
from .lyrics import natural_length, parse_lyrics, plan_timeline
from .markers import write_marker_midi
from .models import AudioRequest, GenerateRequest, Hum2MidiRequest, JobState, RemixRequest, RepaintRequest
from .prompts import arrangement, build_caption, wants_vocals
from .providers.base import MusicProvider, ProviderError, Track


KEEPS_TEMPO = 0.8      # a remix this close to the original is played at its tempo


def default_output_dir() -> Path:
    env = os.environ.get("FORGE_OUTPUT_DIR")
    base = Path(env) if env else Path.home() / "Documents" / "VortexForge"
    base.mkdir(parents=True, exist_ok=True)
    return base


def make_provider(name: str | None = None) -> MusicProvider:
    name = (name or os.environ.get("FORGE_PROVIDER", "acestep")).lower()
    if name == "mock":
        from .providers.mock import MockProvider
        return MockProvider()
    if name == "acestep":
        from .providers import acestep_cpp
        if native := acestep_cpp.installed():
            return native
    if name in ("acestep", "acestep-api"):
        from .providers.acestep import AceStepProvider
        return AceStepProvider(base_url=os.environ.get("ACESTEP_URL", "http://127.0.0.1:8001"),
                               api_key=os.environ.get("ACESTEP_API_KEY") or None)
    raise ValueError(f"Unknown provider '{name}' (use 'acestep', 'acestep-api' or 'mock')")


def _tracks(tracks: list[Track], req: AudioRequest, genre=None) -> list[dict]:
    if req.finish and genre:
        for t in tracks:
            master.finish_file(t.path, genre)
    if req.sample_rate:
        for t in tracks:
            convert_rate(t.path, req.sample_rate)
    return [t.to_dict() for t in tracks]


class ForgeService:
    def __init__(self, provider: MusicProvider, output_dir: Path | None = None):
        self.provider = provider
        self.output_dir = output_dir or default_output_dir()
        self.jobs: dict[str, JobState] = {}
        self._lock = threading.Lock()
        # One GPU job at a time; queued jobs wait their turn.
        self._gpu = ThreadPoolExecutor(max_workers=1, thread_name_prefix="forge-gpu")

    # ------------------------------------------------------------ jobs

    def _new_job(self, kind: str, request: dict) -> JobState:
        job = JobState(id=uuid.uuid4().hex[:12], kind=kind, status="queued", request=request, created_at=time.time())
        with self._lock:
            self.jobs[job.id] = job
        return job

    def _update(self, job_id: str, **kw) -> None:
        with self._lock:
            job = self.jobs[job_id]
            self.jobs[job_id] = job.model_copy(update=kw)

    def get(self, job_id: str) -> JobState | None:
        return self.jobs.get(job_id)

    def list(self, limit: int = 50) -> list[JobState]:
        return sorted(self.jobs.values(), key=lambda j: j.created_at, reverse=True)[:limit]

    def _spawn(self, job: JobState, fn) -> None:
        def run():
            self._update(job.id, status="running", message="starting")
            try:
                result = fn(lambda p, m="": self._update(job.id, progress=round(p, 3), message=m))
                self._update(job.id, status="done", progress=1.0, message="done", result=result, finished_at=time.time())
            except (ProviderError, ValueError, FileNotFoundError) as e:
                self._update(job.id, status="error", error=str(e), finished_at=time.time())
            except Exception as e:  # noqa: BLE001 - surface unexpected failures to the client
                traceback.print_exc()
                self._update(job.id, status="error", error=f"{e.__class__.__name__}: {e}", finished_at=time.time())
        self._gpu.submit(run)

    def _job_dir(self, job: JobState) -> Path:
        d = self.output_dir / time.strftime("%Y-%m-%d") / f"{job.kind}-{job.id}"
        d.mkdir(parents=True, exist_ok=True)
        return d

    # ------------------------------------------------------------ operations

    def generate(self, req: GenerateRequest) -> JobState:
        job = self._new_job("generate", req.model_dump())

        def work(progress):
            out = self._job_dir(job)
            song = parse_lyrics(req.lyrics) if req.mode == "advanced" and req.lyrics.strip() else None
            text = req.style if req.mode == "advanced" else req.description
            genre = find_genre(text)
            bpm = req.bpm or fit_tempo(genre, req.project_bpm)
            if req.mode == "advanced":
                vocals = bool(song and not song.instrumental)
            else:
                # Nobody wrote lyrics: some genres have none anyway.
                vocals = wants_vocals(text) or not genre or genre.sung
            vocals = vocals and not req.instrumental
            caption = build_caption(text, vocals, req.vocal_gender)
            effective = req.model_copy(update={"bpm": bpm, "instrumental": not vocals})
            if genre and not song:
                # No lyrics: the genre's own arrangement. Measured, it helps the model as much as the caption does.
                effective.lyrics = arrangement(genre, vocals)
            if song and song.sections:
                effective.duration_s = req.duration_s or natural_length(song, bpm or 120)
                plan_timeline(song, bpm or 120, effective.duration_s)
            tracks = self.provider.generate(effective, song, caption, out, progress)
            result: dict = {"tracks": _tracks(tracks, req, genre), "caption": caption, "output_dir": str(out),
                            "genre": genre.name if genre else None}
            if song and song.sections:
                # Re-plan on the tempo/length the model actually produced.
                real_bpm = tracks[0].bpm or bpm or 120
                plan_timeline(song, real_bpm, tracks[0].duration_s or req.duration_s)
                result["structure"] = song.to_dict()
                result["markers_midi"] = str(write_marker_midi(song, out / "markers.mid", real_bpm))
            return result

        self._spawn(job, work)
        return job

    def remix(self, req: RemixRequest) -> JobState:
        if not Path(req.source_path).is_file():
            raise FileNotFoundError(f"Source audio not found: {req.source_path}")
        job = self._new_job("remix", req.model_dump())
        song = parse_lyrics(req.lyrics)
        caption = build_caption(req.style, not song.instrumental)
        effective = req.model_copy(update={"style": caption, "lyrics": song.to_tagged_lyrics()})

        def work(progress):
            with tempfile.TemporaryDirectory(prefix="forge-") as tmp:
                progress(0.01, "listening to the original")
                # A genre is hardly itself at another's tempo, so the original is brought to the new one's.
                genre = find_genre(req.style)
                bpm = req.bpm or (genre and tempo.estimate(req.source_path))
                ratio = 1.0
                if bpm and not req.keep_tempo and req.strength < KEEPS_TEMPO:
                    ratio, effective.bpm = tempo.suit(genre, bpm)
                if ratio != 1.0 and tempo.stretch_file(req.source_path, Path(tmp) / "source.wav", ratio):
                    effective.source_path = str(Path(tmp) / "source.wav")
                tracks = self.provider.remix(effective, self._job_dir(job), progress)
            return {"tracks": _tracks(tracks, req, genre), "caption": caption, "genre": genre.name if genre else None,
                    "tempo_ratio": round(ratio, 3)}

        self._spawn(job, work)
        return job

    def repaint(self, req: RepaintRequest) -> JobState:
        if not Path(req.source_path).is_file():
            raise FileNotFoundError(f"Source audio not found: {req.source_path}")
        if req.end_s <= req.start_s:
            raise ValueError("end_s must be after start_s")
        job = self._new_job("repaint", req.model_dump())
        self._spawn(job, lambda progress: {
            "tracks": _tracks(self.provider.repaint(req, self._job_dir(job), progress), req)})
        return job

    def hum2midi(self, req: Hum2MidiRequest) -> JobState:
        """MIDI transcription is fast and CPU-only, so it runs immediately; the
        optional AI audio render is queued behind other GPU jobs."""
        if not Path(req.audio_path).is_file():
            raise FileNotFoundError(f"Recording not found: {req.audio_path}")
        job = self._new_job("hum2midi", req.model_dump())
        out = self._job_dir(job)
        try:
            canonical = resolve_instrument(req.instrument)[0].replace(" ", "_")
            res = transcribe(req.audio_path, out / f"{Path(req.audio_path).stem}-{canonical}.mid",
                             instrument=req.instrument, bpm=req.bpm, quantize_grid=req.quantize_grid,
                             snap_key=req.snap_key, start_beat=req.start_beat, sample_rate=req.sample_rate)
        except Exception as e:  # noqa: BLE001
            self._update(job.id, status="error", error=str(e), finished_at=time.time())
            return self.get(job.id)
        result = res.to_dict()
        if not res.notes:
            result["warning"] = "No melody heard. Turn on Monitor on the track, check its input, and hum closer to the mic."
        if not req.render_audio or not res.notes:
            self._update(job.id, status="done", progress=1.0, result=result, finished_at=time.time())
            return self.get(job.id)

        def work(progress):
            tracks = self.provider.render_instrument(req.audio_path, res.instrument, req.render_style,
                                                     req.bpm, out, progress)
            return {**result, "tracks": _tracks(tracks, req)}

        self._update(job.id, result=result, message="MIDI ready, rendering audio")
        self._spawn(job, work)
        return job

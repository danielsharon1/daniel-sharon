"""Local REST API used by the Cubase plugin and the Copilot bridge.

Binds to 127.0.0.1 only: nothing on the network can reach it.
Run:  python -m forge_engine.server   (env: FORGE_PROVIDER=acestep|mock, FORGE_PORT=7865)
"""
from __future__ import annotations

import os
import shutil
import time
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse

from . import __version__
from .genres import GENRES, family_name, find_genre, fit_tempo
from .lyrics import lyric_template, parse_lyrics, plan_timeline
from .models import GenerateRequest, Hum2MidiRequest, JobState, RemixRequest, RepaintRequest
from .service import ForgeService, make_provider


def create_app(service: ForgeService | None = None) -> FastAPI:
    svc = service or ForgeService(make_provider())
    app = FastAPI(title="Vortex Forge Engine", version=__version__)
    app.state.service = svc

    def _job_or_404(job_id: str) -> JobState:
        job = svc.get(job_id)
        if not job:
            raise HTTPException(404, f"No job {job_id}")
        return job

    def _guard(fn, *a):
        try:
            return fn(*a)
        except FileNotFoundError as e:
            raise HTTPException(404, str(e)) from e
        except ValueError as e:
            raise HTTPException(400, str(e)) from e

    @app.get("/health")
    def health():
        return {"ok": True, "version": __version__, "provider": svc.provider.name,
                "capabilities": sorted(svc.provider.capabilities()), "provider_health": svc.provider.health(),
                "output_dir": str(svc.output_dir)}

    @app.get("/v1/presets")
    def presets():
        return {"genres": [{"name": g.name, "family": family_name(g), "bpm": g.bpm[2], "caption": g.caption}
                           for g in GENRES.values()],
                "lyric_templates": {"song": lyric_template("song"), "edm": lyric_template("edm")}}

    @app.post("/v1/genre")
    def genre(body: dict):
        """The genre a description would be taken for, and the tempo it would get."""
        g = find_genre(body.get("text", ""))
        if not g:
            return {}
        return {"name": g.name, "bpm_range": g.bpm[:2], "bpm": fit_tempo(g, body.get("project_bpm"))}

    @app.post("/v1/lyrics/parse")
    def lyrics_parse(body: dict):
        song = parse_lyrics(body.get("lyrics", ""))
        if body.get("bpm"):
            plan_timeline(song, float(body["bpm"]), body.get("duration_s"))
        return song.to_dict()

    @app.post("/v1/generate", response_model=JobState)
    def generate(req: GenerateRequest):
        return _guard(svc.generate, req)

    @app.post("/v1/remix", response_model=JobState)
    def remix(req: RemixRequest):
        return _guard(svc.remix, req)

    @app.post("/v1/repaint", response_model=JobState)
    def repaint(req: RepaintRequest):
        return _guard(svc.repaint, req)

    @app.post("/v1/hum2midi", response_model=JobState)
    def hum2midi(req: Hum2MidiRequest):
        return _guard(svc.hum2midi, req)

    @app.post("/v1/upload")
    async def upload(file: UploadFile = File(...), purpose: str = Form("source")):
        """For clients on another machine: store an audio file and return its local path."""
        d = svc.output_dir / "uploads"
        d.mkdir(parents=True, exist_ok=True)
        name = Path(file.filename or "upload.wav").name
        dest = d / f"{int(time.time())}-{name}"
        with dest.open("wb") as f:
            shutil.copyfileobj(file.file, f)
        return {"path": str(dest), "purpose": purpose}

    @app.get("/v1/jobs", response_model=list[JobState])
    def jobs(limit: int = 50):
        return svc.list(limit)

    @app.get("/v1/jobs/{job_id}", response_model=JobState)
    def job(job_id: str):
        return _job_or_404(job_id)

    @app.get("/v1/files")
    def file(path: str):
        p = Path(path).resolve()
        if svc.output_dir.resolve() not in p.parents:
            raise HTTPException(403, "Only files inside the output folder can be served")
        if not p.is_file():
            raise HTTPException(404, "File not found")
        return FileResponse(p)

    return app


def main() -> None:
    import uvicorn
    port = int(os.environ.get("FORGE_PORT", "7865"))
    uvicorn.run(create_app(), host="127.0.0.1", port=port, log_level="info")


if __name__ == "__main__":
    main()

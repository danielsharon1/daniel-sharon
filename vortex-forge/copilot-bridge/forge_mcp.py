"""MCP server that lets the Cubase Copilot (or any MCP client: Claude Desktop,
Claude Code) drive Vortex Forge: "make me a 2-minute dark psytrance intro",
"remix the selected track as progressive house", "turn my hum into a trumpet".

It is a thin client of the local engine REST API (http://127.0.0.1:7865), so
the plugin and the Copilot share one job queue and one output folder.

Run:   python forge_mcp.py            (stdio, for MCP clients)
Env:   FORGE_URL=http://127.0.0.1:7865
"""
from __future__ import annotations

import os
import time

import httpx

try:  # mcp >= 2
    from mcp.server.mcpserver import MCPServer as _Server
except ImportError:  # mcp 1.x
    from mcp.server.fastmcp import FastMCP as _Server

FORGE_URL = os.environ.get("FORGE_URL", "http://127.0.0.1:7865")
WAIT_S = float(os.environ.get("FORGE_WAIT_S", "240"))

mcp = _Server("vortex-forge", instructions=(
    "Vortex Forge generates music tracks, remixes audio into other genres, and turns a hummed recording into "
    "MIDI on a chosen instrument, for the user's Cubase project. Results are local files (WAV/MIDI): tell the user "
    "the paths, or import them into Cubase with your own Cubase tools. Use the project tempo when you know it."))


def _client() -> httpx.Client:
    return httpx.Client(base_url=FORGE_URL, timeout=30)


def _wait(job: dict) -> dict:
    """Wait for a job; return it finished, or still running with its id if it takes longer than WAIT_S."""
    end = time.monotonic() + WAIT_S
    with _client() as c:
        while job["status"] in ("queued", "running") and time.monotonic() < end:
            time.sleep(2)
            job = c.get(f"/v1/jobs/{job['id']}").json()
    return _summarise(job)


def _summarise(job: dict) -> dict:
    out = {"job_id": job["id"], "status": job["status"], "progress": job.get("progress")}
    if job.get("error"):
        out["error"] = job["error"]
    res = job.get("result") or {}
    if res.get("tracks"):
        out["audio_files"] = [t["path"] for t in res["tracks"]]
        out["bpm"] = res["tracks"][0].get("bpm")
        out["key"] = res["tracks"][0].get("key_scale")
    for k in ("midi_path", "markers_midi", "instrument", "key", "warning"):
        if res.get(k):
            out[k] = res[k]
    if res.get("structure"):
        out["sections"] = [{"name": s["label"], "start_s": s["start_s"], "end_s": s["end_s"]}
                           for s in res["structure"]["sections"]]
    if job["status"] in ("queued", "running"):
        out["note"] = "Still generating: call forge_job_status with this job_id."
    return out


def _post(path: str, body: dict) -> dict:
    with _client() as c:
        r = c.post(path, json={k: v for k, v in body.items() if v not in (None, "")})
    if r.status_code >= 400:
        raise RuntimeError(f"Vortex Forge refused the request ({r.status_code}): {r.text[:400]}")
    return r.json()


@mcp.tool()
def forge_status() -> dict:
    """Check that the Vortex Forge engine and its music model are running."""
    try:
        with _client() as c:
            return c.get("/health").json()
    except httpx.HTTPError as e:
        return {"ok": False, "error": f"Engine not reachable at {FORGE_URL}: {e}. Start it with `vortex-forge`."}


@mcp.tool()
def forge_generate_simple(description: str, duration_s: float | None = None, bpm: float | None = None,
                          instrumental: bool = False, variations: int = 2) -> dict:
    """Generate a track from a short description, e.g. 'uplifting psytrance with an ethereal female vocal'.
    The model writes the lyrics and arrangement itself. duration_s: 10-600 seconds."""
    return _wait(_post("/v1/generate", {"mode": "simple", "description": description, "duration_s": duration_s,
                                        "bpm": bpm, "instrumental": instrumental, "variations": variations}))


@mcp.tool()
def forge_generate_advanced(style: str, lyrics: str = "", title: str = "", duration_s: float | None = None,
                            bpm: float | None = None, key_scale: str | None = None, instrumental: bool = False,
                            vocal_gender: str | None = None, variations: int = 2) -> dict:
    """Generate a track from a style plus structured lyrics. Lyrics use section headers on their own line,
    either 'Chorus:' style or '[Chorus]' tags: Intro, Verse, Pre-Chorus, Chorus, Bridge, Build, Drop,
    Breakdown, Instrumental, Outro (Hebrew names such as פזמון/בית work too). An empty section is instrumental.
    Returns audio files plus the section timeline and a markers MIDI file for Cubase."""
    return _wait(_post("/v1/generate", {"mode": "advanced", "style": style, "lyrics": lyrics, "title": title,
                                        "duration_s": duration_s, "bpm": bpm, "key_scale": key_scale,
                                        "instrumental": instrumental, "vocal_gender": vocal_gender,
                                        "variations": variations}))


@mcp.tool()
def forge_remix(source_path: str, style: str, strength: float = 0.6, duration_s: float | None = None,
                bpm: float | None = None, lyrics: str = "", variations: int = 2, keep_tempo: bool = False) -> dict:
    """Remix an existing audio file (absolute path, e.g. a bounced Cubase track) into another style.
    strength 0-1: how much of the original survives (0.3 = loose reinterpretation, 0.8 = close).
    bpm: the original's tempo. The remix is played at a tempo of its new genre unless keep_tempo is true."""
    return _wait(_post("/v1/remix", {"source_path": source_path, "style": style, "strength": strength,
                                     "duration_s": duration_s, "bpm": bpm, "lyrics": lyrics, "variations": variations,
                                     "keep_tempo": keep_tempo}))


@mcp.tool()
def forge_replace_section(source_path: str, start_s: float, end_s: float, style: str = "", lyrics: str = "") -> dict:
    """Regenerate only the part of a track between start_s and end_s, keeping the rest."""
    return _wait(_post("/v1/repaint", {"source_path": source_path, "start_s": start_s, "end_s": end_s,
                                       "style": style, "lyrics": lyrics}))


@mcp.tool()
def forge_hum_to_instrument(audio_path: str, instrument: str, bpm: float = 120, quantize: bool = True,
                            render_audio: bool = False) -> dict:
    """Turn a recorded hum/whistle/sung melody (WAV path) into MIDI played by `instrument`
    (e.g. 'trumpet', 'violin', 'חצוצרה'). The MIDI goes on an instrument track in Cubase.
    render_audio=True also asks the music model for an audio performance on that instrument."""
    return _wait(_post("/v1/hum2midi", {"audio_path": audio_path, "instrument": instrument, "bpm": bpm,
                                        "quantize_grid": 0.25 if quantize else None, "render_audio": render_audio}))


@mcp.tool()
def forge_job_status(job_id: str) -> dict:
    """Read a running or finished Vortex Forge job."""
    with _client() as c:
        r = c.get(f"/v1/jobs/{job_id}")
    if r.status_code == 404:
        return {"error": f"No job {job_id}"}
    return _summarise(r.json())


if __name__ == "__main__":
    mcp.run()

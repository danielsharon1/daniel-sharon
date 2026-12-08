"""ACE-Step 1.5 provider (open-source, MIT code, runs locally on the user's GPU).

Talks to ACE-Step's own REST server (`uv run acestep-api`, default
http://127.0.0.1:8001), documented in ACE-Step-1.5/docs/en/API.md:

  POST /release_task   -> {"data": {"task_id": ...}}
  POST /query_result   {"task_id_list": [...]} -> status 0 running, 1 done, 2 failed;
                       `result` is a JSON string: [{"file": "/v1/audio?path=...", "metas": {...}, ...}]
  GET  /v1/audio?path= -> the audio bytes
"""
from __future__ import annotations

import json
import re
import time
import uuid
from pathlib import Path
from urllib.parse import unquote

import httpx

from ..lyrics import ParsedSong
from ..models import GenerateRequest, RemixRequest, RepaintRequest
from .base import MusicProvider, Progress, ProviderError, Track


def lyrics_language(text: str) -> str:
    """ACE-Step takes lyrics for English unless told otherwise."""
    return "he" if re.search("[א-ת]", text) else "en"


class AceStepProvider(MusicProvider):
    name = "acestep"

    def __init__(self, base_url: str = "http://127.0.0.1:8001", api_key: str | None = None,
                 timeout_s: float = 900, poll_s: float = 1.0, audio_format: str = "wav",
                 client: httpx.Client | None = None):
        self.base_url = base_url.rstrip("/")
        self.timeout_s = timeout_s
        self.poll_s = poll_s
        self.audio_format = audio_format
        headers = {"Authorization": f"Bearer {api_key}"} if api_key else {}
        self.client = client or httpx.Client(base_url=self.base_url, headers=headers, timeout=60)

    def capabilities(self) -> set[str]:
        return {"generate", "remix", "repaint", "render_instrument"}

    def health(self) -> dict:
        try:
            r = self.client.get("/health")
            out = {"ok": r.status_code == 200, "url": self.base_url}
            try:
                data = (r.json() or {}).get("data") or {}
            except ValueError:
                data = {}
            if "models_initialized" in data:
                # The server answers /health while it is still downloading/loading models.
                out["models_ready"] = bool(data.get("models_initialized"))
                out["model"] = data.get("loaded_model")
            if "llm_initialized" in data:
                # False = DiT-only (<= 6 GB VRAM): no lyric writing in Simple mode.
                out["llm_ready"] = bool(data.get("llm_initialized"))
            return out
        except httpx.HTTPError as e:
            return {"ok": False, "url": self.base_url,
                    "error": f"ACE-Step server not reachable ({e.__class__.__name__}). Run 'Start Vortex Forge' from the Start menu."}

    def _has_llm(self) -> bool:
        """Whether the server's 5Hz language model is loaded.

        ACE-Step leaves it out on GPUs with <= 6 GB VRAM, and then fails any request that
        needs it (`thinking`, `sample_mode`). Only an explicit `llm_initialized: false` counts:
        if /health can't be read, the request itself reports the problem.
        """
        return self.health().get("llm_ready", True)

    # ------------------------------------------------------------ requests

    def _common(self, variations: int, seed: int | None, duration: float | None, bpm: float | None,
                has_llm: bool) -> dict:
        p: dict = {"batch_size": variations, "audio_format": self.audio_format}
        if not has_llm:
            # The cot flags default to true on the server and would also ask for the LM.
            p.update(thinking=False, use_cot_caption=False, use_cot_language=False)
        if seed is not None:
            p.update(use_random_seed=False, seed=seed)
        if duration:
            p["audio_duration"] = duration
        if bpm:
            p["bpm"] = int(round(bpm))
        return p

    def generate(self, req: GenerateRequest, song: ParsedSong | None, caption: str,
                 out_dir: Path, progress: Progress) -> list[Track]:
        has_llm = self._has_llm()
        p = self._common(req.variations, req.seed, req.duration_s, req.bpm, has_llm)
        p["vocal_language"] = req.vocal_language or lyrics_language(song.to_tagged_lyrics() if song else req.description)
        if req.mode == "simple" and not has_llm:
            # Lyrics can't be invented without the LM; singing words needs Advanced mode.
            p.update(prompt=caption, lyrics=req.lyrics or ("[Instrumental]" if req.instrumental else ""))
            if req.key_scale:
                p["key_scale"] = req.key_scale
        elif req.mode == "simple":
            # ACE-Step's LM writes the caption + lyrics from a short description,
            # the same idea as Suno's Simple mode.
            query = req.description + (", instrumental, no vocals" if req.instrumental else "")
            p.update(sample_mode=True, sample_query=query, thinking=True)
        else:
            lyrics = song.to_tagged_lyrics() if song else req.lyrics
            if req.instrumental and song:
                lyrics = "\n\n".join(s.tag() for s in song.sections)
            p.update(prompt=caption, lyrics=lyrics or "[Instrumental]", thinking=has_llm)
            if req.key_scale:
                p["key_scale"] = req.key_scale
        return self._run(p, None, out_dir, progress, req.title or "track", one_at_a_time=not has_llm)

    def remix(self, req: RemixRequest, out_dir: Path, progress: Progress) -> list[Track]:
        has_llm = self._has_llm()
        p = self._common(req.variations, req.seed, req.duration_s, req.bpm, has_llm)
        # Measured, in the model's 8 steps: it follows the source for the first cover_strength of them, and starts from
        # the source's own sound by noise_strength. (.4, 0) is the new style and hardly the source, (.5, 0) also keeps its
        # rhythm, (1, .06) its rhythm and harmony, from (1, .17) the old style is back, and (1, .5) is a near copy.
        p.update(task_type="cover", prompt=req.style, audio_cover_strength=round(0.4 + 0.6 * req.strength, 2),
                 cover_noise_strength=round(0.5 * req.strength ** 4, 3),
                 lyrics=req.lyrics or "[Instrumental]", vocal_language=lyrics_language(req.lyrics))
        return self._run(p, {"src_audio": req.source_path}, out_dir, progress, req.title or "remix",
                         one_at_a_time=not has_llm)

    def repaint(self, req: RepaintRequest, out_dir: Path, progress: Progress) -> list[Track]:
        has_llm = self._has_llm()
        p = self._common(req.variations, req.seed, None, None, has_llm)
        p.update(task_type="repaint", prompt=req.style, lyrics=req.lyrics,
                 vocal_language=lyrics_language(req.lyrics),
                 repainting_start=req.start_s, repainting_end=req.end_s, chunk_mask_mode="explicit")
        return self._run(p, {"src_audio": req.source_path}, out_dir, progress, "repaint",
                         one_at_a_time=not has_llm)

    def render_instrument(self, audio_path: str, instrument: str, style: str, bpm: float,
                          out_dir: Path, progress: Progress) -> list[Track]:
        # A high-strength cover keeps the hummed melody and swaps the timbre.
        caption = f"solo {instrument}, {style}".strip(", ") + ", single melodic line, no vocals"
        p = self._common(1, None, None, bpm, self._has_llm())
        p.update(task_type="cover", prompt=caption, audio_cover_strength=0.85, lyrics="[Instrumental]")
        return self._run(p, {"src_audio": audio_path}, out_dir, progress, f"hum-{instrument}")

    # ------------------------------------------------------------ plumbing

    def _submit(self, params: dict, files: dict[str, str] | None) -> str:
        try:
            if files:
                handles = {k: open(v, "rb") for k, v in files.items()}
                try:
                    data = {k: (json.dumps(v) if isinstance(v, (dict, list)) else str(v).lower() if isinstance(v, bool) else str(v))
                            for k, v in params.items()}
                    r = self.client.post("/release_task", data=data,
                                         files={k: (Path(files[k]).name, h) for k, h in handles.items()})
                finally:
                    for h in handles.values():
                        h.close()
            else:
                r = self.client.post("/release_task", json=params)
        except httpx.HTTPError as e:
            raise ProviderError(f"Cannot reach ACE-Step at {self.base_url}: {e}") from e
        if r.status_code == 429:
            raise ProviderError("ACE-Step queue is full, try again shortly")
        if r.status_code >= 400:
            raise ProviderError(f"ACE-Step rejected the request ({r.status_code}): {r.text[:300]}")
        body = r.json()
        task_id = (body.get("data") or {}).get("task_id")
        if not task_id:
            raise ProviderError(f"ACE-Step returned no task_id: {body}")
        return task_id

    def _poll(self, task_id: str, progress: Progress) -> list[dict]:
        start = time.monotonic()
        while time.monotonic() - start < self.timeout_s:
            r = self.client.post("/query_result", json={"task_id_list": [task_id]})
            r.raise_for_status()
            entries = (r.json() or {}).get("data") or []
            entry = next((e for e in entries if e.get("task_id") == task_id), None)
            server_progress, stage = None, "generating"
            if entry:
                status = entry.get("status")
                items = _parse_result(entry.get("result"))
                if status in (1, "1", "succeeded", "success", "done"):
                    return items
                if status in (2, "2", "failed", "error"):
                    err = next((i.get("error") for i in items if isinstance(i, dict) and i.get("error")), None)
                    raise ProviderError(f"ACE-Step generation failed: {err or entry.get('result') or entry}")
                first = items[0] if items and isinstance(items[0], dict) else {}
                server_progress = _num(first.get("progress"))
                stage = first.get("stage") or stage
            if server_progress is not None:
                progress(0.1 + 0.8 * max(0.0, min(1.0, server_progress)), stage)
            else:
                elapsed = time.monotonic() - start
                progress(min(0.9, 0.1 + elapsed / 60), stage)
            time.sleep(self.poll_s)
        raise ProviderError(f"ACE-Step did not finish within {self.timeout_s:.0f}s")

    def _run(self, params: dict, files: dict[str, str] | None, out_dir: Path,
             progress: Progress, stem: str, one_at_a_time: bool = False) -> list[Track]:
        count = int(params.get("batch_size") or 1)
        if not one_at_a_time or count <= 1:
            return self._run_task(params, files, out_dir, progress, stem)
        # The GPUs that can't hold the LM can't hold a batch of 2 either: the server would
        # run out of memory or quietly return a single version.
        tracks: list[Track] = []
        for i in range(count):
            p = {**params, "batch_size": 1}
            if "seed" in p:
                p["seed"] += i
            tracks += self._run_task(p, files, out_dir,
                                     lambda f, stage, i=i: progress((i + f) / count, f"{stage} ({i + 1}/{count})"),
                                     f"{stem}-{i + 1}")
        progress(1.0, "done")
        return tracks

    def _run_task(self, params: dict, files: dict[str, str] | None, out_dir: Path,
                  progress: Progress, stem: str) -> list[Track]:
        progress(0.05, "submitting")
        task_id = self._submit(params, files)
        items = self._poll(task_id, progress)
        progress(0.92, "downloading")
        tracks: list[Track] = []
        safe = "".join(c if c.isalnum() or c in "-_" else "_" for c in stem)[:40] or "track"
        for i, item in enumerate(items):
            file_ref = item.get("file") or ""
            if not file_ref:
                continue
            url = file_ref if file_ref.startswith(("/", "http://", "https://")) else f"/{file_ref}"
            r = self.client.get(url)
            if r.status_code >= 400:
                raise ProviderError(f"Could not download result audio ({r.status_code})")
            ext = Path(unquote(file_ref.split("path=")[-1])).suffix or f".{self.audio_format}"
            dest = out_dir / f"{safe}-{uuid.uuid4().hex[:6]}-v{i + 1}{ext}"
            dest.write_bytes(r.content)
            # "N/A": what the server didn't work out (it has no LM to name the key and genre)
            metas = {k: v for k, v in (item.get("metas") or {}).items() if v != "N/A"}
            tracks.append(Track(
                path=str(dest), duration_s=_num(metas.get("duration")), bpm=_num(metas.get("bpm")),
                key_scale=metas.get("keyscale") or metas.get("key_scale"),
                seed=_pick_seed(item.get("seed_value"), i),
                caption=item.get("prompt", ""), lyrics=item.get("lyrics", ""),
                extra={"task_id": task_id, "genres": metas.get("genres")},
            ))
        if not tracks:
            raise ProviderError("ACE-Step finished but returned no audio files")
        progress(1.0, "done")
        return tracks


def _parse_result(result) -> list:
    """`result` is a JSON-encoded list in ACE-Step's /query_result (also while running)."""
    if isinstance(result, str):
        try:
            result = json.loads(result)
        except ValueError:
            return []
    if not result:
        return []
    return result if isinstance(result, list) else [result]


def _num(v):
    try:
        return float(v) if v not in (None, "") else None
    except (TypeError, ValueError):
        return None


def _pick_seed(seed_value, index: int):
    seeds = [x.strip() for x in str(seed_value or "").split(",") if x.strip()]
    if not seeds:
        return None
    return seeds[index] if index < len(seeds) else seeds[0]

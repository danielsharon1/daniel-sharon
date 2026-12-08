"""End-to-end through the REST API with the mock provider, and the ACE-Step
client against a fake server that follows ACE-Step's documented protocol."""
import json
import re
import time
import wave

import httpx
import mido
import numpy as np
from fastapi.testclient import TestClient
from scipy.io import wavfile

from forge_engine.audio import convert_rate
from forge_engine.models import GenerateRequest, RemixRequest
from forge_engine.providers.acestep import AceStepProvider
from forge_engine.providers.mock import MockProvider
from forge_engine.server import create_app
from forge_engine.service import ForgeService

from .test_hum2midi import synth_hum


def wait(client, job_id, timeout=30):
    end = time.time() + timeout
    while time.time() < end:
        j = client.get(f"/v1/jobs/{job_id}").json()
        if j["status"] in ("done", "error"):
            return j
        time.sleep(0.05)
    raise AssertionError("job did not finish")


def make_client(tmp_path, provider=None):
    out = tmp_path / "out"
    out.mkdir(exist_ok=True)
    return TestClient(create_app(ForgeService(provider or MockProvider(), out)))


def test_health_and_presets(tmp_path):
    c = make_client(tmp_path)
    h = c.get("/health").json()
    assert h["ok"] and h["provider"] == "mock" and "remix" in h["capabilities"]
    assert any(g["name"] == "Psytrance" and g["family"] == "Psytrance" for g in c.get("/v1/presets").json()["genres"])
    assert c.post("/v1/genre", json={"text": "drill", "project_bpm": 120}).json() == {
        "name": "Drill", "bpm_range": [138, 150], "bpm": 142}
    assert c.post("/v1/genre", json={"text": "something nice"}).json() == {}


def test_simple_generation(tmp_path):
    c = make_client(tmp_path)
    job = c.post("/v1/generate", json={"mode": "simple", "description": "psytrance", "duration_s": 12}).json()
    j = wait(c, job["id"])
    assert j["status"] == "done", j
    tracks = j["result"]["tracks"]
    assert len(tracks) == 2
    with wave.open(tracks[0]["path"]) as w:
        assert abs(w.getnframes() / w.getframerate() - 12) < 0.01
    assert tracks[0]["bpm"] == 145    # psytrance's usual tempo
    assert j["result"]["genre"] == "Psytrance" and "rolling" in j["result"]["caption"]


def test_audio_at_the_project_sample_rate(tmp_path):
    c = make_client(tmp_path)   # the mock writes 44.1 kHz
    job = c.post("/v1/generate", json={"mode": "simple", "description": "psytrance", "duration_s": 10,
                                       "variations": 1, "sample_rate": 48000}).json()
    j = wait(c, job["id"])
    assert j["status"] == "done", j
    with wave.open(j["result"]["tracks"][0]["path"]) as w:
        assert w.getframerate() == 48000 and abs(w.getnframes() / 48000 - 10) < 0.01


def test_convert_rate_keeps_pitch_length_and_format(tmp_path):
    # what ACE-Step writes: 48 kHz stereo float
    t = np.arange(2 * 48000) / 48000
    tone = np.stack([np.sin(2 * np.pi * 1000 * t), np.sin(2 * np.pi * 500 * t)], axis=1).astype(np.float32) * 0.5
    path = tmp_path / "a.wav"
    wavfile.write(path, 48000, tone)
    assert convert_rate(path, 44100)
    rate, data = wavfile.read(path)
    assert rate == 44100 and data.shape == (88200, 2) and data.dtype == np.float32
    for ch, hz in ((0, 1000), (1, 500)):
        assert abs(np.argmax(np.abs(np.fft.rfft(data[:, ch]))) / 2 - hz) < 1
    assert abs(np.abs(data[4410:-4410]).max() - 0.5) < 0.01
    assert not convert_rate(path, 44100)                    # already there
    (tmp_path / "b.wav").write_bytes(b"not audio")
    assert not convert_rate(tmp_path / "b.wav", 44100)      # left as it is


def test_advanced_generation_writes_structure_and_markers(tmp_path):
    c = make_client(tmp_path)
    lyrics = "Intro:\n\nVerse:\nline one\nline two\n\nChorus:\nhook\n\nOutro:"
    job = c.post("/v1/generate", json={"mode": "advanced", "style": "melodic techno", "lyrics": lyrics,
                                       "duration_s": 60, "bpm": 120, "variations": 1}).json()
    j = wait(c, job["id"])
    assert j["status"] == "done", j
    st = j["result"]["structure"]
    assert [s["label"] for s in st["sections"]] == ["Intro", "Verse", "Chorus", "Outro"]
    assert "melodic techno" in j["result"]["caption"]
    mid = mido.MidiFile(j["result"]["markers_midi"])
    markers = [m.text for tr in mid.tracks for m in tr if m.type == "marker"]
    assert markers == ["Intro", "Verse", "Chorus", "Outro"]


def test_validation_errors(tmp_path):
    c = make_client(tmp_path)
    assert c.post("/v1/generate", json={"mode": "simple", "description": ""}).status_code == 422
    assert c.post("/v1/remix", json={"source_path": "/nope.wav", "style": "x"}).status_code == 404
    assert c.get("/v1/jobs/unknown").status_code == 404


def test_hum2midi_endpoint(tmp_path):
    c = make_client(tmp_path)
    src = synth_hum(tmp_path / "hum.wav")
    job = c.post("/v1/hum2midi", json={"audio_path": str(src), "instrument": "חצוצרה", "bpm": 100}).json()
    assert job["status"] == "done"
    assert job["result"]["instrument"] == "trumpet"
    assert len(job["result"]["notes"]) == 9
    # served back through the file endpoint, and nothing outside the output dir is
    assert c.get("/v1/files", params={"path": job["result"]["midi_path"]}).status_code == 200
    assert c.get("/v1/files", params={"path": str(src)}).status_code == 403


def test_hum2midi_with_audio_render(tmp_path):
    c = make_client(tmp_path)
    src = synth_hum(tmp_path / "hum.wav")
    job = c.post("/v1/hum2midi", json={"audio_path": str(src), "instrument": "trumpet", "bpm": 100,
                                       "render_audio": True}).json()
    j = wait(c, job["id"])
    assert j["status"] == "done" and j["result"]["tracks"] and j["result"]["notes"]


def test_hum2midi_of_silence_warns_and_renders_nothing(tmp_path):
    """Recording on a track without Monitor gives a silent file."""
    c = make_client(tmp_path)
    wavfile.write(tmp_path / "hum.wav", 44100, np.zeros((44100, 2), dtype=np.int16))
    job = c.post("/v1/hum2midi", json={"audio_path": str(tmp_path / "hum.wav"), "render_audio": True}).json()
    assert job["status"] == "done" and "Monitor" in job["result"]["warning"]
    assert not job["result"]["notes"] and "tracks" not in job["result"]


def test_remix_with_mock(tmp_path):
    c = make_client(tmp_path)
    src = synth_hum(tmp_path / "song.wav")
    j = wait(c, c.post("/v1/remix", json={"source_path": str(src), "style": "progressive house",
                                          "duration_s": 15}).json()["id"])
    assert j["status"] == "done" and len(j["result"]["tracks"]) == 2


# ---------------------------------------------------------------- ACE-Step protocol

class FakeAceStep:
    """Implements the subset of ACE-Step 1.5's REST API that the provider uses.

    Response shapes follow ACE-Step-1.5's source (acestep/api/http/query_result_service.py,
    model_service_routes.py): every body is wrapped as {"data", "code", "error", ...}, and
    `result` is always a JSON string, also while running (with progress/stage) and on failure.
    """

    def __init__(self, polls_before_done=2, fail=False, llm=True):
        self.llm = llm      # False = a <= 6 GB GPU, where ACE-Step runs without its language model
        self.requests = []
        self.polls = 0
        self.polls_before_done = polls_before_done
        self.fail = fail

    def __call__(self, request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if path == "/health":
            return httpx.Response(200, json={"data": {"status": "ok", "service": "ACE-Step API",
                                                      "models_initialized": True, "llm_initialized": self.llm,
                                                      "loaded_model": "acestep-v15-turbo"},
                                             "code": 200, "error": None})
        if path == "/release_task":
            ctype = request.headers.get("content-type", "")
            body = json.loads(request.content) if ctype.startswith("application/json") else {"_multipart": ctype, "_body": request.content}
            self.requests.append(body)
            return httpx.Response(200, json={"data": {"task_id": "t1", "status": "queued", "queue_position": 1},
                                             "code": 200, "error": None})
        if path == "/query_result":
            self.polls += 1
            if self.polls <= self.polls_before_done:
                running = [{"file": "", "status": 0, "progress": 0.5, "stage": "diffusion", "metas": {}}]
                return httpx.Response(200, json={"data": [{"task_id": "t1", "status": 0,
                                                           "result": json.dumps(running)}]})
            if self.fail:
                failed = [{"file": "", "status": 2, "progress": 0.3, "stage": "failed", "error": "CUDA out of memory"}]
                return httpx.Response(200, json={"data": [{"task_id": "t1", "status": 2, "result": json.dumps(failed)}]})
            last = self.requests[-1]
            if not self.llm and (last.get("thinking") or last.get("sample_mode") or last.get("sample_query")):
                err = [{"file": "", "status": 2, "error": "5Hz LM init failed: LLM not initialized at startup."}]
                return httpx.Response(200, json={"data": [{"task_id": "t1", "status": 2, "result": json.dumps(err)}]})
            items = [{"file": "/v1/audio?path=%2Ftmp%2Fapi_audio%2Fa1.wav", "metas": {"bpm": 140, "duration": 30,
                      "keyscale": "F# minor", "genres": "psytrance"}, "seed_value": "11,22", "prompt": "cap", "lyrics": "[Instrumental]"},
                     {"file": "/v1/audio?path=%2Ftmp%2Fapi_audio%2Fa2.wav", "metas": {"bpm": 140, "duration": 30, "keyscale": "N/A", "genres": "N/A"},
                      "seed_value": "11,22"}][:last.get("batch_size", 2)]
            return httpx.Response(200, json={"data": [{"task_id": "t1", "status": 1, "result": json.dumps(items)}]})
        if path == "/v1/audio":
            return httpx.Response(200, content=b"RIFFfake" + request.url.params["path"].encode())
        return httpx.Response(404)


def ace(fake):
    client = httpx.Client(base_url="http://ace", transport=httpx.MockTransport(fake))
    return AceStepProvider(base_url="http://ace", client=client, poll_s=0)


def test_acestep_simple_mode_request_and_download(tmp_path):
    fake = FakeAceStep()
    tracks = ace(fake).generate(GenerateRequest(description="goa trance", instrumental=True, duration_s=30),
                                None, "", tmp_path, lambda *_: None)
    req = fake.requests[0]
    assert req["sample_mode"] is True and "goa trance" in req["sample_query"] and "instrumental" in req["sample_query"]
    assert req["audio_duration"] == 30 and req["batch_size"] == 2
    assert [t.seed for t in tracks] == ["11", "22"]
    assert tracks[0].bpm == 140 and tracks[0].key_scale == "F# minor"
    assert tracks[1].key_scale is None and tracks[1].extra["genres"] is None   # "N/A" from the server
    assert tracks[0].path.endswith(".wav")
    assert open(tracks[1].path, "rb").read().endswith(b"/tmp/api_audio/a2.wav")


def test_acestep_advanced_mode_sends_tagged_lyrics(tmp_path):
    from forge_engine.lyrics import parse_lyrics
    fake = FakeAceStep(polls_before_done=0)
    song = parse_lyrics("Intro:\n\nChorus:\nhook line")
    ace(fake).generate(GenerateRequest(mode="advanced", style="techno", lyrics="x", bpm=130, key_scale="A minor"),
                       song, "techno, 130 bpm", tmp_path, lambda *_: None)
    req = fake.requests[0]
    assert req["prompt"] == "techno, 130 bpm"
    assert req["lyrics"] == "[Intro]\n\n[Chorus]\nhook line"
    assert req["bpm"] == 130 and req["key_scale"] == "A minor"
    assert "sample_mode" not in req


def test_acestep_is_told_the_language_of_the_lyrics(tmp_path):
    from forge_engine.lyrics import parse_lyrics

    def language(lyrics, **kw):
        fake = FakeAceStep(polls_before_done=0)
        ace(fake).generate(GenerateRequest(mode="advanced", style="drill", lyrics=lyrics, **kw), parse_lyrics(lyrics),
                           "drill", tmp_path, lambda *_: None)
        return fake.requests[0]["vocal_language"]

    assert language("[Verse 1]\nשקט ברחוב") == "he"
    assert language("[Verse 1]\nquiet street") == "en"
    assert language("[Verse 1]\nquiet street", vocal_language="fr") == "fr"
    src, fake = synth_hum(tmp_path / "src.wav"), FakeAceStep(polls_before_done=0)
    ace(fake).remix(RemixRequest(source_path=str(src), style="house", lyrics="שקט ברחוב"), tmp_path, lambda *_: None)
    assert b'name="vocal_language"\r\n\r\nhe' in fake.requests[0]["_body"]


def test_acestep_remix_uses_multipart_cover(tmp_path):
    fake = FakeAceStep(polls_before_done=0)
    src = synth_hum(tmp_path / "src.wav")
    for strength in (0, 0.5, 1):
        ace(fake).remix(RemixRequest(source_path=str(src), style="house", strength=strength), tmp_path, lambda *_: None)
    assert fake.requests[0]["_multipart"].startswith("multipart/form-data")
    kept = [float(re.search(rb'name="cover_noise_strength"\r\n\r\n([\d.]+)', r["_body"])[1]) for r in fake.requests]
    assert kept[0] == 0 and 0 < kept[1] < 0.1 and kept[2] == 0.5
    assert all(b"audio_cover_strength" in r["_body"] for r in fake.requests)


def test_remix_is_told_about_the_new_style_and_the_edited_lyrics(tmp_path):
    fake = FakeAceStep(polls_before_done=0)
    c = make_client(tmp_path, ace(fake))
    src = synth_hum(tmp_path / "song.wav")
    wait(c, c.post("/v1/remix", json={"source_path": str(src), "style": "reggae", "lyrics": "Chorus:\nnew line"}).json()["id"])
    body = fake.requests[0]["_body"]
    assert b"reggae. A " in body and b"[Chorus]\nnew line" in body.replace(b"\r\n", b"\n")


def test_acestep_simple_mode_without_llm_builds_the_prompt_locally(tmp_path):
    fake = FakeAceStep(polls_before_done=0, llm=False)
    p = ace(fake)
    assert p.health()["llm_ready"] is False
    tracks = p.generate(GenerateRequest(description="uplifting psytrance", instrumental=True, duration_s=30, bpm=142),
                        None, "uplifting psytrance. A bright track.", tmp_path, lambda *_: None)
    req = fake.requests[0]
    assert req["thinking"] is False and req["use_cot_caption"] is False and req["use_cot_language"] is False
    assert "sample_mode" not in req and "sample_query" not in req
    assert req["prompt"] == "uplifting psytrance. A bright track." and req["lyrics"] == "[Instrumental]"
    assert req["audio_duration"] == 30 and req["bpm"] == 142
    # two versions, generated one at a time: these GPUs can't hold a batch of 2
    assert [r["batch_size"] for r in fake.requests] == [1, 1]
    assert len({t.path for t in tracks}) == 2


def test_acestep_simple_mode_without_llm_leaves_lyrics_empty_for_vocals(tmp_path):
    fake = FakeAceStep(polls_before_done=0, llm=False)
    ace(fake).generate(GenerateRequest(description="pop ballad", variations=1), None, "pop ballad.", tmp_path, lambda *_: None)
    assert fake.requests[0]["lyrics"] == ""


def test_instrumental_drops_the_words_but_keeps_the_structure(tmp_path):
    from forge_engine.lyrics import parse_lyrics
    fake = FakeAceStep(polls_before_done=0)
    ace(fake).generate(GenerateRequest(mode="advanced", style="techno", lyrics="x", instrumental=True),
                       parse_lyrics("Intro:\n\nChorus:\nhook line"), "techno.", tmp_path, lambda *_: None)
    assert fake.requests[0]["lyrics"] == "[Intro]\n\n[Chorus]"


def test_a_request_without_lyrics_gets_the_genre_s_arrangement(tmp_path):
    fake = FakeAceStep(polls_before_done=0, llm=False)
    c = make_client(tmp_path, ace(fake))
    for text in ("psytrance", "psytrance with a female vocal", "pop"):
        wait(c, c.post("/v1/generate", json={"description": text, "variations": 1}).json()["id"])
    for r in fake.requests:
        assert r["lyrics"].startswith("[Intro") and all(s[0] + s[-1] == "[]" for s in r["lyrics"].split("\n\n"))   # no words
    assert "vocal" not in fake.requests[0]["prompt"] and "female vocal" in fake.requests[1]["prompt"]
    assert [r["bpm"] for r in fake.requests] == [145, 145, 118]


def test_acestep_advanced_mode_without_llm(tmp_path):
    from forge_engine.lyrics import parse_lyrics
    fake = FakeAceStep(polls_before_done=0, llm=False)
    seen = []
    song = parse_lyrics("Intro:\n\nChorus:\nhook line")
    ace(fake).generate(GenerateRequest(mode="advanced", style="techno", lyrics="x", seed=7), song, "techno",
                       tmp_path, lambda f, s: seen.append(f))
    assert [r["thinking"] for r in fake.requests] == [False, False]
    assert fake.requests[0]["prompt"] == "techno" and fake.requests[0]["lyrics"] == "[Intro]\n\n[Chorus]\nhook line"
    assert [r["seed"] for r in fake.requests] == [7, 8]
    assert seen == sorted(seen) and seen[-1] == 1.0


def test_acestep_remix_without_llm(tmp_path):
    fake = FakeAceStep(polls_before_done=0, llm=False)
    src = synth_hum(tmp_path / "src.wav")
    ace(fake).remix(RemixRequest(source_path=str(src), style="house", variations=1), tmp_path, lambda *_: None)
    assert b'name="thinking"\r\n\r\nfalse' in fake.requests[0]["_body"]


def test_acestep_llm_is_used_when_loaded(tmp_path):
    fake = FakeAceStep(polls_before_done=0)
    ace(fake).generate(GenerateRequest(description="goa trance"), None, "", tmp_path, lambda *_: None)
    assert len(fake.requests) == 1 and fake.requests[0]["thinking"] is True and "use_cot_caption" not in fake.requests[0]


def test_acestep_failure_is_reported(tmp_path):
    import pytest
    from forge_engine.providers.base import ProviderError
    with pytest.raises(ProviderError, match="failed: CUDA out of memory"):
        ace(FakeAceStep(polls_before_done=0, fail=True)).generate(
            GenerateRequest(description="x"), None, "", tmp_path, lambda *_: None)


def test_acestep_reports_server_progress_and_model_state(tmp_path):
    fake = FakeAceStep(polls_before_done=1)
    seen = []
    ace(fake).generate(GenerateRequest(description="x"), None, "", tmp_path, lambda f, s: seen.append((f, s)))
    assert (0.5, "diffusion") in seen
    h = ace(fake).health()
    assert h["ok"] and h["models_ready"] is True and h["model"] == "acestep-v15-turbo"


def test_acestep_downloads_absolute_file_urls(tmp_path):
    class AbsUrl(FakeAceStep):
        def __call__(self, request):
            r = super().__call__(request)
            if request.url.path == "/query_result" and self.polls > self.polls_before_done:
                body = r.json()
                items = json.loads(body["data"][0]["result"])
                for it in items:
                    it["file"] = "http://ace" + it["file"]
                body["data"][0]["result"] = json.dumps(items)
                return httpx.Response(200, json=body)
            return r
    tracks = ace(AbsUrl(polls_before_done=0)).generate(GenerateRequest(description="x"), None, "", tmp_path,
                                                       lambda *_: None)
    assert open(tracks[0].path, "rb").read().endswith(b"/tmp/api_audio/a1.wav")


def test_acestep_unreachable_health():
    p = AceStepProvider(base_url="http://127.0.0.1:9")
    h = p.health()
    assert h["ok"] is False and "Start Vortex Forge" in h["error"]

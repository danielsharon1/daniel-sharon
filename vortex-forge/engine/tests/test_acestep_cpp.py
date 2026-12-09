"""The acestep.cpp provider, against a stand-in for its program."""
import json
import sys
import wave
from pathlib import Path

import numpy as np
import pytest
from scipy.io import wavfile

from forge_engine.audio import trim_end
from forge_engine.lyrics import parse_lyrics
from forge_engine.models import GenerateRequest, RemixRequest, RepaintRequest
from forge_engine.providers import acestep_cpp
from forge_engine.providers.acestep_cpp import AceCppProvider
from forge_engine.providers.base import ProviderError
from forge_engine.service import make_provider

# Behaves as ace-synth does: the output is named after the request, and everything it says goes to stderr.
PROGRAM = '''
import json, sys, wave
from pathlib import Path
a = sys.argv[1:]
request = Path(a[a.index("--request") + 1])
r = json.loads(request.read_text(encoding="utf-8"))
with open(Path(a[a.index("--models") + 1]) / "calls.jsonl", "a", encoding="utf-8") as f:
    src = a[a.index("--src-audio") + 1] if "--src-audio" in a else None
    f.write(json.dumps({**r, "src": src, "src_bytes": Path(src).stat().st_size if src else 0}) + "\\n")
if "explode" in r["caption"]:
    print("[Load] DiT backend: CUDA0\\n[DiT] FATAL: failed to allocate compute buffer", file=sys.stderr)
    sys.exit(1)
for i in range(8):
    print(f"[DiT] Step {i + 1}/8 t=0.5", file=sys.stderr)
print("[VAE] Tiled decode: 1 tiles", file=sys.stderr)
with wave.open(str(request.with_name("r0.wav")), "wb") as w:
    w.setnchannels(2), w.setsampwidth(2), w.setframerate(48000)
    w.writeframes(bytes(4 * 48000))
'''


@pytest.fixture
def ace(tmp_path):
    models = tmp_path / "home" / "models"
    models.mkdir(parents=True)
    for name, size in {"acestep-v15-turbo-Q8_0": 9, "acestep-v15-xl-turbo-Q4_K_M": 5, "acestep-v15-xl-sftturbo50-Q4_K_M": 5, "vae-BF16": 1}.items():
        (models / f"{name}.gguf").write_bytes(bytes(size))
    (tmp_path / "program.py").write_text(PROGRAM, encoding="utf-8")
    provider = AceCppProvider([sys.executable, str(tmp_path / "program.py")], models)
    provider.calls = lambda: [json.loads(x) for x in (models / "calls.jsonl").read_text(encoding="utf-8").splitlines()]
    return provider


def test_generate_sends_the_song_and_reports_its_progress(ace, tmp_path):
    steps = []
    song = parse_lyrics("פזמון:\nשיר של אהבה")
    out = tmp_path / "דניאל"
    out.mkdir()
    req = GenerateRequest(mode="advanced", style="pop", lyrics="x", duration_s=60, bpm=118.4, seed=7, variations=2)
    tracks = ace.generate(req, song, "pop. A song.", out, lambda p, m: steps.append((round(p, 3), m)))
    assert [t.seed for t in tracks] == [7, 8] and all(Path(t.path).parent == out for t in tracks)
    assert tracks[0].duration_s == 1 and tracks[0].bpm == 118
    first, second = ace.calls()
    assert first["synth_model"] == "acestep-v15-xl-sftturbo50-Q4_K_M.gguf"  # the large one, though the other file is bigger
    assert (first["caption"], first["duration"], first["bpm"], first["vocal_language"]) == ("pop. A song.", 63, 118, "he")
    assert first["lyrics"] == "[Chorus]\nשיר של אהבה" and second["seed"] == 8
    assert steps == sorted(steps) and steps[-1] == (1.0, "done") and ("generating (2/2)" in [m for _, m in steps])
    assert not list((ace.models.parent / "tmp").iterdir())


def test_remix_and_repaint_send_the_source(ace, tmp_path):
    src = tmp_path / "שיר.wav"
    with wave.open(str(src), "wb") as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(8000)
        w.writeframes(bytes(16000))
    ace.remix(RemixRequest(source_path=str(src), style="techno", variations=1), tmp_path, lambda *_: None)
    ace.repaint(RepaintRequest(source_path=str(src), start_s=1, end_s=2, style="techno"), tmp_path, lambda *_: None)
    for strength in (0, 0.8, 1):
        ace.remix(RemixRequest(source_path=str(src), style="techno", variations=1, strength=strength), tmp_path, lambda *_: None)
    ace.remix(RemixRequest(source_path=str(src), style="", variations=1), tmp_path, lambda *_: None)
    remix, repaint, *other, unnamed = ace.calls()
    assert unnamed["caption"]
    assert [(r["task_type"], r["audio_cover_strength"]) for r in other] == [
        ("cover", 0.25), ("cover-nofsq", 0.375), ("cover-nofsq", 0.5)]
    assert remix["task_type"] == "cover" and remix["src_bytes"] == src.stat().st_size and Path(remix["src"]).name == "source.wav"
    assert (repaint["task_type"], repaint["repainting_start"], repaint["repainting_end"]) == ("repaint", 1, 2)
    with pytest.raises(ProviderError, match="WAV and MP3"):
        ace.remix(RemixRequest(source_path="x.flac", style="techno"), tmp_path, lambda *_: None)


def test_a_failure_says_why(ace, tmp_path):
    with pytest.raises(ProviderError, match="ran out of memory"):
        ace.generate(GenerateRequest(description="x"), None, "explode", tmp_path, lambda *_: None)
    assert not list((ace.models.parent / "tmp").iterdir())


def test_it_is_used_where_it_is_installed(ace, monkeypatch):
    home = ace.models.parent
    monkeypatch.delenv("FORGE_PROVIDER", raising=False)
    monkeypatch.setenv("FORGE_HOME", str(home))
    assert not isinstance(make_provider(), AceCppProvider)
    (home / "acestep.cpp").mkdir()
    (home / "acestep.cpp" / acestep_cpp.PROGRAM).touch()
    assert isinstance(make_provider(), AceCppProvider) and make_provider().health()["model"] == "acestep-v15-xl-sftturbo50-Q4_K_M"
    assert not isinstance(make_provider("acestep-api"), AceCppProvider)
    for f in home.glob("models/*turbo*"):
        f.unlink()
    assert not isinstance(make_provider(), AceCppProvider)


@pytest.mark.parametrize("channels", [1, 2])
def test_silence_at_the_end_is_cut(tmp_path, channels):
    rate, path = 8000, tmp_path / "x.wav"
    x = np.sin(np.arange(rate * 5) * 0.3) * 20000
    x[rate * 3:] *= 0.0005                      # the model's silence is a faint noise
    wavfile.write(path, rate, np.repeat(x[:, None], channels, 1).squeeze().astype(np.int16))
    trim_end(path)
    _, y = wavfile.read(path)
    assert len(y) == rate * 3 and y.ndim == channels and y.dtype == np.int16
    trim_end(path)
    assert abs(len(wavfile.read(path)[1]) - rate * 3) <= rate // 10


def test_a_silent_file_is_left_alone(tmp_path):
    path = tmp_path / "x.wav"
    wavfile.write(path, 8000, np.zeros(8000, np.int16))
    trim_end(path)
    assert len(wavfile.read(path)[1]) == 8000

"""styletest.py <tag> [adapters_dir adapter_name]: English and psytrance songs from eval/songs.py, sung by the installed
model or by a trained layer, into eval/out/<song>__<tag>__<seed>.wav for judge.py (style next to the genre's real songs,
and how much of the English lyrics Whisper hears). Same captions and seeds for every tag, so base and layer compare."""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

sys.path.insert(0, "D:/vf-build/eval")
from songs import SONGS  # noqa: E402
import hesongs  # noqa: E402,F401  (adds the Hebrew songs)

OUT = Path("D:/vf-build/eval/out")
MODELS = "C:/VortexForge/models"
SEEDS = tuple(int(x) for x in os.environ.get("VF_SEEDS", "1,2").split(","))
PSY = ("Full-on psytrance at 145 BPM, a punchy kick that is bright and deep at once, a rolling triplet bassline locked "
       "to the kick, acid synth leads, driving hi-hats, festival energy, {}")
CAPTIONS = {
    "psytrance": PSY.format("female vocal"),
    "he-psy": PSY.format("male vocal, Hebrew lyrics"),
    "trance": None, "pop": None, "rap": None,
}


def main(tag, adapters=None, adapter=None):
    env = {**os.environ, "PATH": r"D:\vf-build\cpp\env\Library\bin;" + os.environ["PATH"]}
    tmp = OUT.parent / "tmp" / f"style_{tag}"
    tmp.mkdir(parents=True, exist_ok=True)
    for seed in SEEDS:
        for gid, cap in CAPTIONS.items():
            dest = OUT / f"{gid}__{tag}__{seed}.wav"
            if dest.exists():
                continue
            s = SONGS[gid]
            req = {"caption": cap or s["style"], "lyrics": s["lyrics"], "duration": s["seconds"],
                   "bpm": 145 if "psy" in gid else 0, "vocal_language": "he" if gid.startswith("he") else "en",
                   "seed": seed, "output_format": "wav16", "synth_model": "acestep-v15-xl-sftturbo50-Q4_K_M.gguf",
                   "peak_clip": 0}
            req = {k: v for k, v in req.items() if v != 0 or k in ("peak_clip", "seed")}
            cmd = ["D:/vf-build/cpp/acestep.cpp/build-vk/ace-synth.exe", "--models", MODELS, "--vae-chunk", "256"]
            if adapter:
                req.update(adapter=adapter, adapter_scale=1.0)
                cmd += ["--adapters", adapters]
            for old in tmp.glob("req*"):
                old.unlink()
            (tmp / "req.json").write_text(json.dumps(req, ensure_ascii=False), encoding="utf-8")
            t0 = time.time()
            p = subprocess.run(cmd + ["--request", str(tmp / "req.json")], capture_output=True, env=env, cwd=tmp)
            made = list(tmp.glob("req*.wav"))
            if p.returncode or not made:
                print(gid, seed, "FAILED", (p.stderr + p.stdout).decode("utf-8", "replace")[-500:], flush=True)
                continue
            made[0].replace(dest)
            print(gid, tag, seed, f"made in {time.time() - t0:.0f}s", flush=True)


if __name__ == "__main__":
    main(*sys.argv[1:])

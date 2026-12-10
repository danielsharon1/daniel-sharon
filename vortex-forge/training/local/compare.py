"""compare.py <tag> [adapters_dir adapter_name [scale]]: the model sings the held-out lines of Daniel's songs, and the
Hebrew recogniser measures how much of them is heard, next to how much is heard of Daniel singing the same lines.

Without an adapter it measures the model as installed (tag "before"); with the trained layer it measures the layer.
Same captions, lyrics, lengths and seeds every time, so the numbers compare."""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

sys.path.insert(0, "D:/vf-build/eval")
import hejudge  # noqa: E402

HERE = Path("D:/vf-build/train/real")
SEEDS = tuple(int(x) for x in os.environ.get("VF_SEEDS", "11,22,33").split(","))   # more seeds: a steadier average
MODELS = "C:/VortexForge/models"


def main(tag, adapters=None, adapter=None, scale=1.0):
    out = HERE / "compare" / tag
    out.mkdir(parents=True, exist_ok=True)
    env = {**os.environ, "PATH": r"D:\vf-build\cpp\env\Library\bin;" + os.environ["PATH"]}
    held = json.loads((HERE / "dataset/heldout.json").read_text(encoding="utf-8"))
    form = os.environ.get("VF_LYRICS", "")              # "roman" or "niqqud": sung from romanize.py's form, judged on the Hebrew
    sung = {x["name"]: x[f"lyrics_{form}"] for x in json.loads((HERE / "dataset/heldout_phon.json").read_text(
        encoding="utf-8"))} if form else {}
    rf = out / "results.json"
    res = json.loads(rf.read_text(encoding="utf-8")) if rf.exists() else {}
    for h in held:
        for seed in SEEDS:
            key = f"{h['name']}_s{seed}"
            if key in res:
                continue
            wav = out / f"{key}.wav"
            if not wav.exists():
                req = {"caption": h["caption"], "lyrics": sung.get(h["name"], h["lyrics"]), "bpm": int(float(h["bpm"])),
                       "keyscale": h.get("keyscale", ""), "duration": int(round(h["end"] - h["start"])),
                       "vocal_language": "he", "seed": seed, "output_format": "wav16",
                       "synth_model": "acestep-v15-xl-sftturbo50-Q4_K_M.gguf", "peak_clip": 0}
                cmd = ["D:/vf-build/cpp/acestep.cpp/build-vk/ace-synth.exe", "--models", MODELS, "--vae-chunk", "256"]
                if adapter:
                    req.update(adapter=adapter, adapter_scale=float(scale))
                    cmd += ["--adapters", adapters]
                tmp = out / "tmp"
                tmp.mkdir(exist_ok=True)
                for old in tmp.glob("req*"):
                    old.unlink()
                (tmp / "req.json").write_text(json.dumps(req, ensure_ascii=False), encoding="utf-8")
                t0 = time.time()
                p = subprocess.run(cmd + ["--request", str(tmp / "req.json")], capture_output=True, env=env, cwd=tmp)
                made = list(tmp.glob("req*.wav"))
                if p.returncode or not made:
                    print(key, "FAILED", (p.stderr + p.stdout).decode("utf-8", "replace")[-500:], flush=True)
                    continue
                made[0].replace(wav)
                print(key, f"made in {time.time() - t0:.0f}s", flush=True)
            heard = hejudge.heard(hejudge.vocals(str(wav)))
            w, letters = hejudge.score(h["lyrics"], heard)
            res[key] = {"clip": h["name"], "song": h["song"], "seed": seed, "words": round(w, 1),
                        "letters": round(letters, 1), "daniel": h["letters_heard"], "heard": heard}
            rf.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
            print(f"{key} letters {letters:5.1f} (Daniel {h['letters_heard']:5.1f})", flush=True)
    v = [r["letters"] for r in res.values() if r["seed"] in SEEDS]
    d = [h["letters_heard"] for h in held]
    lyr = {h["name"]: h["lyrics"] for h in held}
    right = [words_right(lyr[r["clip"]], r["heard"]) for r in res.values() if r["seed"] in SEEDS]
    print(f"{tag}: model {sum(v) / len(v):.1f}% of letters heard over {len(v)} takes; Daniel {sum(d) / len(d):.1f}%; "
          f"of the words heard {sum(right) / len(right):.1f}% are right")


def words_right(lyrics, heard):
    """How well the sung words come across, apart from how much of the lyrics was sung: of the words the recogniser
    heard, the share that are the lyrics' own, in order (letters heard falls also when a take sings fewer lines)."""
    import difflib
    want, got = hejudge.words(lyrics), hejudge.words(heard)
    sm = difflib.SequenceMatcher(None, want, got, autojunk=False)
    return 100 * sum(b.size for b in sm.get_matching_blocks()) / max(1, len(got))


if __name__ == "__main__":
    main(*sys.argv[1:])

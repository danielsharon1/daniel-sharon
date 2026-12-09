"""fromgguf.py: builds the training checkpoint from the GGUF the app runs (acestep-v15-xl-sftturbo50-Q4_K_M), so the
LoRA learns on exactly the weights it will be used with (the QLoRA idea) and nothing big has to be downloaded.

Every tensor is dequantized with gguf-py and written under its own name (they match the official safetensors names;
GGUF lists dimensions in reverse). Quantized weights are stored fp16, the rest fp32. The model's code and config come
from the official ACE-Music/acestep-v15-xl-turbo repo (small files); the VAE and text encoder in Hugging Face format
are copied from the local Kaggle dry-run folder.
"""
import json
import math
import shutil
import sys
import time
from pathlib import Path

import gguf
import numpy as np
import torch
from huggingface_hub import get_safetensors_metadata, hf_hub_download
from safetensors.torch import save_file

GGUF = "C:/VortexForge/models/acestep-v15-xl-sftturbo50-Q4_K_M.gguf"
CK = Path("D:/vf-build/train/xl/ckpt")
NAME = "acestep-v15-xl-sftturbo50"
SHARED = Path("D:/vf-build/train/nbtest/tmp/ckpt")       # vae + Qwen3-Embedding-0.6B (HF format), already verified
REPO = "ACE-Music/acestep-v15-xl-turbo"
QUANT = {"Q4_K", "Q5_K", "Q6_K", "Q8_0", "Q4_0", "Q5_0"}


def squeeze(shape):
    return [d for d in shape if d != 1]


def main():
    t0 = time.time()
    M = CK / NAME
    if (M / "built.ok").exists():
        print("already built")
        return 0
    M.mkdir(parents=True, exist_ok=True)
    for stale in ("model.safetensors.index.json", "merged.ok"):
        (M / stale).unlink(missing_ok=True)
    for f in ("config.json", "configuration_acestep_v15.py", "modeling_acestep_v15_xl_turbo.py", "silence_latent.pt"):
        shutil.copy(hf_hub_download(REPO, f, local_dir=CK / "_hf"), M / f)
    shutil.copy(M / "silence_latent.pt", CK / "silence_latent.pt")
    for d in ("vae", "Qwen3-Embedding-0.6B"):
        if (CK / d).exists():
            shutil.rmtree(CK / d)
        shutil.copytree(SHARED / d, CK / d)
    print(f"small files ready {time.time() - t0:.0f}s", flush=True)

    meta = get_safetensors_metadata(REPO)
    want = {n: list(t.shape) for fm in meta.files_metadata.values() for n, t in fm.tensors.items()}
    r = gguf.GGUFReader(GGUF)
    out, kinds = {}, {}
    for t in r.tensors:
        if t.name not in want:
            print("skip", t.name)
            continue
        shape = want[t.name]
        g = [int(x) for x in reversed(t.shape)]
        assert squeeze(g) == squeeze(shape), (t.name, g, shape)
        a = gguf.quants.dequantize(t.data, t.tensor_type)
        a = np.ascontiguousarray(a, dtype=np.float32).reshape(shape)
        kind = t.tensor_type.name
        kinds[kind] = kinds.get(kind, 0) + 1
        x = torch.from_numpy(a)
        out[t.name] = x.to(torch.float16) if kind in QUANT else x
        if not torch.isfinite(out[t.name]).all():
            raise SystemExit(f"non-finite values in {t.name} ({kind})")
    missing = sorted(set(want) - set(out))
    assert not missing, missing[:10]
    print(f"dequantized {len(out)} tensors {kinds} in {time.time() - t0:.0f}s", flush=True)
    save_file(out, str(M / "model.safetensors"), metadata={"format": "pt"})
    size = sum(v.numel() * v.element_size() for v in out.values())
    print(f"saved {size / 2**30:.1f} GB in {time.time() - t0:.0f}s", flush=True)
    (M / "built.ok").write_text(json.dumps({"from": GGUF, "tensors": len(out), "kinds": kinds}))
    return 0


if __name__ == "__main__":
    sys.exit(main())

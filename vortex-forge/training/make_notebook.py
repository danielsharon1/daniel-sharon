"""Writes kaggle_hebrew_lora.ipynb: trains a LoRA on Daniel's own recorded Hebrew songs on Kaggle's free T4 GPU.

The notebook builds the same model the app runs (ACE-Step 1.5 XL, turbo and SFT averaged 50/50: "sftturbo50") from the
official MIT weights, trains a LoRA on the attached clips of his songs (his singing, with its lyrics), and leaves the LoRA in the notebook's
output as hebrew-lora.zip. Run it with "Save & Run All (Commit)" so it keeps running with the browser closed.

    python training/make_notebook.py      # -> training/kaggle_hebrew_lora.ipynb
"""
import json
from pathlib import Path

ACE_COMMIT = "ca1e85fe9430179831e6bc6be790c332190a3866"   # the ACE-Step-1.5 code this was checked against

INTRO = """# Vortex Forge: clearer Hebrew singing (LoRA training)

**לפני הרצה:** Settings → Accelerator: **GPU T4**, Internet: **On**. Add Input → the dataset with `dataset.json`.
Then **Save Version → Save & Run All (Commit)**. It runs by itself for several hours (10 at most); the browser can be closed.
When it is done: the version's **Output** tab → download **hebrew-lora.zip** and send it over.

What it does: builds the model the app runs (ACE-Step 1.5 XL "sftturbo50", from the official MIT weights), trains a
small layer (LoRA) on the attached clips of Daniel's own songs, and saves the layer every 10 rounds."""

CELLS = [
    ("code", """# Settings
HOURS = 10.0        # at most; Kaggle ends a run at 12 hours
RANK = 32           # LoRA size
LR = 1e-4
EPOCHS = 80         # about 60 clips (40 minutes of his songs): more rounds would learn them by heart
SAVE_EVERY = 10     # a checkpoint every 10 rounds; the best one is chosen on songs it never heard
MAX_SECONDS = 60    # longest clip used"""),
    ("code", """import glob, json, os, shutil, subprocess, sys, time
import torch

found = glob.glob('/kaggle/input/**/dataset.json', recursive=True)
assert found, 'No dataset.json: add the dataset as an input of this notebook (Add Input).'
DATA = os.path.dirname(found[0])
samples = json.load(open(found[0]))['samples']
print(len(samples), 'clips in', DATA)
assert torch.cuda.is_available(), 'No GPU: Settings -> Accelerator -> GPU T4'
for i in range(torch.cuda.device_count()):
    p = torch.cuda.get_device_properties(i)
    print(f'GPU {i}: {p.name}, {p.total_memory / 2**30:.1f} GiB')
print('torch', torch.__version__)
subprocess.run(['df', '-h', '/tmp', '/kaggle/working'])"""),
    ("code", f"""# ACE-Step's own trainer (Side-Step), at the version this notebook was checked against
ACE, SHIM = '/tmp/ace', '/tmp/shim'
if not os.path.isdir(ACE):
    subprocess.run(['git', 'clone', '-q', 'https://github.com/ACE-Step/ACE-Step-1.5.git', ACE], check=True)
subprocess.run(['git', '-C', ACE, 'checkout', '-q', '{ACE_COMMIT}'], check=True)
subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'transformers>=4.51.0,<4.58.0', 'diffusers', 'loguru', 'einops',
                'accelerate>=1.12.0', 'vector-quantize-pytorch>=1.27.15', 'peft>=0.18.0', 'lycoris-lora', 'lightning>=2.0.0',
                'tensorboard', 'toml', 'rich', 'bitsandbytes>=0.45.0', 'soundfile', 'xxhash', 'numba', 'modelscope'], check=True)
# newer torchaudio needs torchcodec to read audio; read it with soundfile instead
os.makedirs(SHIM, exist_ok=True)
open(f'{{SHIM}}/sitecustomize.py', 'w').write('''
try:
    import soundfile, torch, torchaudio
    def _load(path, *a, **k):
        x, sr = soundfile.read(str(path), dtype="float32", always_2d=True)
        return torch.from_numpy(x.T.copy()), sr
    torchaudio.load = _load
except Exception as e:
    print("shim:", e)
''')
ENV = {{**os.environ, 'PYTHONPATH': f'{{SHIM}}:{{ACE}}', 'PYTHONUNBUFFERED': '1'}}
RUN_DIR = '/kaggle/working'   # the trainer reads its tensors only from under the folder it runs in
print('ready')"""),
    ("code", """# The model: VAE, text encoder, and sftturbo50 = official XL turbo and XL SFT averaged 50/50 (shard by shard, to save disk)
from contextlib import ExitStack
from huggingface_hub import hf_hub_download, snapshot_download
from safetensors import safe_open
from safetensors.torch import save_file

CK, NAME = '/tmp/ckpt', 'acestep-v15-xl-sftturbo50'
M = f'{CK}/{NAME}'
TURBO, SFT = 'ACE-Music/acestep-v15-xl-turbo', 'ACE-Music/acestep-v15-xl-sft'
snapshot_download('ACE-Music/Ace-Step1.5', allow_patterns=['vae/*', 'Qwen3-Embedding-0.6B/*'], local_dir=CK)
if not os.path.exists(f'{M}/merged.ok'):
    for f in ['config.json', 'configuration_acestep_v15.py', 'modeling_acestep_v15_xl_turbo.py', 'silence_latent.pt',
              'model.safetensors.index.json']:
        hf_hub_download(TURBO, f, local_dir=M)
    shutil.copy(f'{M}/silence_latent.pt', f'{CK}/silence_latent.pt')
    t_map = json.load(open(f'{M}/model.safetensors.index.json'))['weight_map']
    s_map = json.load(open(hf_hub_download(SFT, 'model.safetensors.index.json', local_dir='/tmp/sft')))['weight_map']
    print('keys only in turbo:', len(set(t_map) - set(s_map)), '| only in sft:', len(set(s_map) - set(t_map)))
    shards = sorted(set(t_map.values()))
    total = 0
    for i, shard in enumerate(shards):
        keys = [k for k, v in t_map.items() if v == shard]
        need = sorted({s_map[k] for k in keys if k in s_map})
        t_path = hf_hub_download(TURBO, shard, local_dir='/tmp/turbo')
        s_paths = {s: hf_hub_download(SFT, s, local_dir='/tmp/sft') for s in need}
        out = {}
        with ExitStack() as st:
            ft = st.enter_context(safe_open(t_path, 'pt'))
            fs = {s: st.enter_context(safe_open(p, 'pt')) for s, p in s_paths.items()}
            for k in keys:
                b = ft.get_tensor(k)
                if k in s_map and b.is_floating_point():
                    a = fs[s_map[k]].get_tensor(k).float()
                    b = a + 0.5 * (b.float() - a)          # the same rule as the published sftturbo50 merge
                out[k] = b.to(torch.bfloat16) if b.is_floating_point() else b
        save_file(out, f'{M}/{shard}', metadata={'format': 'pt'})
        total += sum(v.numel() * v.element_size() for v in out.values())
        os.remove(t_path)
        later = {s_map[k] for k, v in t_map.items() if v in shards[i + 1:] and k in s_map}
        for s, p in s_paths.items():
            if s not in later:
                os.remove(p)
        del out
        print(f'merged {shard}')
    idx = json.load(open(f'{M}/model.safetensors.index.json'))
    idx['metadata'] = {'total_size': total}
    json.dump(idx, open(f'{M}/model.safetensors.index.json', 'w'))
    open(f'{M}/merged.ok', 'w').write('ok')
subprocess.run(['du', '-sh', M])"""),
    ("code", """# Clips -> tensors (audio through the VAE, captions and lyrics through the text encoder)
T = f'{RUN_DIR}/tensors'
COMMON = ['--checkpoint-dir', CK, '--model-variant', NAME, '--base-model', 'xl_turbo', '--precision', 'fp16', '--device', 'cuda:0']
r = subprocess.run([sys.executable, '-m', 'acestep.training_v2.cli.train_fixed', '--plain', '--yes', '--preprocess', *COMMON,
                    '--dataset-json', found[0], '--audio-dir', DATA, '--tensor-output', T, '--max-duration', str(MAX_SECONDS)],
                   cwd=RUN_DIR, env=ENV)
print('exit', r.returncode, '|', len(glob.glob(f'{T}/*.pt')), 'tensor files')
assert r.returncode == 0"""),
    ("code", """# Training. Stops after HOURS; a checkpoint is saved every SAVE_EVERY epochs. If memory runs out, it tries once smaller.
OUT, LOG = '/kaggle/working/run', '/kaggle/working/train.log'

def train(rank, extra=()):
    cmd = [sys.executable, '-m', 'acestep.training_v2.cli.train_fixed', '--plain', '--yes', *COMMON,
           '--dataset-dir', T, '--output-dir', OUT, '--rank', str(rank), '--alpha', str(2 * rank), '--lr', str(LR),
           '--batch-size', '1', '--gradient-accumulation', '4', '--epochs', str(EPOCHS), '--save-every', str(SAVE_EVERY),
           '--warmup-steps', '50', '--optimizer-type', 'adamw8bit', '--offload-encoder', '--gradient-checkpointing',
           '--num-workers', '2', *extra]
    print(' '.join(cmd))
    end = time.time() + HOURS * 3600
    with open(LOG, 'a') as log:
        p = subprocess.Popen(cmd, cwd=RUN_DIR, env=ENV, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        last, failed = 0, False
        for line in p.stdout:
            log.write(line)
            failed = failed or 'TRAINING FAILED' in line      # the trainer exits 0 even when it fails
            if 'Checkpoint saved' in line:               # keep the 8 newest: Kaggle keeps at most 20 GB of output
                old = sorted(glob.glob(f'{OUT}/checkpoints/epoch_*'), key=lambda q: int(q.split('epoch_')[1].split('_')[0]))
                for q in old[:-8]:
                    shutil.rmtree(q, ignore_errors=True)
            if 'Epoch' in line or 'FAIL' in line or 'Error' in line or 'memory' in line or time.time() - last > 600:
                print(line.rstrip()[:300], flush=True)
                last = time.time()
            if time.time() > end:
                print('time is up: stopping training')
                p.terminate()
                break
            if 'Epoch' in line and 'loss: nan' in line.lower():
                print('the loss is NaN (fp16 overflow): stopping, so the GPU hours are not wasted')
                failed = True
                p.terminate()
                break
        p.wait()
    return failed or p.returncode not in (0, -15)

failed = train(RANK)
if failed and 'out of memory' in open(LOG).read().lower() and not glob.glob(f'{OUT}/checkpoints/*'):
    print('out of GPU memory: trying again with rank 16, self-attention only')
    shutil.rmtree(OUT, ignore_errors=True)
    failed = train(16, ['--attention-type', 'self'])
print('training', 'FAILED (see train.log)' if failed else 'done')"""),
    ("code", """# The result: the last saved layer -> /kaggle/working/hebrew-lora.zip
cands = sorted(glob.glob(f'{OUT}/checkpoints/epoch_*'), key=lambda p: int(p.split('epoch_')[1].split('_')[0]))
if os.path.exists(f'{OUT}/final/adapter_model.safetensors'):
    cands.append(f'{OUT}/final')
assert cands, 'No checkpoint was saved: see train.log in the Output tab.'
pick = cands[-1]
dest = '/kaggle/working/hebrew-lora'
shutil.rmtree(dest, ignore_errors=True)
os.makedirs(dest)
for f in ('adapter_config.json', 'adapter_model.safetensors'):
    shutil.copy(f'{pick}/{f}', dest)
for c in cands[-8:]:                                    # the earlier ones too, to compare
    n = os.path.basename(c)
    os.makedirs(f'{dest}/earlier/{n}', exist_ok=True)
    for f in ('adapter_config.json', 'adapter_model.safetensors'):
        if os.path.exists(f'{c}/{f}'):
            shutil.copy(f'{c}/{f}', f'{dest}/earlier/{n}')
shutil.copy(LOG, dest)
shutil.make_archive('/kaggle/working/hebrew-lora', 'zip', dest)
shutil.rmtree(f'{OUT}/checkpoints', ignore_errors=True)   # keep the output small
shutil.rmtree(T, ignore_errors=True)
print('from', pick)
subprocess.run(['ls', '-la', '/kaggle/working'])"""),
]


def main():
    cells = [{"cell_type": "markdown", "metadata": {}, "source": INTRO.splitlines(keepends=True)}]
    for kind, src in CELLS:
        cells.append({"cell_type": kind, "metadata": {}, "execution_count": None, "outputs": [],
                      "source": src.splitlines(keepends=True)})
    nb = {"cells": cells, "nbformat": 4, "nbformat_minor": 5,
          "metadata": {"kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
                       "language_info": {"name": "python"},
                       "kaggle": {"accelerator": "gpu", "isInternetEnabled": True}}}
    out = Path(__file__).with_name("kaggle_hebrew_lora.ipynb")
    out.write_text(json.dumps(nb, ensure_ascii=False, indent=1), encoding="utf-8")
    print(out)


if __name__ == "__main__":
    main()

"""Writes kaggle_hebrew_lora.ipynb: trains a LoRA on Daniel's own recorded Hebrew songs on Kaggle's free T4 GPU.

The notebook builds the same model the app runs (ACE-Step 1.5 XL, turbo and SFT averaged 50/50: "sftturbo50") from the
official MIT weights, trains a LoRA on the attached clips of his songs (his singing, with its lyrics), and leaves the
LoRA in the notebook's output as hebrew-lora.zip. Run it with "Save & Run All (Commit)" so it keeps running with the
browser closed.

The data preparation and the training loop are this repo's training/local/prep.py and streamtrain.py, embedded as they
are: Side-Step's own steps, with the two fp16 faults found on this PC fixed (the VAE in fp16 returns NaN latents; XL's
residual stream passes fp16's limit by layer 14). On the T4 the frozen weights stay on the GPU (--resident).

    python training/make_notebook.py      # -> training/kaggle_hebrew_lora.ipynb
"""
import json
from pathlib import Path

ACE_COMMIT = "ca1e85fe9430179831e6bc6be790c332190a3866"   # the ACE-Step-1.5 code this was checked against
HERE = Path(__file__).parent

INTRO = """# Vortex Forge: clearer Hebrew singing (LoRA training)

**לפני הרצה:** Settings → Accelerator: **GPU T4**, Internet: **On**. Add Input → the dataset with the clips and `dataset.json`.
Then **Save Version → Save & Run All (Commit)**. It runs by itself for several hours (10 at most); the browser can be closed.
When it is done: the version's **Output** tab → **hebrew-lora.zip**.

What it does: builds the model the app runs (ACE-Step 1.5 XL "sftturbo50", from the official MIT weights), trains a
small layer (LoRA) on the attached clips of Daniel's own songs, and saves the layer every 10 rounds."""


def cells():
    prep_src = (HERE / "local/prep.py").read_text(encoding="utf-8")
    train_src = (HERE / "local/streamtrain.py").read_text(encoding="utf-8")
    return [
        ("code", """# Settings
import time
T_START = time.time()
HOURS = 10.0        # training stops after this, or 11.2 hours after the run started (Kaggle ends a run at 12 hours)
RANK = 32           # LoRA size
LR = 1e-4
EPOCHS = 80         # about 50 clips (32 minutes of his songs): more rounds would learn them by heart
SAVE_EVERY = 20     # a checkpoint every 20 rounds; the best one is chosen on songs it never heard
MAX_SECONDS = 60    # longest clip used
# Versions trained side by side, one on each GPU:
#   (field of dataset_phon.json, letters replaced in it, lyric encoder, psytrance clips).
#   lyrics:          the Hebrew as in dataset.json (run 2's, the layer Daniel chose).
#   lyrics_hebclean: the Hebrew, repeats ("x2") written out. Daniel heard the Hebrew layer best on his own lines.
#   lyrics_hebniq:   the same with niqqud on a quarter of the words, so a niqqud hint on a hard word is read.
#   lyrics_roman:    Latin letters as sung (real/romanize.py); the tokenizer splits its "kh", so ח comes out as k.
# The lyric encoder: 0 keeps it frozen (runs 1-6); otherwise it trains too, its learning rate LR times this.
# Psytrance clips (dataset_psy.json, instrumental kick and bass from the artists Daniel named, for his private use):
#   'none', 'add' (next to his songs) or 'only'.
VARIANTS = {'enc1': ('lyrics', {}, 1.0, 'none'), 'enc3': ('lyrics', {}, 3.0, 'none')}
CLEAN = False       # True leaves out the clips whose lyrics are the recogniser's words (run 2 kept them)"""),
        ("code", """import glob, json, os, shutil, subprocess, sys, time
import torch

found = glob.glob('/kaggle/input/**/dataset.json', recursive=True)
assert found, 'No dataset.json: add the dataset as an input of this notebook (Add Input).'
audio = {os.path.basename(p): p for ext in ('flac', 'wav', 'mp3')
         for p in glob.glob(f'/kaggle/input/**/*.{ext}', recursive=True)}
meta = json.load(open(found[0], encoding='utf-8'))
for s in meta['samples']:                       # wherever Kaggle put the files: absolute paths by file name
    s['audio_path'] = audio.get(s['filename'], s.get('audio_path', ''))
missing = [s['filename'] for s in meta['samples'] if not os.path.exists(s['audio_path'])]
assert not missing, f'{len(missing)} clips missing, e.g. {missing[:3]}'
if CLEAN:
    meta['samples'] = [s for s in meta['samples'] if s.get('lyrics_from') != 'recogniser']
NAMES = list(VARIANTS)
DATA_JSON = {}
phon = glob.glob('/kaggle/input/**/dataset_phon.json', recursive=True)
assert phon, 'No dataset_phon.json in the dataset: upload it (real/romanize.py and the lyric fields).'
forms = {s['filename']: s for s in json.load(open(phon[0], encoding='utf-8'))['samples']}
psy = glob.glob('/kaggle/input/**/dataset_psy.json', recursive=True)
PSY = [dict(s, audio_path=audio.get(s['filename'], '')) for s in json.load(open(psy[0], encoding='utf-8'))['samples']]     if psy else []
for v, (field, subs, _, with_psy) in VARIANTS.items():
    out = []
    for s in meta['samples'] if with_psy != 'only' else []:
        text = forms[s['filename']][field]
        for a, b in subs.items():
            text = text.replace(a, b)
        out.append(dict(s, lyrics=text))
    if with_psy != 'none':
        assert PSY and all(os.path.exists(s['audio_path']) for s in PSY), 'dataset_psy.json or its clips are missing'
        out += PSY
    DATA_JSON[v] = f'/kaggle/working/dataset_{v}.json'
    json.dump(dict(meta, samples=out), open(DATA_JSON[v], 'w', encoding='utf-8'), ensure_ascii=False)
    print(len(out), 'clips, lyrics:', v, field, '(clean)' if CLEAN else '', '|', out[0]['lyrics'][:80].replace('\\n', ' / '))
assert torch.cuda.is_available(), 'No GPU: Settings -> Accelerator -> GPU T4'
for i in range(torch.cuda.device_count()):
    p = torch.cuda.get_device_properties(i)
    print(f'GPU {i}: {p.name}, {p.total_memory / 2**30:.1f} GiB')
print('torch', torch.__version__)
subprocess.run(['df', '-h', '/tmp', '/kaggle/working'])
subprocess.run(['free', '-g'])"""),
        ("code", f"""# ACE-Step's own trainer (Side-Step), at the version this notebook was checked against, and this repo's two scripts
ACE, SHIM, VF = '/tmp/ace', '/tmp/shim', '/tmp/vf'
if not os.path.isdir(ACE):
    subprocess.run(['git', 'clone', '-q', 'https://github.com/ACE-Step/ACE-Step-1.5.git', ACE], check=True)
subprocess.run(['git', '-C', ACE, 'checkout', '-q', '{ACE_COMMIT}'], check=True)
subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'transformers>=4.51.0,<4.58.0', 'diffusers', 'loguru', 'einops',
                'accelerate>=1.12.0', 'vector-quantize-pytorch>=1.27.15', 'peft==0.18.1', 'lycoris-lora', 'lightning>=2.0.0',
                'tensorboard', 'toml', 'rich', 'bitsandbytes>=0.45.0', 'soundfile', 'xxhash', 'numba', 'modelscope'], check=True)
# Kaggle's image has torchao 0.10, and peft refuses to build a LoRA next to a torchao older than 0.16; nothing here uses it
subprocess.run([sys.executable, '-m', 'pip', 'uninstall', '-y', '-q', 'torchao'])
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
os.makedirs(VF, exist_ok=True)
open(f'{{VF}}/prep.py', 'w', encoding='utf-8').write({prep_src!r})
open(f'{{VF}}/streamtrain.py', 'w', encoding='utf-8').write({train_src!r})
ENV = {{**os.environ, 'PYTHONPATH': f'{{SHIM}}:{{ACE}}', 'PYTHONUNBUFFERED': '1', 'ACE_DIR': ACE}}
RUN_DIR = '/kaggle/working'   # Side-Step reads tensors only from under the folder it runs in

def run(args, log, env=None, tag=''):
    \"\"\"Runs a script, writes everything to log, shows the lines that matter (after tag); returns the exit code.\"\"\"
    print(tag, ' '.join(args))
    with open(log, 'a') as f:
        p = subprocess.Popen([sys.executable, '-u', *args], cwd=RUN_DIR, env=env or ENV, stdout=subprocess.PIPE,
                             stderr=subprocess.STDOUT, text=True)
        last = 0
        for line in p.stdout:
            f.write(line)
            if any(k in line for k in ('Epoch', 'epoch', 'pass ', 'tensors in', 'NOT FINITE', 'NONFINITE', 'Error',
                                       'error', 'memory', 'resumed', 'saved', 'clips')) or time.time() - last > 600:
                print(tag, line.rstrip()[:300], flush=True)
                last = time.time()
        return p.wait()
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
        ("code", """# Clips -> tensors: audio through the VAE and text through the text encoder in fp32 (fp16 gives NaN latents), then the
# model's condition encoder in fp32 on the GPU (in fp16 it overflows: every clip came out NaN); if any clip still comes
# out not finite or fails, it is redone on the CPU in bf16 (slow on Kaggle's 4 cores).
T, PREP_LOG = {}, '/kaggle/working/prep.log'
for v in NAMES:                                  # one spelling after the other: each holds the model in memory
    T[v] = f'{RUN_DIR}/tensors_{v}'
    base = [f'{VF}/prep.py', '--checkpoint-dir', CK, '--model-variant', NAME, '--dataset-json', DATA_JSON[v],
            '--out', T[v], '--max-duration', str(MAX_SECONDS), '--pass1-device', 'cuda:0', '--pass1-precision', 'fp32']
    if VARIANTS[v][2]:                           # the lyric encoder trains: keep what goes into it
        base.append('--keep-encoder-inputs')
    rc = run(base + ['--pass2-device', 'cuda:0', '--pass2-precision', 'fp16', '--pass2-encoder-fp32'], PREP_LOG, tag=v)
    if rc != 0:
        print(v, 'some clips not finite or failed: redoing them with the condition encoder on the CPU in bf16')
        rc = run(base + ['--pass2-device', 'cpu', '--pass2-precision', 'bf16'], PREP_LOG, tag=v)
    n = len([p for p in glob.glob(f'{T[v]}/*.pt') if not p.endswith('.tmp.pt')])
    print(v, n, 'tensor files')
    assert n >= 0.95 * len(json.load(open(DATA_JSON[v]))['samples']), 'too many clips failed: see prep.log in Output'"""),
        ("code", """# Training: fp16 with the residual stream in fp32; if the loss still turns NaN it carries on in fp32 from the last save.
# Each spelling trains on its own GPU at the same time (the trainer uses cuda:0: each process sees one card).
import threading
OUT = {v: f'/kaggle/working/run_{v}' for v in NAMES}
t0 = time.time()
hours = min(HOURS, 11.2 - (t0 - T_START) / 3600)   # leaves time to pack the result before Kaggle's 12 hours
RC = {}

def train(v, gpu):
    env, log = dict(ENV, CUDA_VISIBLE_DEVICES=str(gpu)), f'/kaggle/working/train_{v}.log'
    args = [f'{VF}/streamtrain.py', '--checkpoint-dir', CK, '--model-variant', NAME, '--dataset-dir', T[v],
            '--output-dir', OUT[v], '--rank', str(RANK), '--lr', str(LR), '--epochs', str(EPOCHS),
            '--save-every', str(SAVE_EVERY), '--lyric-encoder', str(VARIANTS[v][2]),
            '--hours', f'{hours:.2f}', '--resident', '--keep', '8', '--resume']
    rc = run(args, log, env, v)
    if rc == 2:
        left = max(0.5, hours - (time.time() - t0) / 3600)
        print(v, 'the loss turned NaN in fp16: carrying on in fp32')
        rc = run(args[:args.index('--hours')] + ['--hours', f'{left:.2f}', '--resident', '--keep', '8', '--resume',
                                                 '--fp32'], log, env, v)
    RC[v] = rc

gpus = torch.cuda.device_count()
for i in range(0, len(NAMES), gpus):             # as many at once as there are cards
    threads = []
    for j, v in enumerate(NAMES[i:i + gpus]):
        threads.append(threading.Thread(target=train, args=(v, j)))
        threads[-1].start()
        time.sleep(120)                          # one at a time through loading the model into memory
    for th in threads:
        th.join()
print('training', {v: 'FAILED (see its train log)' if rc else 'done' for v, rc in RC.items()})"""),
        ("code", """# The result: the saved layers (fp16, which the app reads) -> /kaggle/working/hebrew-lora.zip
from safetensors.torch import load_file
dest = '/kaggle/working/hebrew-lora'
shutil.rmtree(dest, ignore_errors=True)
for v in NAMES:                                          # hebrew-lora/<spelling>/epoch_*
    cands = sorted(glob.glob(f'{OUT[v]}/checkpoints/epoch_*'), key=lambda p: int(os.path.basename(p).split('_')[1]))
    print(v, 'layers:', [os.path.basename(c) for c in cands] or 'none saved: see its train log in the Output tab')
    for c in cands:
        d = f'{dest}/{v}/{os.path.basename(c)}'
        os.makedirs(d)
        shutil.copy(f'{c}/adapter_config.json', d)
        w = {k: x.half() for k, x in load_file(f'{c}/adapter_model.safetensors').items()}
        save_file(w, f'{d}/adapter_model.safetensors', metadata={'format': 'pt'})
    for f in (f'/kaggle/working/train_{v}.log', PREP_LOG):
        if os.path.exists(f):
            shutil.copy(f, dest)
    shutil.rmtree(OUT[v], ignore_errors=True)            # keep the output small
    shutil.rmtree(T[v], ignore_errors=True)              # dest stays: one layer can be downloaded alone (84 MB)
assert glob.glob(f'{dest}/*/epoch_*'), 'No checkpoint was saved: see the train logs in the Output tab.'
shutil.make_archive('/kaggle/working/hebrew-lora', 'zip', dest)
subprocess.run(['ls', '-la', '/kaggle/working'])"""),
    ]


def main():
    nb_cells = [{"cell_type": "markdown", "metadata": {}, "source": INTRO.splitlines(keepends=True)}]
    for kind, src in cells():
        nb_cells.append({"cell_type": kind, "metadata": {}, "execution_count": None, "outputs": [],
                         "source": src.splitlines(keepends=True)})
    nb = {"cells": nb_cells, "nbformat": 4, "nbformat_minor": 5,
          "metadata": {"kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
                       "language_info": {"name": "python"},
                       "kaggle": {"accelerator": "gpu", "isInternetEnabled": True}}}
    out = HERE / "kaggle_hebrew_lora.ipynb"
    out.write_text(json.dumps(nb, ensure_ascii=False, indent=1), encoding="utf-8")
    print(out)


if __name__ == "__main__":
    main()

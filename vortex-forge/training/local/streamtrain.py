"""streamtrain.py: trains the LoRA on this PC's 4 GB GPU by bringing each decoder layer onto the GPU only while it runs.

The XL decoder is 4.07B parameters (8 GB in fp16): it can't sit in 4 GB. Here the frozen weights stay in pinned CPU
memory; each layer's weights are copied to the GPU for its forward pass and again when it is recomputed for the
backward pass (gradient checkpointing), then dropped. The LoRA weights, the optimiser and the small parts of the
decoder stay on the GPU. The training step itself is ACE-Step's own (Side-Step's FixedLoRAModule.training_step), so
the loss, timestep sampling and CFG dropout are the same as the Kaggle notebook's.

With --resident (a 16 GB card, such as Kaggle's T4) the frozen weights stay on the GPU in fp16 instead.

fp16 compute keeps the residual stream and the timestep gates in fp32 (XL's residual passes fp16's 65504 by layer 14);
--fp32 computes everything in fp32 (on a GTX 1650 SUPER that is 3.5 times faster than fp16). A NaN loss exits with code 2.

    python streamtrain.py --checkpoint-dir D --model-variant NAME --dataset-dir TENSORS --output-dir OUT
                          [--rank 32] [--lr 1e-4] [--epochs 40] [--save-every 5] [--hours 0] [--steps 0] [--fp32]
                          [--resident] [--keep 0] [--resume]
"""
import argparse
import json
import math
import os
import sys
import time
from contextlib import nullcontext
from pathlib import Path
from types import SimpleNamespace

ACE = os.environ.get("ACE_DIR", "C:/VortexForge/ACE-Step-1.5")
sys.path.insert(0, ACE)

import torch  # noqa: E402
from torch.nn.utils.stateless import _reparametrize_module  # noqa: E402
from torch.utils.checkpoint import checkpoint  # noqa: E402


def stream_layers(decoder_model, dev, compute, resident=False):
    """Frozen layer weights to pinned CPU fp16 (or onto the GPU with resident); each layer gets them on the GPU, in the
    compute dtype, while it runs."""
    for layer in decoder_model.layers:
        for p in layer.parameters():
            if not p.requires_grad:
                p.data = p.data.to(dev, torch.float16) if resident else p.data.to(torch.float16).pin_memory()

        def run(*args, _layer=layer, **kwargs):
            if compute == torch.float16:                 # the residual stream passes 65504 by layer 14: keep it fp32
                args = (args[0].float(), args[1], args[2].float()) + args[3:]   # and the timestep gates (arg 2):
                # the layer keeps its input's dtype and gate * output then promotes to fp32; matmuls stay fp16
            tensors = {}
            for n, p in _layer.named_parameters():
                if p.requires_grad:                      # the LoRA weights: fp32, already on the GPU
                    tensors[n] = p
                else:
                    t = p if p.is_cuda else p.to(dev, non_blocking=True)
                    tensors[n] = t.to(compute) if t.is_floating_point() else t
            for n, b in _layer.named_buffers():
                tensors[n] = b if b.is_cuda else b.to(dev, non_blocking=True)
            with _reparametrize_module(_layer, tensors):
                return type(_layer).forward(_layer, *args, **kwargs)

        def forward(*args, _run=run, **kwargs):
            return checkpoint(_run, *args, use_reentrant=False, **kwargs)

        layer.forward = forward


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--checkpoint-dir", required=True)
    ap.add_argument("--model-variant", required=True)
    ap.add_argument("--dataset-dir", required=True)
    ap.add_argument("--output-dir", required=True)
    ap.add_argument("--rank", type=int, default=32)
    ap.add_argument("--lr", type=float, default=1e-4)
    ap.add_argument("--epochs", type=int, default=40)
    ap.add_argument("--save-every", type=int, default=5)
    ap.add_argument("--accum", type=int, default=4)
    ap.add_argument("--warmup", type=int, default=50)
    ap.add_argument("--hours", type=float, default=0)
    ap.add_argument("--steps", type=int, default=0, help="stop after this many samples (a speed test)")
    ap.add_argument("--fp32", action="store_true", help="compute in fp32 on the GPU (slower, no fp16 overflow)")
    ap.add_argument("--find-nan", action="store_true", help="name the first module whose output is not finite")
    ap.add_argument("--resume", action="store_true", help="carry on from OUTPUT/state.pt (written at each save)")
    ap.add_argument("--resident", action="store_true", help="keep the frozen weights on the GPU (16 GB cards)")
    ap.add_argument("--keep", type=int, default=0, help="keep only the newest N saved layers (0: all)")
    a = ap.parse_args()

    from acestep.training_v2.cli.args import build_fixed_standalone_parser
    from acestep.training_v2.cli.common import build_configs
    from acestep.training_v2.fixed_lora_module import FixedLoRAModule
    from acestep.training_v2.model_loader import load_decoder_for_training
    from acestep.training_v2.trainer_helpers import save_adapter_flat
    from acestep.training.data_module import PreprocessedDataModule

    args = build_fixed_standalone_parser().parse_args([
        "--checkpoint-dir", a.checkpoint_dir, "--model-variant", a.model_variant, "--base-model", "xl_turbo",
        "--precision", "fp16", "--device", "cuda:0", "--dataset-dir", a.dataset_dir, "--output-dir", a.output_dir,
        "--rank", str(a.rank), "--alpha", str(2 * a.rank), "--lr", str(a.lr), "--epochs", str(a.epochs),
        "--batch-size", "1", "--gradient-accumulation", str(a.accum), "--save-every", str(a.save_every)])
    args.subcommand = "fixed"
    adapter_cfg, cfg = build_configs(args)
    torch.manual_seed(cfg.seed)
    dev = torch.device("cuda:0")
    compute = torch.float32 if a.fp32 else torch.float16

    t0 = time.time()
    model = load_decoder_for_training(checkpoint_dir=a.checkpoint_dir, variant=a.model_variant, device="cpu",
                                      precision="fp16")
    print(f"model loaded on the CPU in {time.time() - t0:.0f}s", flush=True)
    module = FixedLoRAModule(model=model, adapter_config=adapter_cfg, training_config=cfg, device=dev, dtype=compute)
    decoder = module.model.decoder                       # PeftModel
    base = decoder.base_model.model                      # the DiT decoder
    for p in decoder.parameters():                       # the LoRA weights: fp32 on the GPU
        if p.requires_grad:
            p.data = p.data.to(dev, torch.float32)
    for name, child in base.named_children():           # everything but the layers: on the GPU
        if name != "layers":
            child.to(dev, compute)
    for n, p in base.named_parameters(recurse=False):
        p.data = p.data.to(dev, compute)
    if getattr(model, "null_condition_emb", None) is not None:
        model.null_condition_emb.data = model.null_condition_emb.data.to(dev, compute)
    stream_layers(base, dev, compute, a.resident)        # fp16 in pinned memory (or on the GPU), upcast with --fp32
    base.train()
    if a.find_nan:                                       # report the first module whose output is not finite
        seen_bad = []

        def hook(mod, inp, outp, _names={m: n for n, m in base.named_modules()}):
            o = outp[0] if isinstance(outp, (tuple, list)) else outp
            if torch.is_tensor(o) and not seen_bad and not torch.isfinite(o).all():
                i0 = next((x for x in inp if torch.is_tensor(x)), None)
                seen_bad.append(1)
                print(f"first non-finite output: {_names.get(mod)} ({type(mod).__name__}) | input max "
                      f"{i0.float().abs().max().item() if i0 is not None else None}", flush=True)
        for m in base.modules():
            m.register_forward_hook(hook)
    trainable = [p for p in decoder.parameters() if p.requires_grad]
    print(f"trainable {sum(p.numel() for p in trainable):,} | GPU memory {torch.cuda.memory_allocated() / 2**30:.2f} GB",
          flush=True)

    dm = PreprocessedDataModule(tensor_dir=a.dataset_dir, batch_size=1, num_workers=0, pin_memory=True)
    dm.setup("fit")
    loader = dm.train_dataloader()
    n = len(dm.train_dataset)
    opt = torch.optim.AdamW(trainable, lr=a.lr, weight_decay=cfg.weight_decay)
    total = max(1, a.epochs * math.ceil(n / a.accum))
    sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: min(1.0, (s + 1) / a.warmup) * (
        0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * min(1.0, s / total)))))
    scaler = torch.amp.GradScaler("cuda", enabled=not a.fp32)
    out = Path(a.output_dir)
    (out / "checkpoints").mkdir(parents=True, exist_ok=True)
    log = open(out / "train.log", "a", encoding="utf-8")
    print(f"{n} clips, {a.epochs} epochs, {total} optimiser steps", file=log, flush=True)
    step, seen, t_start = 0, 0, time.time()
    stop = False
    state_path, first = out / "state.pt", 1
    if a.resume and state_path.exists():
        st = torch.load(state_path, map_location="cpu", weights_only=False)
        with torch.no_grad():
            for nm, p in decoder.named_parameters():
                if p.requires_grad:
                    p.copy_(st["lora"][nm].to(p.device))
        opt.load_state_dict(st["opt"])
        sched.load_state_dict(st["sched"])
        scaler.load_state_dict(st["scaler"])
        first, step = st["epoch"] + 1, st["step"]
        print(f"resumed after epoch {st['epoch']} (step {step})", file=log, flush=True)
        print(f"resumed after epoch {st['epoch']}", flush=True)
    for epoch in range(first, a.epochs + 1):
        losses, te = [], time.time()
        opt.zero_grad(set_to_none=True)
        for i, batch in enumerate(loader):
            with nullcontext():
                loss = module.training_step(batch)
            if not torch.isfinite(loss):
                print(f"loss is {loss.item()} at epoch {epoch} sample {i}: stopping", file=log, flush=True)
                print("NONFINITE", flush=True)
                return 2
            scaler.scale(loss / a.accum).backward()
            losses.append(loss.item())
            seen += 1
            if (i + 1) % a.accum == 0 or i + 1 == n:
                scaler.unscale_(opt)
                torch.nn.utils.clip_grad_norm_(trainable, cfg.max_grad_norm)
                scaler.step(opt)
                scaler.update()
                sched.step()
                opt.zero_grad(set_to_none=True)
                step += 1
            if seen == 1 or seen % 10 == 0:
                print(f"epoch {epoch} sample {i + 1}/{n} loss {loss.item():.4f} | {(time.time() - t_start) / seen:.1f}s a sample"
                      f" | GPU peak {torch.cuda.max_memory_allocated() / 2**30:.2f} GB", flush=True)
            if a.steps and seen >= a.steps:
                stop = True
                break
            if a.hours and time.time() - t_start > a.hours * 3600:
                stop = True
                break
        mean = sum(losses) / max(1, len(losses))
        print(f"epoch {epoch} loss {mean:.4f} in {time.time() - te:.0f}s, lr {sched.get_last_lr()[0]:.2e}", file=log, flush=True)
        print(f"[OK] Epoch {epoch}/{a.epochs} loss {mean:.4f} in {time.time() - te:.0f}s", flush=True)
        if epoch % a.save_every == 0 or stop or epoch == a.epochs:
            d = out / "checkpoints" / f"epoch_{epoch}_loss_{mean:.4f}"
            save_adapter_flat(SimpleNamespace(module=module, adapter_type="lora"), str(d))
            print(f"saved {d}", file=log, flush=True)
            print(f"Checkpoint saved {d}", flush=True)
            if a.keep:
                import shutil
                saved = sorted((out / "checkpoints").glob("epoch_*"), key=lambda q: int(q.name.split("_")[1]))
                for q in saved[:-a.keep]:
                    shutil.rmtree(q, ignore_errors=True)
            st = {"epoch": epoch, "step": step, "opt": opt.state_dict(), "sched": sched.state_dict(),
                  "scaler": scaler.state_dict(),
                  "lora": {nm: p.detach().cpu() for nm, p in decoder.named_parameters() if p.requires_grad}}
            torch.save(st, str(state_path) + ".tmp")
            os.replace(str(state_path) + ".tmp", state_path)
        if stop:
            break
    print("done", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())

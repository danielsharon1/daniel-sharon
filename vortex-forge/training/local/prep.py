"""prep.py: turns the dataset (FLAC clips + dataset.json) into the tensors the trainer reads, on this PC.

Side-Step's own two passes, split across devices so they fit: pass 1 (VAE + Qwen3 text encoder, small) on the GPU in
fp32 (fp16 gives NaN latents); pass 2 (the big model's condition encoder) on the CPU in bf16, since the whole XL model
is loaded for it, or on a large GPU with --pass2-encoder-fp32 (fp16 overflows inside the encoder). Run from D:/vf-build/train/xl (Side-Step only accepts output folders under the working directory).

    python prep.py --checkpoint-dir CK --model-variant NAME --dataset-json J --out tensors [--max-duration 60]
"""
import argparse
import logging
import sys
import time
from pathlib import Path

sys.path.insert(0, "C:/VortexForge/ACE-Step-1.5")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--checkpoint-dir", required=True)
    ap.add_argument("--model-variant", required=True)
    ap.add_argument("--dataset-json", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--max-duration", type=float, default=60.0)
    ap.add_argument("--pass1-device", default="cuda:0")
    ap.add_argument("--pass2-device", default="cpu")
    ap.add_argument("--pass1-precision", default="fp32", help="fp16 makes the VAE return NaN latents")
    ap.add_argument("--pass2-precision", default="bf16")
    ap.add_argument("--pass2-encoder-fp32", action="store_true",
                    help="load at --pass2-precision, then keep only the condition encoder, in fp32: in fp16 its activations "
                         "overflow (every clip came out NaN on a T4), and pass 2 uses nothing else of the model")
    ap.add_argument("--keep-encoder-inputs", action="store_true",
                    help="also keep what goes into the condition encoder (text and lyric embeddings) in each clip's "
                         "metadata, so streamtrain.py --lyric-encoder can run the encoder itself and train its lyric part")
    a = ap.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(message)s")

    from acestep.training_v2 import preprocess as P

    if a.keep_encoder_inputs:
        import torch
        import acestep.training.dataset_builder_modules.preprocess_encoder as PE
        run_encoder, save, held = PE.run_encoder, torch.save, {}

        def keep_inputs(model, text_hidden_states, text_attention_mask, lyric_hidden_states, lyric_attention_mask,
                        *args, **kwargs):
            held.clear()
            held.update(text_hidden_states=text_hidden_states, text_attention_mask=text_attention_mask,
                        lyric_hidden_states=lyric_hidden_states, lyric_attention_mask=lyric_attention_mask)
            return run_encoder(model, text_hidden_states, text_attention_mask, lyric_hidden_states,
                               lyric_attention_mask, *args, **kwargs)

        def save_with_inputs(obj, f, *args, **kwargs):
            if isinstance(obj, dict) and "encoder_hidden_states" in obj and held:
                obj["metadata"] = dict(obj["metadata"], enc_in={k: v.detach().squeeze(0).float().cpu()
                                                                for k, v in held.items()})
                held.clear()
            return save(obj, f, *args, **kwargs)

        PE.run_encoder = keep_inputs                     # _pass2_heavy imports it from the module at call time
        torch.save = save_with_inputs

    if a.pass2_encoder_fp32:
        import gc
        import torch
        import acestep.training_v2.model_loader as ML
        load = ML.load_decoder_for_training

        def encoder_only(checkpoint_dir, variant, device, precision):
            model = load(checkpoint_dir, variant, device, precision)
            holder = torch.nn.Module()                   # pass 2 reads the device and dtype from its first parameter
            holder.encoder = model.encoder.float()
            del model
            gc.collect()
            if torch.cuda.is_available():
                torch.cuda.empty_cache()
            print("pass 2: condition encoder only, in fp32", flush=True)
            return holder

        ML.load_decoder_for_training = encoder_only      # _pass2_heavy imports it from the module at call time

    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    files = P._discover_audio_files(None, a.dataset_json)
    meta = P._load_sample_metadata(a.dataset_json, files)
    ds = P._load_dataset_metadata(a.dataset_json)
    print(f"{len(files)} clips", flush=True)
    t0 = time.time()
    inter, f1 = P._pass1_light(audio_files=files, sample_meta=meta, ds_meta=ds, out_path=out,
                               checkpoint_dir=a.checkpoint_dir, variant=a.model_variant, device=a.pass1_device,
                               precision=a.pass1_precision, max_duration=a.max_duration, progress_callback=None,
                               cancel_check=None)
    print(f"pass 1: {len(inter)} ok, {f1} failed, {time.time() - t0:.0f}s", flush=True)
    done, f2 = P._pass2_heavy(intermediates=inter, out_path=out, checkpoint_dir=a.checkpoint_dir,
                              variant=a.model_variant, device=a.pass2_device, precision=a.pass2_precision,
                              progress_callback=None, cancel_check=None)
    print(f"pass 2: {done} ok, {f2} failed, {time.time() - t0:.0f}s", flush=True)
    import torch
    bad = []
    for f in sorted(out.glob("*.pt")):
        if f.name.endswith(".tmp.pt"):
            continue
        d = torch.load(str(f), weights_only=True)
        if not all(torch.isfinite(v.float()).all() for v in d.values() if torch.is_tensor(v) and v.is_floating_point()):
            bad.append(f)
    for f in bad:                                        # removed, so a second run (another precision) redoes them
        print(f"NOT FINITE, removed: {f.name}", flush=True)
        f.unlink()
    have = len(list(out.glob("*.pt"))) - len(list(out.glob("*.tmp.pt")))
    print(f"tensors in {out}: {have} ({len(bad)} removed as not finite)", flush=True)
    return 0 if f1 + f2 + len(bad) == 0 else 1


if __name__ == "__main__":
    sys.exit(main())

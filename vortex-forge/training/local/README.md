# Training the Hebrew layer on this PC

Copies of the scripts that run in `D:\vf-build\train` (paths inside point there). See `docs/TRAINING_PLAN.md`,
"Training on this PC", for the why.

| Script | What it does | Python |
| --- | --- | --- |
| `realsongs.py` | Daniel's songs from his channel → labelled, lyric-aligned 12–55 s clips (`understand`, `align`, `build`) | ACE `.venv` / evalvenv |
| `fromgguf.py` | the app's `acestep-v15-xl-sftturbo50-Q4_K_M.gguf` → a Hugging Face checkpoint for training (dequantized) | ACE `.venv` |
| `prep.py` | clips → tensors (VAE + text encoder on the GPU in fp32, condition encoder on the CPU, or in fp32 on a big GPU) | ACE `.venv` |
| `streamtrain.py` | the LoRA, streaming one decoder layer at a time through the 4 GB GPU; `--resume` | ACE `.venv` |
| `run_all.sh` | waits for `prep.py`, tests resume and that `ace-synth` loads a layer, then trains `run1` | bash |
| `acestep-cpp-adapter-vulkan.patch` | lets the app's engine merge a layer into the Q4_K_M model on Vulkan (K-quants dequantized on the CPU) | `git apply` in acestep.cpp |
| `compare.py` | held-out lines sung by the model (with or without a layer) and judged by the Hebrew recogniser | evalvenv |

Run the training scripts from `D:\vf-build\train\xl`: Side-Step reads tensors only from under the working folder.

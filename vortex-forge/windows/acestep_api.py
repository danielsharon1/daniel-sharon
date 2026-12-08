r"""Starts ACE-Step's API server with settings that fit the installed GPU.

Run with ACE-Step's own Python (Start-VortexForge.bat does):
    .venv\Scripts\python.exe acestep_api.py [--port 8001 ...]

ACE-Step's GPU tiers say cards with <= 6 GB run the DiT model in INT8 with full CPU
offload, but its API server applies neither: only its Gradio UI passes `quantization` on.
Without them the ~4.5 GB model doesn't fit on a 4 GB card. Larger cards are left alone.
"""
import os
import sys
from pathlib import Path

if sys.platform == "win32":
    # One server at a time. It only opens its port once the models are loaded, minutes later,
    # so a second start in between would load them twice.
    import msvcrt

    _lock = open(Path(sys.prefix).parent / "vortex-forge.lock", "w")  # in ACE-Step's folder
    try:
        msvcrt.locking(_lock.fileno(), msvcrt.LK_NBLCK, 1)
    except OSError:
        sys.exit("[Vortex Forge] The music model is already running.")

# Load the models at startup rather than on the first request, so /health tells the truth
# about which models are loaded (Vortex Forge reads llm_initialized from it).
os.environ.setdefault("ACESTEP_NO_INIT", "false")

from acestep import gpu_config  # noqa: E402

gpu = gpu_config.get_gpu_config()
if not gpu.init_lm_default and gpu.quantization_default:
    os.environ.setdefault("ACESTEP_INIT_LLM", "false")
    os.environ.setdefault("ACESTEP_OFFLOAD_TO_CPU", "true")
    os.environ.setdefault("ACESTEP_OFFLOAD_DIT_TO_CPU", "true")

    import torch
    from acestep.handler import AceStepHandler

    _initialize_service = AceStepHandler.initialize_service

    def initialize_service(self, *args, quantization=None, **kwargs):
        return _initialize_service(self, *args, quantization=quantization or "int8_weight_only", **kwargs)

    AceStepHandler.initialize_service = initialize_service
    print(f"[Vortex Forge] {gpu.gpu_memory_gb:.1f} GB GPU ({gpu.tier}): INT8 weights, CPU offload, no language model")

    if not gpu_config.cuda_supports_bfloat16():
        # GTX 10/16 and RTX 20: ACE-Step runs them in float16, where the model overflows to NaN (seen on a
        # GTX 1650 SUPER), and bfloat16 is emulated, four times slower. So: load in bfloat16, which holds the
        # checkpoint's own values, then compute in float32 on INT8 weights. All the linear layers become INT8,
        # not only the decoder's, so the whole model (2.4 GB) stays in the GPU's own memory.
        from torchao.dtypes import AffineQuantizedTensor
        from torchao.quantization import quantize_

        gpu_config.cuda_supports_bfloat16 = lambda *args, **kwargs: True

        def _apply_dit_quantization(self, quantization):
            config = self._build_quantization_config(quantization)
            for module in self.model.modules():
                if isinstance(module, torch.nn.Linear):
                    quantize_(module.float(), config)   # one at a time: all of it in float32 takes 10 GB of RAM
            for tensor in [*self.model.parameters(), *self.model.buffers()]:
                if tensor.is_floating_point() and not isinstance(tensor, AffineQuantizedTensor):
                    tensor.data = tensor.data.float()
            self.dtype = torch.float32

        AceStepHandler._apply_dit_quantization = _apply_dit_quantization
        AceStepHandler._get_vae_dtype = lambda self, device=None: torch.float32
        print("[Vortex Forge] No bfloat16 on this GPU: computing in float32")

# ACE-Step runs each generation in a new thread. On Windows, PyTorch never gives back the CPU memory a finished
# thread allocated, so every model offloaded from the GPU there is lost: 6 GB per track, until the PC is full.
# One thread for all of them reuses its memory.
import concurrent.futures  # noqa: E402
import types  # noqa: E402

from acestep.core.generation.handler import generate_music_execute  # noqa: E402


class GenerationThread:
    _pool = concurrent.futures.ThreadPoolExecutor(1, thread_name_prefix="service-generate")

    def __init__(self, target, **_):
        self._target = target

    def start(self):
        self._future = self._pool.submit(self._target)

    def join(self, timeout=None):
        concurrent.futures.wait([self._future], timeout)

    def is_alive(self):
        return not self._future.done()


generate_music_execute.threading = types.SimpleNamespace(Thread=GenerationThread)

from acestep.handler import AceStepHandler  # noqa: E402

_load = AceStepHandler.initialize_service   # load the models there too, or what loading them took is lost
AceStepHandler.initialize_service = lambda *args, **kwargs: GenerationThread._pool.submit(_load, *args, **kwargs).result()

from acestep.api_server import main  # noqa: E402

if __name__ == "__main__":
    main()

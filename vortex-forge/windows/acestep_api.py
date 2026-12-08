"""Starts ACE-Step's API server with settings that fit the installed GPU.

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

from acestep.gpu_config import get_gpu_config  # noqa: E402

gpu = get_gpu_config()
if not gpu.init_lm_default and gpu.quantization_default:
    os.environ.setdefault("ACESTEP_INIT_LLM", "false")
    os.environ.setdefault("ACESTEP_OFFLOAD_TO_CPU", "true")
    os.environ.setdefault("ACESTEP_OFFLOAD_DIT_TO_CPU", "true")

    from acestep.handler import AceStepHandler

    _initialize_service = AceStepHandler.initialize_service

    def initialize_service(self, *args, quantization=None, **kwargs):
        return _initialize_service(self, *args, quantization=quantization or "int8_weight_only", **kwargs)

    AceStepHandler.initialize_service = initialize_service
    print(f"[Vortex Forge] {gpu.gpu_memory_gb:.1f} GB GPU ({gpu.tier}): INT8 weights, CPU offload, no language model")

from acestep.api_server import main  # noqa: E402

if __name__ == "__main__":
    main()

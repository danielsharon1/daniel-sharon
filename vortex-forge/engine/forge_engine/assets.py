"""Files too big for the repository: the note model and the instrument sounds. Install-VortexForge.ps1 downloads them."""
from __future__ import annotations

import os
import sys
from pathlib import Path


def asset(name: str) -> Path | None:
    """The file or folder, or None if it isn't installed."""
    here = Path(sys.executable).parent if getattr(sys, "frozen", False) else Path(__file__).parent.parent
    for base in (os.environ.get("FORGE_ASSETS"), here / "assets"):
        if base and (found := Path(base) / name).exists():
            return found
    return None

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Callable

from ..lyrics import ParsedSong
from ..models import GenerateRequest, RemixRequest, RepaintRequest

Progress = Callable[[float, str], None]


class ProviderError(RuntimeError):
    pass


@dataclass
class Track:
    path: str
    duration_s: float | None = None
    bpm: float | None = None
    key_scale: str | None = None
    seed: int | str | None = None
    caption: str = ""
    lyrics: str = ""
    extra: dict = field(default_factory=dict)

    def to_dict(self) -> dict:
        return asdict(self)


class MusicProvider(ABC):
    """A music model backend. Implementations block until audio is on disk."""
    name: str = "base"

    def capabilities(self) -> set[str]:
        return {"generate"}

    def health(self) -> dict:
        return {"ok": True}

    @abstractmethod
    def generate(self, req: GenerateRequest, song: ParsedSong | None, caption: str,
                 out_dir: Path, progress: Progress) -> list[Track]: ...

    def remix(self, req: RemixRequest, out_dir: Path, progress: Progress) -> list[Track]:
        raise ProviderError(f"{self.name} does not support remix")

    def repaint(self, req: RepaintRequest, out_dir: Path, progress: Progress) -> list[Track]:
        raise ProviderError(f"{self.name} does not support repaint")

    def render_instrument(self, audio_path: str, instrument: str, style: str, bpm: float,
                          out_dir: Path, progress: Progress) -> list[Track]:
        raise ProviderError(f"{self.name} does not support instrument rendering")

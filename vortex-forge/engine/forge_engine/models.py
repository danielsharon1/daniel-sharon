"""Request/response models shared by the REST API, the MCP bridge and providers."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class AudioRequest(BaseModel):
    # The Cubase project's rate: the audio is converted to it. None = as the model wrote it (48 kHz).
    sample_rate: int | None = Field(default=None, ge=8000, le=384000)
    # Tonal balance, width and loudness moved toward released songs of the genre (master.py). Not for repaint.
    finish: bool = True


class GenerateRequest(AudioRequest):
    """Create a new track.

    simple:   `description` only ("dark psytrance with a female vocal") - the
              model writes lyrics and expands the style itself.
    advanced: `style` + optional structured `lyrics` (Chorus:/Verse:/[Intro] ...).
    """
    mode: Literal["simple", "advanced"] = "simple"
    description: str = ""
    style: str = ""
    lyrics: str = ""
    instrumental: bool = False
    title: str = ""
    duration_s: float | None = Field(default=None, ge=10, le=600)
    bpm: float | None = Field(default=None, ge=30, le=300)            # exactly this tempo
    project_bpm: float | None = Field(default=None, ge=10, le=400)    # no bpm given: this one, if it suits the genre
    key_scale: str | None = None
    vocal_gender: Literal["male", "female"] | None = None
    vocal_language: str | None = None   # e.g. "he"; None: told from the lyrics
    variations: int = Field(default=2, ge=1, le=4)
    seed: int | None = None

    @model_validator(mode="after")
    def _check(self):
        if self.mode == "simple" and not self.description.strip():
            raise ValueError("simple mode needs a description, e.g. 'uplifting psytrance'")
        if self.mode == "advanced" and not (self.style.strip() or self.lyrics.strip()):
            raise ValueError("advanced mode needs a style, lyrics, or both")
        return self


class RemixRequest(AudioRequest):
    """Re-imagine an existing audio file in another style (Suno's 'Cover')."""
    source_path: str
    style: str
    lyrics: str = ""                    # as in GenerateRequest; empty = instrumental
    strength: float = Field(default=0.5, ge=0.0, le=1.0)   # 1 = stay close to the source, 0 = only loosely based on it
    duration_s: float | None = Field(default=None, ge=10, le=600)
    bpm: float | None = Field(default=None, ge=30, le=300)            # the source's tempo; None = heard in it
    keep_tempo: bool = False            # otherwise the remix is played at a tempo of its new genre
    title: str = ""
    variations: int = Field(default=2, ge=1, le=4)
    seed: int | None = None


class RepaintRequest(AudioRequest):
    """Regenerate only a time range of a track (Suno's 'Replace Section')."""
    source_path: str
    start_s: float = Field(ge=0)
    end_s: float
    style: str = ""
    lyrics: str = ""
    variations: int = Field(default=1, ge=1, le=4)
    seed: int | None = None


class Hum2MidiRequest(AudioRequest):
    audio_path: str
    instrument: str = "piano"
    bpm: float = Field(default=120, ge=30, le=300)
    quantize_grid: float | None = 0.25       # in beats; None = no quantise
    start_beat: float | None = None          # the song position where the recording began, if the project was playing
    snap_key: bool = True
    # Optional: also ask the music model for an audio performance on that instrument.
    render_audio: bool = False
    render_style: str = ""


class JobState(BaseModel):
    id: str
    kind: str
    status: Literal["queued", "running", "done", "error"]
    progress: float = 0.0
    message: str = ""
    request: dict = {}
    result: dict | None = None
    error: str | None = None
    created_at: float
    finished_at: float | None = None

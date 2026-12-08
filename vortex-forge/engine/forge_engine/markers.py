"""Section markers as a MIDI file.

Cubase can import markers from a MIDI file into the project's marker track
(MIDI-file import preference "Import Markers"), which lets the plugin label
Intro / Verse / Chorus positions in the project. The same data is also
returned as JSON so the Copilot can place markers through its own channel.
"""
from __future__ import annotations

from pathlib import Path

from .lyrics import ParsedSong


def write_marker_midi(song: ParsedSong, path: str | Path, bpm: float, ppq: int = 480) -> Path:
    import mido

    mid = mido.MidiFile(ticks_per_beat=ppq, type=1)
    tr = mido.MidiTrack()
    tr.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(bpm), time=0))
    tr.append(mido.MetaMessage("time_signature", numerator=4, denominator=4, time=0))
    last = 0
    for s in song.sections:
        tick = int(round(s.start_s * bpm / 60 * ppq))
        tr.append(mido.MetaMessage("marker", text=s.label, time=tick - last))
        last = tick
    end_tick = int(round((song.sections[-1].end_s if song.sections else 0) * bpm / 60 * ppq))
    tr.append(mido.MetaMessage("end_of_track", time=max(0, end_tick - last)))
    mid.tracks.append(tr)
    path = Path(path)
    mid.save(str(path))
    return path

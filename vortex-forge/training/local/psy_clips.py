"""psy_clips.py: training clips of psytrance kick and bass from Daniel's own copies of the artists he named (2026-12-11:
"the artists' tracks", for his private use). From each track, the two 30-second stretches where the kick and bass drive
hardest (low-band energy, past the intro), as 320 kb/s MP3 (small enough to upload), plus dataset_psy.json in the
trainer's format. Instrumental: the lyrics are "[Instrumental]".

    python psy_clips.py   -> D:/vf-build/train/psy/audio/*.mp3, D:/vf-build/train/psy/dataset_psy.json
"""
import json
import re
import subprocess
from pathlib import Path

import librosa
import numpy as np

SRC = Path("D:/tidal download music")
TRACKS = (sorted((SRC / "astrix").rglob("*.wav")) + sorted((SRC / "vini vici").rglob("*.wav"))
          + sorted((SRC / "infected mushroom" / "IM21, Pt.1").glob("*.wav"))
          + sorted((SRC / "infected mushroom" / "More than Just a Name").glob("*.wav"))
          + sorted((SRC / "סט יום העצמאות - ROOFTOP").glob("Divine Moments of Truth*.wav")))
SKIP = ("Acoustic", "Megamix")          # not full-on psy
OUT = Path("D:/vf-build/train/psy")
SECONDS, PER_TRACK = 30, 2
CAPTION = ("Psytrance at {bpm} BPM, instrumental. A punchy kick that is bright and deep at once, and a rolling bassline "
           "locked between the kicks, tight and loud in the low end; {mood}. Driving hi-hats, festival energy, "
           "a modern, powerful mix.")


def slug(p):
    return re.sub(r"[^A-Za-z0-9]+", "_", p.stem).strip("_")[:40]


def main():
    (OUT / "audio").mkdir(parents=True, exist_ok=True)
    samples, seen = [], set()
    for t in TRACKS:
        if any(s in t.name for s in SKIP) or t.name in seen:
            continue
        seen.add(t.name)
        y, sr = librosa.load(str(t), sr=22050, mono=True)
        if len(y) < sr * 120:
            continue
        tempo = float(np.atleast_1d(librosa.beat.beat_track(y=y, sr=sr)[0])[0])
        while tempo < 125:
            tempo *= 2                   # half-time reading
        while tempo > 160:
            tempo /= 2
        bpm = int(round(tempo))
        # low band (kick + bass) energy per second, and the high band for a brighter or darker description
        S = np.abs(librosa.stft(y, n_fft=2048, hop_length=512))
        f = librosa.fft_frequencies(sr=sr, n_fft=2048)
        fps = sr / 512
        low = S[f < 150].sum(0)
        high = S[f > 4000].sum(0)
        sec = int(len(y) / sr)
        low_s = np.array([low[int(i * fps):int((i + 1) * fps)].mean() for i in range(sec)])
        high_s = np.array([high[int(i * fps):int((i + 1) * fps)].mean() for i in range(sec)])
        win = np.convolve(low_s, np.ones(SECONDS) / SECONDS, mode="valid")   # mean over each 30 s window
        win[: int(0.15 * sec)] = -1      # past the intro
        win[max(0, sec - SECONDS - 20):] = -1   # and before the outro
        starts = []
        for s in np.argsort(-win):
            if win[s] < 0:
                break
            if all(abs(s - o) >= SECONDS for o in starts):
                starts.append(int(s))
            if len(starts) == PER_TRACK:
                break
        for k, s in enumerate(starts):
            name = f"{slug(t)}_{k}"
            if name in {x["filename"][:-4] for x in samples}:
                name += "b"
            dest = OUT / "audio" / f"{name}.mp3"
            if not dest.exists():
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", str(s), "-t", str(SECONDS), "-i", str(t),
                                "-ar", "48000", "-ac", "2", "-b:a", "320k", str(dest)], check=True)
            bright = high_s[s:s + SECONDS].mean() / max(1e-9, high_s.mean())
            mood = ("bright, shimmering top end with acid leads" if bright > 1.1 else
                    "dark, hypnotic atmosphere with tense synth stabs" if bright < 0.9 else
                    "uplifting melodic leads over the groove")
            samples.append({"filename": dest.name, "audio_path": str(dest), "caption": CAPTION.format(bpm=bpm, mood=mood),
                            "lyrics": "[Instrumental]", "genre": "psytrance", "bpm": bpm, "keyscale": "",
                            "timesignature": "4", "duration": SECONDS, "is_instrumental": True, "language": "unknown",
                            "song": t.stem, "lyrics_from": "instrumental"})
            print(name, bpm, f"start {s}s", f"bright {bright:.2f}", flush=True)
    json.dump({"samples": samples}, open(OUT / "dataset_psy.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(len(samples), "clips from", len(seen), "tracks")


if __name__ == "__main__":
    main()

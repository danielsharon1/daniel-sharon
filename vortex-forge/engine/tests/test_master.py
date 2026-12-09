"""Finishing a track toward released songs of its genre."""
import numpy as np
import soundfile
from scipy.signal import butter, sosfilt

from forge_engine import master
from forge_engine.genres import find_genre

RATE = 48000


def muddy(seconds=20, channels=2, seed=1):
    """Noise with too much 250-500 Hz and too little air, as the model's mixes have."""
    rng = np.random.default_rng(seed)
    x = rng.normal(size=(seconds * RATE, channels)) * 0.02
    x += sosfilt(butter(2, [250, 500], "bandpass", fs=RATE, output="sos"), rng.normal(size=(seconds * RATE, channels)), axis=0) * 0.3
    x = sosfilt(butter(2, 6000, fs=RATE, output="sos"), x, axis=0)
    return x * 0.2 / x.std()                      # about -14 LUFS


def test_moves_the_balance_toward_the_genre_and_never_clips(tmp_path):
    path = tmp_path / "a.wav"
    soundfile.write(path, muddy(), RATE, subtype="PCM_16")
    t = master.target(find_genre("house"))
    before = master.bands(soundfile.read(path, always_2d=True)[0].mean(1), RATE) - t["band"]
    assert master.finish_file(path, find_genre("house"))
    y, rate = soundfile.read(path, always_2d=True)
    after = master.bands(y.mean(1), RATE) - t["band"]
    assert rate == RATE and y.shape[1] == 2
    assert np.abs(after[1:9]).mean() < np.abs(before[1:9]).mean()
    # Never louder than the genre, nor raised by more than MOST_UP; the limiter takes some off noise this dense.
    before_lufs, after_lufs = master.loudness(muddy(), RATE), master.loudness(y, RATE)
    assert before_lufs - 4 < after_lufs < min(t["lufs"], master.LOUDEST, before_lufs + master.MOST_UP) + 0.2
    assert np.abs(y).max() <= master.CEILING + 1e-3


def test_mono_files_and_quiet_genres(tmp_path):
    path = tmp_path / "m.wav"
    soundfile.write(path, muddy(channels=1), RATE)
    assert master.finish_file(path, find_genre("trap"))
    assert soundfile.read(path, always_2d=True)[0].shape[1] == 1
    assert not master.finish_file(path, find_genre("film score"))       # not mixed loud: left as it is
    assert not master.finish_file(path, None)
    assert master.target(find_genre("neurofunk")) is master.TARGETS["drum-and-bass"]


def test_loudness_meter_agrees_with_the_standard():
    # A 1 kHz sine at -20 dBFS on one channel reads -23.0 LUFS in BS.1770 (its K-weighting adds about 0.7 dB at 1 kHz).
    t = np.arange(10 * RATE) / RATE
    x = np.stack([0.1 * np.sin(2 * np.pi * 1000 * t), np.zeros_like(t)], 1)
    assert abs(master.loudness(x, RATE) - (-23.0 + 0.0)) < 0.3

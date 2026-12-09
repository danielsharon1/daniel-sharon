"""realsongs.py understand|align|build: a training set from Daniel's own recorded songs (his YouTube channel).

understand  wav/<id>.wav -> und/<id>.json: ACE-Step's own labeler (caption, bpm, key), GPU.
align       wav/<id>.wav -> asr/<id>.json: vocals separated, ivrit-ai Whisper with word times, CPU (evalvenv).
build       lyrics from the video descriptions lined up with those word times, cut into 20-60 s clips at line
            ends, how clearly each clip is sung measured -> dataset/ in the trainer's format."""
import json
import subprocess
import sys
import time
from pathlib import Path

HERE = Path("D:/vf-build/train/real")
WAV, UND, ASR = HERE / "wav", HERE / "und", HERE / "asr"


def understand():
    import os
    env = {**os.environ, "PATH": r"D:\vf-build\cpp\env\Library\bin;" + os.environ["PATH"]}
    UND.mkdir(exist_ok=True)
    for f in sorted(WAV.glob("*.wav")):
        out = UND / f"{f.stem}.json"
        if out.exists():
            continue
        t0 = time.time()
        p = subprocess.run(["D:/vf-build/cpp/acestep.cpp/build-vk/ace-understand.exe", "--models", str(HERE / "und/models"),
                            "--src-audio", str(f), "--vae-chunk", "256", "-o", str(out)], capture_output=True, env=env)
        print(f.stem, "ok" if out.exists() else "FAILED " + p.stderr.decode("utf-8", "replace")[-300:],
              f"{time.time() - t0:.0f}s", flush=True)


def align():
    sys.path.insert(0, "D:/vf-build/eval")
    import hejudge
    hejudge.heard(__import__("numpy").zeros(16000, "float32"))       # loads the recogniser
    ASR.mkdir(exist_ok=True)
    for f in sorted(WAV.glob("*.wav")):
        out = ASR / f"{f.stem}.json"
        if out.exists():
            continue
        t0 = time.time()
        voc = hejudge.vocals(str(f))
        segs, _ = hejudge._asr.transcribe(voc, language="he", beam_size=5, word_timestamps=True,
                                          condition_on_previous_text=False, vad_filter=True)
        words = [{"w": w.word, "s": round(w.start, 2), "e": round(w.end, 2), "p": round(w.probability, 2)}
                 for s in segs for w in (s.words or [])]
        out.write_text(json.dumps({"words": words, "text": " ".join(x["w"] for x in words)}, ensure_ascii=False),
                       encoding="utf-8")
        print(f.stem, len(words), "words", f"{time.time() - t0:.0f}s", flush=True)


HELD_OUT = {"8Zf1Zq9D83k", "Z5PjyzgAS6g"}     # עף על החיים שלי, צבא העם: never trained on, they measure the layer
MAX_S, MIN_S = 55.0, 12.0                       # clip length (the notebook reads at most 60 s)
LANGS = ("Spanish|English|Portuguese|French|Arabic|Italian|German|Japanese|Korean|Chinese|Mandarin|Russian|"
         "Turkish|Hindi|Greek|Persian|Dutch|Polish|Swedish|Ukrainian|Romanian")


def norm_letters(text):
    import re
    return re.sub("[^א-ת]", "", text).translate(str.maketrans("ךםןףץ", "כמנפצ"))


def caption_of(und):
    """ACE-Step's own description of the song, with the language it guessed set right."""
    import re
    c = und.get("caption", "").strip()
    c = re.sub(rf"\b(?:{LANGS})(?=[\s-](?:language|lyrics|vocals?|rap|verses?|chorus|singing|flow)\b)", "Hebrew", c)
    c = re.sub(rf"\b(in|into)\s+(?:{LANGS})\b", r"\1 Hebrew", c)
    c = re.sub(rf"\b(?:{LANGS})\b", "Hebrew", c)
    sentences = re.split(r"(?<=[.!?])\s+", c)
    out = ""
    for s in sentences:
        if len(out) + len(s) > 450:
            break
        out = (out + " " + s).strip()
    if "Hebrew" not in out:
        out += " The vocals are in Hebrew."
    return out


def lyric_lines(song):
    """[(label, line)] in the order written in the video description; a section that repeats is a chorus."""
    texts = ["\n".join(sec) for sec in song["sections"]]
    out = []
    for t in texts:
        label = "Chorus" if texts.count(t) > 1 else "Verse"
        out += [(label, line) for line in t.split("\n") if norm_letters(line)]
    return out


def similar(a, b):
    """1 - letter edit distance / the longer word."""
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return 1 - prev[-1] / max(1, len(a), len(b))


def line_times(lines, words):
    """Start and end of each written line, from the recogniser's word times. The written words and the heard words
    are lined up in order (a global alignment): a chorus written twice but sung three times leaves one sung
    chorus unmatched instead of pulling the written lines out of place."""
    LW = [(i, norm_letters(t)) for i, (_, line) in enumerate(lines) for t in line.split() if norm_letters(t)]
    AW = [(k, norm_letters(w["w"])) for k, w in enumerate(words) if norm_letters(w["w"])]
    n, m = len(LW), len(AW)
    SKIP_L, SKIP_A = -0.5, -0.4                          # a written word not sung; a sung word not written
    score = [[0.0] * (m + 1) for _ in range(n + 1)]
    move = [[0] * (m + 1) for _ in range(n + 1)]         # 1 match, 2 skip written, 3 skip sung
    for i in range(1, n + 1):
        score[i][0], move[i][0] = score[i - 1][0] + SKIP_L, 2
    for j in range(1, m + 1):
        score[0][j], move[0][j] = score[0][j - 1] + SKIP_A, 3
    for i in range(1, n + 1):
        a = LW[i - 1][1]
        si, sp = score[i], score[i - 1]
        for j in range(1, m + 1):
            b = AW[j - 1][1]
            d = sp[j - 1] + (2 * similar(a, b) - 1 if abs(len(a) - len(b)) <= 4 else -1.0)
            u, l = sp[j] + SKIP_L, si[j - 1] + SKIP_A
            if d >= u and d >= l:
                si[j], move[i][j] = d, 1
            elif u >= l:
                si[j], move[i][j] = u, 2
            else:
                si[j], move[i][j] = l, 3
    hit = [[] for _ in lines]
    i, j = n, m
    while i > 0 and j > 0:
        mv = move[i][j]
        if mv == 1:
            if similar(LW[i - 1][1], AW[j - 1][1]) >= 0.5:
                w = words[AW[j - 1][0]]
                hit[LW[i - 1][0]] += [w["s"], w["e"]]
            i, j = i - 1, j - 1
        elif mv == 2:
            i -= 1
        else:
            j -= 1
    total = [sum(1 for x in LW if x[0] == k) for k in range(len(lines))]
    out = []
    for k, h in enumerate(hit):
        ok = len(h) // 2 >= max(1, 0.4 * total[k]) and max(h, default=0) - min(h, default=0) < 12
        out.append((min(h), max(h), len(h) / 2 / max(1, total[k])) if ok else None)
    return out


def asr_lines(words):
    """Lines from the recogniser's words alone: a new line after a pause or 7 words."""
    lines, times, cur = [], [], []
    for w in words:
        if cur and (w["s"] - cur[-1]["e"] > 0.45 or len(cur) >= 7):
            lines.append(("Verse", " ".join(x["w"].strip() for x in cur)))
            times.append((cur[0]["s"], cur[-1]["e"], 1.0))
            cur = []
        cur.append(w)
    if cur:
        lines.append(("Verse", " ".join(x["w"].strip() for x in cur)))
        times.append((cur[0]["s"], cur[-1]["e"], 1.0))
    return lines, times


def chunks(lines, times, words):
    """Runs of timed lines, MIN_S-MAX_S long, cut where a line ends. A run also ends where he sings something
    the description doesn't have (a chorus sung once more, an ad-lib): words heard between two placed lines."""
    def sung_between(a, b):
        return sum(1 for w in words if a + 0.2 < (w["s"] + w["e"]) / 2 < b - 0.2)

    out, cur = [], []
    for i, t in enumerate(times):
        if t is None:                                    # a line we can't place ends the run
            if cur:
                out.append(cur)
            cur = []
            continue
        if cur and (t[1] - times[cur[0]][0] > MAX_S or sung_between(times[cur[-1]][1], t[0]) >= 2):
            out.append(cur)
            cur = []
        cur.append(i)
    if cur:
        out.append(cur)
    return [c for c in out if times[c[-1]][1] - times[c[0]][0] >= MIN_S]


def build():
    import re
    sys.path.insert(0, "D:/vf-build/eval")
    import hejudge
    songs = {s["id"]: s for s in json.loads((HERE.parent / "yt/yt_songs.json").read_text(encoding="utf-8"))}
    for line in (HERE.parent / "yt/meta.jsonl").read_text(encoding="utf-8").splitlines():
        m = json.loads(line)                             # sung in Hebrew, but no lyrics in the description:
        af = ASR / f"{m['id']}.json"                     # the recogniser's words are the lyrics
        if m["id"] not in songs and af.exists() and len(json.loads(af.read_text(encoding="utf-8"))["words"]) >= 100:
            songs[m["id"]] = {"id": m["id"], "title": re.sub(r"\s*-\s*דניאל שרון\s*$", "", m["title"]), "asr": True}
    data = HERE / "dataset"
    (data / "audio").mkdir(parents=True, exist_ok=True)
    samples, held, report = [], [], []
    for sid, song in songs.items():
        af, uf = ASR / f"{sid}.json", UND / f"{sid}.json"
        if not (af.exists() and uf.exists() and (WAV / f"{sid}.wav").exists()):
            report.append(f"{sid} {song['title']}: not ready")
            continue
        words = json.loads(af.read_text(encoding="utf-8"))["words"]
        und = json.loads(uf.read_text(encoding="utf-8"))
        if song.get("asr"):
            lines, times = asr_lines(words)
        else:
            lines = lyric_lines(song)
            times = line_times(lines, words)
        placed = sum(t is not None for t in times)
        kept = []
        for k, c in enumerate(chunks(lines, times, words)):
            a, b = times[c[0]][0], times[c[-1]][1]
            before = [w["e"] for w in words if w["e"] < a - 0.1]       # the clip holds no word outside its lines
            after = [w["s"] for w in words if w["s"] > b + 0.1]
            t0 = max(0.0, a - 0.6, (max(before) + 0.05) if before else 0.0)
            t1 = min(b + 0.6, (min(after) - 0.05) if after else b + 0.6)
            t1 = min(t1, t0 + 59.5)
            text, prev = [], None
            for i in c:
                label, line = lines[i]
                if label != prev:
                    text += (["", f"[{label}]"] if text else [f"[{label}]"])
                    prev = label
                text.append(line)
            lyr = "\n".join(text)
            sung = " ".join(w["w"] for w in words if t0 <= (w["s"] + w["e"]) / 2 <= t1)
            wd, lt = hejudge.score(lyr, sung)
            name = f"{sid}_{k:02d}"
            row = {"name": name, "song": song["title"], "start": round(t0, 2), "end": round(t1, 2),
                   "lyrics": lyr, "words_heard": round(wd, 1), "letters_heard": round(lt, 1)}
            if lt < 60:                                  # text and singing don't match well enough: leave out
                report.append(f"   drop {name} {t1 - t0:4.0f}s letters {lt:5.1f}")
                continue
            kept.append(row)
            if sid in HELD_OUT:
                held.append({**row, "caption": caption_of(und), "bpm": und.get("bpm"), "keyscale": und.get("keyscale", "")})
                continue
            flac = data / "audio" / f"{name}.flac"
            subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{t0:.2f}", "-t", f"{t1 - t0:.2f}",
                            "-i", str(WAV / f"{sid}.wav"), "-af", f"afade=t=in:d=0.02,afade=t=out:st={t1 - t0 - 0.05:.2f}:d=0.05",
                            "-ar", "48000", "-ac", "2", str(flac)], check=True)
            bpm = und.get("bpm")
            samples.append({"filename": flac.name, "audio_path": f"audio/{flac.name}", "caption": caption_of(und),
                            "lyrics": f"# Languages\nhe\n\n# Lyric\n{lyr}<|endoftext|>", "genre": "",
                            "bpm": int(float(bpm)) if bpm and re.fullmatch(r"[\d.]+", str(bpm)) else None,
                            "keyscale": und.get("keyscale", "") or "", "timesignature": str(und.get("timesignature", "") or ""),
                            "duration": round(t1 - t0, 2), "is_instrumental": False, "language": "he",
                            "letters_heard": None if song.get("asr") else row["letters_heard"], "song": song["title"],
                            "lyrics_from": "recogniser" if song.get("asr") else "description"})
        mean = sum(r["letters_heard"] for r in kept) / len(kept) if kept else 0
        report.append(f"{sid} {song['title']}: {placed}/{len(lines)} lines placed, {len(kept)} clips, "
                      f"{sum(r['end'] - r['start'] for r in kept):.0f}s, "
                      + ("lyrics from the recogniser" if song.get("asr") else f"letters heard {mean:.1f}")
                      + (" (held out)" if sid in HELD_OUT else ""))
    (data / "dataset.json").write_text(json.dumps({"samples": samples}, ensure_ascii=False, indent=1), encoding="utf-8")
    (data / "heldout.json").write_text(json.dumps(held, ensure_ascii=False, indent=1), encoding="utf-8")
    print("\n".join(report))
    v = [s["letters_heard"] for s in samples if s["letters_heard"] is not None]
    if samples:
        print(f"training: {len(samples)} clips, {sum(s['duration'] for s in samples) / 60:.1f} min "
              f"({len(v)} with written lyrics: letters heard {sum(v) / max(1, len(v)):.1f} on average) | "
              f"held out: {len(held)} clips, letters heard {sum(h['letters_heard'] for h in held) / max(1, len(held)):.1f}")


if __name__ == "__main__":
    {"understand": understand, "align": align, "build": build}[sys.argv[1]]()

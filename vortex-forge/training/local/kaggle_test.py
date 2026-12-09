"""kaggle_test.py: wait for Kaggle's hebrew-lora.zip in Downloads, take out four of its layers, and judge each on the
held-out songs with compare.py (3 seeds). The zip and the layers are deleted afterwards by hand, once the numbers are in.

    python kaggle_test.py [hours_to_wait]
"""
import os
import subprocess
import sys
import time
import zipfile
from pathlib import Path

DOWNLOADS = Path(r"C:\Users\דניאל שרון\Downloads")
SIZE = 614790383                                       # hebrew-lora.zip as Kaggle lists it
DEST = Path("D:/vf-build/train/kaggle")
ROUNDS = (20, 40, 60, 80)
PY = "D:/vf-build/evalvenv/Scripts/python.exe"
COMPARE = "D:/vf-build/train/real/compare.py"


def wait_for_zip(hours):
    end = time.time() + hours * 3600
    while time.time() < end:
        for z in DOWNLOADS.glob("hebrew-lora*.zip"):
            if z.stat().st_size == SIZE:
                return z
        time.sleep(15)
    return None


def take_layers(z):
    DEST.mkdir(parents=True, exist_ok=True)
    names = []
    with zipfile.ZipFile(z) as zf:
        for info in zf.infolist():
            parts = Path(info.filename).parts
            if not parts or ".." in parts or Path(info.filename).is_absolute():
                continue
            top = parts[0]
            wanted = top == "train.log" or (top.startswith("epoch_") and int(top.split("_")[1]) in ROUNDS
                                            and len(parts) == 2 and parts[1] in ("adapter_model.safetensors",
                                                                                 "adapter_config.json"))
            if wanted:
                zf.extract(info, DEST)
                if top not in names and top.startswith("epoch_"):
                    names.append(top)
    return sorted(names, key=lambda n: int(n.split("_")[1]))


def main(hours=14.0):
    z = wait_for_zip(float(hours))
    if not z:
        print("no zip after", hours, "hours", flush=True)
        return
    print("zip arrived:", z.name, flush=True)
    names = take_layers(z)
    print("layers:", names, flush=True)
    env = {**os.environ, "VF_SEEDS": "11,22,33", "PYTHONIOENCODING": "utf-8"}
    for n in names:
        tag = "kaggle_r" + n.split("_")[1]
        p = subprocess.run([PY, COMPARE, tag, str(DEST), n], env=env, capture_output=True, text=True,
                           encoding="utf-8", errors="replace")
        lines = (p.stdout + p.stderr).strip().splitlines()
        fails = [x for x in lines if "FAILED" in x]
        print(f"{n}: {lines[-1] if lines else 'no output'}" + (f"  ({len(fails)} takes failed)" if fails else ""),
              flush=True)


if __name__ == "__main__":
    main(*sys.argv[1:])

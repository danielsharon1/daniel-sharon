#!/usr/bin/env bash
# Test the Kaggle run 7 layers (run 2's data, lyric encoder trained too, at 1x and 3x the learning rate) against the
# Hebrew layer of run 2. Usage: bash test_run7.sh D:/vf-build/train/kaggle_v7  (one folder per layer: enc1_e80, enc3_e80)
set -e
cd "$(dirname "$0")"
PY=D:/vf-build/evalvenv/Scripts/python.exe
export PYTHONIOENCODING=utf-8 VF_LONGER=1.5
DIR=$1
for path in "$DIR"/*/; do
  name=$(basename "$path")
  VF_SET=khtest VF_SEEDS=11,22,33,44,55 $PY compare.py "kh7_$name" "$DIR" "$name" 2>&1 | tail -1
  VF_SET=heldout $PY compare.py "held7_$name" "$DIR" "$name" 2>&1 | tail -1
  VF_SET=wordtest VF_SEEDS=11,22 $PY compare.py "word7_$name" "$DIR" "$name" 2>&1 | tail -1
done
$PY -I -X utf8 wordhits.py kh_hebrew80 $(cd compare && ls -d kh7_* | sort)

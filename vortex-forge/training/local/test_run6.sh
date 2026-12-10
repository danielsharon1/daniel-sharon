#!/usr/bin/env bash
# Test the Kaggle run 6 layers (Hebrew script, plain and with partial niqqud) against the Hebrew layer of run 2.
# Usage: bash test_run6.sh D:/vf-build/train/kaggle_v6   (holds one folder per layer: epoch_80_..._hebrew, ..._hebniq)
set -e
cd "$(dirname "$0")"
PY=D:/vf-build/evalvenv/Scripts/python.exe
export PYTHONIOENCODING=utf-8 VF_LONGER=1.5
DIR=$1
for path in "$DIR"/*/; do
  name=$(basename "$path")
  tag=${name##*_}                                     # hebrew or hebniq
  ep=$(echo "$name" | sed -E 's/^epoch_([0-9]+).*/\1/')
  t="${tag}${ep}"
  VF_SET=khtest VF_SEEDS=11,22,33,44,55 $PY compare.py "kh6_$t" "$DIR" "$name" 2>&1 | tail -1
  if [ "$tag" = hebniq ]; then
    VF_SET=khtest VF_SEEDS=11,22,33,44,55 VF_LYRICS=niq5 $PY compare.py "kh6_${t}_niq5" "$DIR" "$name" 2>&1 | tail -1
  fi
  VF_SET=heldout $PY compare.py "held6_$t" "$DIR" "$name" 2>&1 | tail -1
  VF_SET=wordtest VF_SEEDS=11,22 $PY compare.py "word6_$t" "$DIR" "$name" 2>&1 | tail -1
done
$PY -I -X utf8 wordhits.py kh_hebrew80 kh_hebrew80_niq5 $(cd compare && ls -d kh6_* | sort)

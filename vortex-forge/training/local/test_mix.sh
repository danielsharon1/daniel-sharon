#!/usr/bin/env bash
# Hard words in Latin letters inside the Hebrew lyric, with the run 2 Hebrew layer and the run 6 partial-niqqud layer.
set -e
cd "$(dirname "$0")"
PY=D:/vf-build/evalvenv/Scripts/python.exe
export PYTHONIOENCODING=utf-8 VF_LONGER=1.5 VF_SET=khtest VF_SEEDS=11,22,33,44,55
for f in mix mixs; do
  VF_LYRICS=$f $PY compare.py "kh_hebrew80_$f" D:/vf-build/train/kaggle epoch_80_loss_0.9044 2>&1 | tail -1
  VF_LYRICS=$f $PY compare.py "kh6_hebniq80_$f" D:/vf-build/train/kaggle_v6 epoch_80_loss_0.9005_hebniq 2>&1 | tail -1
done
$PY -I -X utf8 wordhits.py kh_hebrew80 kh_hebrew80_mix kh_hebrew80_mixs kh6_hebniq80 kh6_hebniq80_mix kh6_hebniq80_mixs

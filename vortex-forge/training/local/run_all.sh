#!/usr/bin/env bash
# run_all.sh: after prep.py, checks resume and that ace-synth loads a layer, then trains the Hebrew layer (run1).
# Each step prints a STEP line; any failure prints FAILED and stops.
cd /d/vf-build/train/xl || exit 1
PY=/c/VortexForge/ACE-Step-1.5/.venv/Scripts/python
COMMON="--checkpoint-dir D:/vf-build/train/xl/ckpt --model-variant acestep-v15-xl-sftturbo50 --fp32"
fail() { echo "FAILED: $*"; exit 1; }

until grep -qE "tensors in|Traceback" prep.log; do sleep 10; done
n=$(ls tensors/*.pt 2>/dev/null | grep -vc '\.tmp\.pt$')
grep -q Traceback prep.log && fail "prep crashed"
[ "$n" -ge 58 ] || fail "only $n tensors"
echo "STEP prep: $n tensors"

rm -rf out_resume
$PY -X utf8 -u streamtrain.py $COMMON --dataset-dir tensors_mini --output-dir out_resume --epochs 1 --save-every 1 --accum 2 > resume1.log 2>&1 || fail "resume part 1"
$PY -X utf8 -u streamtrain.py $COMMON --dataset-dir tensors_mini --output-dir out_resume --epochs 2 --save-every 1 --accum 2 --resume > resume2.log 2>&1 || fail "resume part 2"
grep -q "resumed after epoch 1" out_resume/train.log && grep -q "^epoch 2 loss" out_resume/train.log || fail "resume did not carry on"
echo "STEP resume: ok ($(grep '^epoch' out_resume/train.log | tr '\n' ' '))"

A=$(ls -d out_resume/checkpoints/epoch_2_* | head -1)
mkdir -p synthtest && rm -f synthtest/req*
cat > synthtest/req.json <<EOF
{"caption": "Hebrew rap over a lo-fi beat", "lyrics": "[Verse]\nבדיקה אחת שתיים", "bpm": 90, "duration": 10,
 "vocal_language": "he", "seed": 1, "output_format": "wav16", "synth_model": "acestep-v15-xl-sftturbo50-Q4_K_M.gguf",
 "peak_clip": 0, "adapter": "$(basename "$A")", "adapter_scale": 1.0}
EOF
(cd synthtest && PATH="/d/vf-build/cpp/env/Library/bin:$PATH" /d/vf-build/cpp/acestep.cpp/build-vk/ace-synth.exe \
  --models C:/VortexForge/models --vae-chunk 256 --adapters "D:/vf-build/train/xl/out_resume/checkpoints" \
  --request req.json > synth.log 2>&1)
grep -i "adapter" synthtest/synth.log | tail -4
ls synthtest/req*.wav >/dev/null 2>&1 || fail "ace-synth made no audio with the layer"
echo "STEP synth: ace-synth played a take with the layer"

echo "STEP train: started $(date +%T)"
$PY -X utf8 -u streamtrain.py $COMMON --dataset-dir tensors --output-dir run1 --epochs 40 --save-every 5 --resume > run1.log 2>&1
rc=$?
grep -q "^done" run1.log || fail "training stopped (exit $rc): $(tail -2 run1.log | tr '\n' ' ')"
echo "STEP train: done $(date +%T)"

# Training our own layer on the music model (feasibility, 2026-12-09)

Daniel wants the model itself to get better, for free, and is fine with training only on his own music.

## What can and cannot be trained

- **From scratch: no.** A music model learns instruments, harmony and singing from millions of songs and thousands of
  GPU-days. No free or home setup comes near that, and a few dozen tracks cannot teach a model to make music.
- **A LoRA on top of ACE-Step 1.5 XL: yes.** A LoRA is a small trained layer (tens of MB) added to the model. ACE-Step's
  code is MIT, so the layer is ours to keep and use.
  - ACE-Step ships its own trainer (Side-Step, `train.py` in `C:\VortexForge\ACE-Step-1.5`). It knows the XL variants
    (`xl_turbo`, `xl_sft`, `xl_base`) and trains in fp16 on GPUs without bf16.
  - The installed runner (`ace-synth --adapters <dir>`, request field `adapter`) loads a PEFT LoRA. It merges the LoRA into
    the 4-bit model when it loads, so tracks take no longer to make.

## Where to train for free

- This PC's GTX 1650 SUPER (4 GB) can run the model but not train it.
- **Kaggle notebooks:** about 30 GPU hours a week, sessions of up to 12 hours, two T4 cards of 16 GB each for
  phone-verified accounts (not in Kaggle's own docs; check in the account). Internet in a notebook needs the same verification.
- **Fit:** ACE-Step's tutorial calls 16 GB the minimum (2B model, full songs); XL is larger. Training should fit on one T4
  with clips of 30 to 45 s, batch 1, gradient checkpointing, an 8-bit optimizer, rank 16 to 32 and the encoders offloaded.
  This is unproven: fp16 on a model trained in bf16 can overflow, so a one-hour trial run comes first.
- **Time:** a rough estimate is 1 to 3 s a step on a T4, so about 150 clips × 100 epochs comes to 4 to 12 hours. The trainer
  resumes from checkpoints, so a run can span several sessions.
- Google Colab's free T4 is a fallback, with shorter and less predictable sessions.

## First layer: clearer Hebrew (no outside music needed)

The layer trains on the model's own best Hebrew. No songs by others are used.

1. Write about 100 sets of original Hebrew lyrics, a verse and a chorus each, in the six Israeli styles we test.
2. On this PC overnight, make about 400 clips of 40 s from them. A clip takes about 20 s, plus about 30 s to score it with
   `hejudge.py`.
3. Keep the clips where the Hebrew recogniser hears at least about 92% of the letters, about a third of them, labelled with
   their lyrics and style.
4. On Kaggle, average `xl_turbo` and `xl_sft` into the same sftturbo50 we run, and train the LoRA on it with the turbo schedule.
5. Judge it on lyrics it never saw: six styles × three seeds, with and without the layer, through the installed 4-bit runner.
   Also check that English and instrumental scores don't drop. Keep it only if the Hebrew is clearer.

This sharpens what the model already does well (clips at 95% become usual instead of rare). It does not teach it what it
cannot do at all.

## Second layer: Daniel's sound

- Train the same way on Daniel's own tracks, about 20 or more, as WAV with their style and any lyrics. It teaches his sound
  (kick, bass, textures).
- With few tracks it can start copying them: watch for that when judging.

## What is needed from Daniel

- A free Kaggle account, phone-verified. He signs in himself. For the CLI he puts the API token file in place himself
  (`%USERPROFILE%\.kaggle\kaggle.json`).
- The PC's GPU for one night of making clips, with Cubase closed.

## Status: first layer ready to train (2026-12-09)

- **Lyrics:** Daniel's own Hebrew songs, read from his Suno library (9 songs; his YouTube channel is not visible without his
  sign-in). The song that names him is left out. Two songs (בונה חלון, צעד קטן) are held out: the layer never hears them,
  they measure it afterwards.
- **Clips** (`D:\vf-build\train\heclips.py`): the songs are cut into 35 pieces of 4 to 12 lines. Each training piece is sung 8
  times by the installed model (sftturbo50 Q4_K_M) in the six Israeli styles, 30 to 60 s each; the held-out pieces 3 times.
  `hejudge` scores each take. A take is kept if 92% of its letters are heard, or if it is one of its piece's two best and
  at least 85% are heard. Of 240 training takes (70.5% of letters heard on average), 54 were kept: 91.1% on average, 22 at
  92% or more, 28 of the 30 training pieces, 36 minutes in all. Pop, boom bap, psytrance and rock make up most of them; the
  model sings drill and ballads less clearly (5 and 1 kept). The held-out takes average 65.4%: the number the layer must raise.
  Upload: `Documents\VortexForge\אימון\vf-hebrew-clips.zip` (187 MB, FLAC).
- **Notebook** (`training/kaggle_hebrew_lora.ipynb`, written by `training/make_notebook.py`):
  - builds sftturbo50 from the official MIT weights (`ACE-Music/acestep-v15-xl-turbo` and `-xl-sft`, averaged 50/50 shard by
    shard: the rule of the published merge);
  - turns the clips into tensors, trains a rank-32 LoRA (fp16, AdamW8bit, encoder offloaded, gradient checkpointing) for up to
    120 rounds (10 hours at most) with a checkpoint every 20, stops at once if the loss turns NaN, retries once smaller if
    memory runs out;
  - leaves `hebrew-lora.zip` (the last layer, the checkpoints, the log) in the run's Output. The checkpoint chosen is the one
    that does best on the held-out songs: with about 50 clips, later rounds may learn the clips by heart.
- **Checked here** (`D:\vf-build\train\nbtest.py`): every cell runs end to end on this PC with the 2B model on the CPU. That run
  caught two faults that would have cost a Kaggle evening: the trainer reads tensors only from under the folder it runs in, and
  it exits with success even when training fails. The installed runner loads the layer it writes (192 of 192 pairs merged).
- **Not checked:** that XL fits a T4's 16 GB in fp16, and that fp16 doesn't overflow. Only a Kaggle run can tell.
- **Daniel's part:** `Documents\VortexForge\אימון\הוראות.txt` (account with phone check, upload the clips, import the notebook,
  Save & Run All). Then the layer is judged on the held-out songs, with and without it, before it goes into the app.

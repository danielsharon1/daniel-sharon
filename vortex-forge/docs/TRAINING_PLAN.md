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

- **This PC** (GTX 1650 SUPER, 4 GB): it does train XL after all, by streaming (see "Training on this PC" below). It is
  the route in use: it needs no account and nothing from Daniel.
- **Kaggle notebooks:** about 30 GPU hours a week, sessions of up to 12 hours, two T4 cards of 16 GB each for
  phone-verified accounts (not in Kaggle's own docs; check in the account). Internet in a notebook needs the same verification.
- **Fit:** ACE-Step's tutorial calls 16 GB the minimum (2B model, full songs); XL is larger. Training should fit on one T4
  with clips of 30 to 45 s, batch 1, gradient checkpointing, an 8-bit optimizer, rank 16 to 32 and the encoders offloaded.
  This is unproven: fp16 on a model trained in bf16 can overflow, so a one-hour trial run comes first.
- **Time:** a rough estimate is 1 to 3 s a step on a T4, so about 150 clips × 100 epochs comes to 4 to 12 hours. The trainer
  resumes from checkpoints, so a run can span several sessions.
- Google Colab's free T4 is a fallback, with shorter and less predictable sessions.

## First layer: Daniel singing Hebrew

The layer trains on Daniel's own recorded songs: his voice, his Hebrew, his beats, with the lyrics he sings. Only music
made by people: no Suno songs and no audio a model made (Daniel, 2026-12-09). An earlier plan trained the model on its own
clearest takes; it was dropped for that reason.

1. His songs come from his YouTube channel (his uploads, with his approval); the lyrics from the video descriptions.
2. ACE-Step's own labeler (`ace-understand`) describes each song (style, instruments, tempo, key); the language it guesses
   is set to Hebrew.
3. The vocals are separated and the Hebrew recogniser writes down each word with its time. The written lyrics are lined up
   with those words in order, so each line gets its start and end, and the songs are cut into 12 to 55 s clips at line ends.
   A clip also ends where he sings something the description lacks (a chorus once more, an ad-lib).
4. How clearly he is heard in each clip is measured the same way as the model's songs (`hejudge`): this is the bar.
5. On Kaggle, the LoRA trains on sftturbo50, the model the app runs.
6. Judge it on two of his songs it never heard: the model sings their lines with and without the layer (same captions,
   lyrics and seeds), next to Daniel singing the same lines.

## Training on this PC (2026-12-09)

Kaggle needed Daniel's account and a phone check, so the layer first trained here; once he had signed in, it runs on
Kaggle too (see "Runs"). Scripts in `D:\vf-build\train\xl`, run
with `C:\VortexForge\ACE-Step-1.5\.venv` from that folder (Side-Step reads tensors only from under the working folder).

- **Model** (`fromgguf.py`): built from the GGUF the app runs (`acestep-v15-xl-sftturbo50-Q4_K_M`): every tensor dequantized
  under its official name (all 829 are there; GGUF lists dimensions in reverse). 9.3 GB, 3 minutes, no download. The layer
  learns on exactly the weights it will play with: the QLoRA idea. (Downloading the official fp32 weights would have taken
  about 3 hours at this PC's 4 MB/s.) Code, config and silence latent come from `ACE-Music/acestep-v15-xl-turbo`.
- **Data** (`prep.py`): Side-Step's own two passes, split by device: the VAE and text encoder on the GPU in **fp32**, the
  model's condition encoder on the CPU in bf16.
- **Training** (`streamtrain.py`): Side-Step's own training step (same loss, timestep sampling and CFG dropout), in a loop
  that keeps the 4.07B frozen decoder weights in pinned CPU memory and copies each layer to the GPU only while it runs
  (forward, and again for the backward pass via gradient checkpointing). The LoRA (rank 32, alpha 64, attention q/k/v/o,
  42M parameters), AdamW and the decoder's small parts stay on the GPU: 1.5 GB at the peak. fp32 compute: 9.5 s a clip.
  Saves the layer every 5 rounds plus a resume state (`--resume`).
- **What broke on the way, and matters for any fp16 run (the Kaggle notebook included):**
  - the VAE in fp16 returns NaN latents: the data is prepared in fp32;
  - XL's residual stream passes fp16's limit (about 24,000 by layer 14, against 65,504): in fp16 the loss is NaN at the first
    step. Keeping the residual and the timestep gates in fp32 fixes it (same first loss as fp32: 1.2353 against 1.2352),
    but on this card fp16 is 3.5 times slower than fp32 (33 s a clip), so training runs in fp32.
  - So the first Kaggle notebook (fp16 through Side-Step's CLI) would have stopped at the first step. The notebook now embeds
    `prep.py` and `streamtrain.py` (`training/local/`) and runs them with `--resident` (the frozen weights stay on the T4),
    fp16 with the fp32 residual, falling back to fp32 from the last save if the loss still turns NaN.
  - On a T4 the model's condition encoder overflows in fp16 as well: prep pass 2 on the GPU in fp16 gave NaN for all 60
    clips. `prep.py --pass2-encoder-fp32` keeps only that encoder, in fp32 (pass 2 uses nothing else of the model).
- **Engine:** the app's engine (acestep.cpp on Vulkan) stopped with `Missing CPY op for types: q4_K f32` when merging a
  layer into the Q4_K_M model: Vulkan cannot cast K-quants to F32. `training/local/acestep-cpp-adapter-vulkan.patch` (on
  acestep.cpp 973517b) dequantizes such tensors on the CPU and spreads the requant over the CPU's threads. With it: 256 of
  256 pairs merged and a clean take; the threads change nothing in the audio (same bytes). The merge took 87 s while
  training shared the GPU. Built in `D:\vf-build\cpp\acestep.cpp\build-vk`; the app's copy is still the old one, since the
  app passes no layer yet.

## Runs (2026-12-09)

- **This PC** (`run1`): all 60 clips, fp32, 40 rounds, a layer every 5; about 11 s a clip, so about 8 hours.
- **Kaggle** (Daniel's account, everything private): dataset `vf-hebrew-songs` (the 60 FLAC clips and `dataset.json`),
  notebook `vf-hebrew-lora`, T4, 80 rounds, a layer every 10. Version 1 started before the encoder fix: pass 2 in fp16 gave
  NaN for every clip, and the notebook redid pass 2 on the CPU in bf16, as designed (14 minutes; all 60 then finite). Then
  training stopped at once: Kaggle's image has torchao 0.10, and peft refuses to build a LoRA next to a torchao older than
  0.16. Version 2 pins peft 0.18.1 (as on this PC) and uninstalls torchao, which nothing here uses. The result is
  `hebrew-lora.zip` in the run's Output.
- **Kaggle version 2 ran clean** (2026-12-09, 2 h 13 min in all): pass 2 on the T4 with the encoder in fp32, then 80
  rounds of 90 s (1.5 s a clip, 8.9 GB peak). Loss of each saved layer:

  | Round | 10 | 20 | 30 | 40 | 50 | 60 | 70 | 80 |
  | --- | --- | --- | --- | --- | --- | --- | --- | --- |
  | Loss | 0.949 | 0.936 | 0.934 | 0.934 | 0.908 | 0.912 | 0.915 | 0.904 |

  The loss flattens after about round 45; the held-out songs decide which layer is best, not the loss.
  Version 2 kept the layers only inside one 615 MB zip, so a single layer could not be downloaded alone, and Chrome held
  the zip for a confirmation click. `make_notebook.py` now also leaves each layer as its own files in the Output
  (`hebrew-lora/epoch_*/`, 84 MB each). `real\kaggle_test.py` waits for the zip in Downloads, takes out rounds 20, 40, 60
  and 80, and judges each.
- Then each layer is judged on the held-out songs (`compare.py after <adapters> <name>`) against 45.4% (the model now) and
  86.4% (Daniel).
- **This PC, paused after round 10** (Kaggle does the 80 rounds in about 2 hours; `--resume` carries on from round 10).
  Measured with the GPU free (a take with a layer: about 30 s, of which the merge about 19 s):

  | Layer | Letters heard, 12 takes | 24 takes (`VF_SEEDS=11,22,33,44,55,66`) |
  | --- | --- | --- |
  | none (the model now) | 45.4% | 44.3% |
  | round 5 (loss 0.981) | 46.2% | |
  | round 10 (loss 0.959) | 49.2% | 47.6%: better in 16 of 24 takes, +3.3 points (standard error 1.2) |
  | Daniel | 86.4% | |

  A small step, but real, and it grows with the rounds. Kaggle's losses track this PC's (round 10: 0.949 against 0.959).
- `ace-server --keep-loaded` (merge once, then every take) does not fit 4 GB: it keeps the text encoder, condition encoder,
  DiT and VAE on the GPU together, and the DiT's graph then fails to allocate. The comparison runs one `ace-synth` per take.

## Second layer: Daniel's sound

- Train the same way on Daniel's own tracks. His channel has about 46 psytrance tracks (VORTEX) and 8 other instrumentals:
  enough for a layer that teaches his sound (kick, bass, textures). His WAV masters would be better than YouTube's copies.
- With few tracks it can start copying them: watch for that when judging.
- Other artists' music: style itself (sound design, tempo, song form) is not protected, but training on a few artists'
  recordings is the gray zone. Israel's Ministry of Justice (2022, not binding) sees training on diverse data as fair use,
  but not a narrow set of a few creators used to make works that compete with them; a Munich court (GEMA v. Suno, July
  2026, not final) found that storing songs in a model infringes. If Daniel wants it: bought copies, many artists, the layer
  kept private, and outputs checked for resemblance. Not done without his decision.

## What is needed from Daniel

- A free Kaggle account, phone-verified. He signs in himself. For the CLI he puts the API token file in place himself
  (`%USERPROFILE%\.kaggle\kaggle.json`).
- His approval to use his own songs from his channel (given 2026-12-09), and his lyrics where a description lacks them.

## Status: first layer trained and measured (2026-12-10)

The Kaggle layers make the model sing Daniel's held-out Hebrew lines much more clearly. Letters the recogniser hears, the
same captions, lyrics and seeds with and without the layer (`real\compare.py`; the two held-out songs are in no training
clip):

| Layer | 12 takes (seeds 11, 22, 33) | 24 takes (seeds 11 to 66) |
| --- | --- | --- |
| none (the model now) | 45.4% | 44.3% |
| this PC, round 10 | 49.2% (better in 8 of 12) | 47.6% (16 of 24, +3.3, standard error 1.2) |
| Kaggle round 20 | 54.9% (12 of 12) | |
| Kaggle round 40 | 58.1% (11 of 12) | |
| Kaggle round 60 | 59.8% (11 of 12) | 57.1% (19 of 24, +12.8, standard error 2.8) |
| Kaggle round 80 | 59.6% (12 of 12) | 57.4% (20 of 24, +13.1, standard error 2.8) |
| Daniel | 86.4% | |

- Rounds 60 and 80 are the same within noise (take by take: 0.3 points apart, standard error 0.4); round 80 is kept,
  at `D:\vf-build\train\kaggle\epoch_80_loss_0.9044` (fp16, 84 MB). The zip and the other layers were deleted after the
  test, as agreed with Daniel.
- Most of the gain is in dense lines: on צבא העם, seed 11, the model without the layer sings only the opening chorus
  (24% heard); with round 60 it sings the verse too (62%).
- **Daniel listened** to a before and after pair (round 60, the same take): the words are still not pronounced right.
  So the layer does not go into the app yet. When one is approved: the patched `ace-synth`
  (`training/local/acestep-cpp-adapter-vulkan.patch`) into `C:\VortexForge\acestep.cpp`, and the adapter passed from
  `engine/forge_engine/providers/acestep_cpp.py`.

### Pronunciation: what was measured (2026-12-10)

A second measure in `compare.py`: of the words the recogniser hears, the share that are close to one of the lyrics'
words (75% of the letters alike). An exact match is too strict: on Daniel's own singing it gives only 73.6%, so the
first reading of it ("about 70% right with or without the layer", in commit ea25af6) was wrong. With 75%:

| 12 takes, seeds 11, 22, 33 | letters heard | words heard that are right |
| --- | --- | --- |
| Daniel | 86.4% | 89.2% |
| none | 45.4% | 84.5% |
| Kaggle round 80 | 59.6% | 86.1% |
| round 80, scale 1.5 | 64.0% | 80.1% |
| round 80, scale 2.0 | 50.7% | |
| round 80, 16 steps (8 by default) | 57.6% | 85.0% |
| round 80, 32 steps, guidance 3.0 | 55.6% (10 takes) | 88.4% |
| none, lyrics in Latin letters as they sound | 27.5% | |
| none, lyrics with niqqud | 21.0% | |
| round 80, lyrics in Latin letters | 34.9% | |

- The words that are heard are mostly right, close to Daniel. What is missing is the rest: of the 87 words in the
  held-out lines about 60 are heard with the layer (48.5 without it). Words are swallowed or slurred.
- More steps, stronger guidance or a stronger layer do not fix it: scale 1.5 hears more letters but fewer words right.
- The model was not taught Hebrew in Latin letters or with niqqud, so given them untrained it sings worse.

**Kaggle run 3** (80 rounds, 2 h 17 min) trained on the Latin form (`LYRICS = 'roman'`; `real\romanize.py`, with
phonikud: niqqud, stress, then Latin letters, e.g. "omrím telékh shalósh shaním"), sung from the same form:

| 12 takes | Daniel's length | 1.5 times longer (`VF_LONGER=1.5`) |
| --- | --- | --- |
| none | 45.4% | 76.4% (words right 84.1%) |
| Hebrew layer, run 2 round 80 | 59.6% | 78.9% (84.0%) |
| Latin layer, run 3 round 40 | 35.5% | |
| Latin layer, run 3 round 80 | 36.6% | 73.2% (81.0%) |

- **Most words were swallowed for lack of time, not pronunciation.** Daniel sings about 2.3 words a second; given only
  his length the model squeezes or drops lines. The app itself gives more: `natural_length` (4.5 s a line) comes to 1.5
  to 1.7 times his length on the held-out clips, so 1.5 times is the fair test of what the app makes.
- At that length the Hebrew layer is only +2.4 points over none (better in 7 of 12 takes, standard error 1.8): what it
  mostly adds is Daniel's fast pace. The before and after pair Daniel heard was made at his exact length.
- The Latin layer pronounces the lines it sings well, but sings slower than the Hebrew one and is not better at 1.5
  times (-5.7, better in 4 of 12, standard error 3.4). The notebook goes back to `LYRICS = 'hebrew'`. Both its
  downloaded layers were deleted after the test.
- Daniel was sent one take three ways at 1.5 times (`hebrew-layer-listen\round2`: none, Hebrew layer, Latin layer).
- **Training data:** 11 of the 60 clips (484 s, a fifth of the audio, from 4 songs) have the recogniser's words as
  lyrics, mistakes included. Without them, or with Daniel's real lyrics for those songs, the next run teaches no wrong
  words.
- Still open: the lyric encoder (frozen now) reads unvocalised Hebrew. Training it needs the prepared tensors to keep
  the lyric embeddings, the trainer to run the encoder, and `ace-synth` to merge `encoder.*` adapters.

**Daniel listened (2026-12-10):** the Latin layer was the best of the three, but none was good enough: ידיים, רגליים and
words ending in -ים / -יים were said wrong. So the notebook went back to `LYRICS = 'roman'`, with the Latin form fixed
where phonikud got Daniel's words wrong (`romanize.py` v2, 460 of 1079 lines changed):

- -ayim words (a list of duals, or niqqud patah + hiriq + yod + mem) are stressed on the last "a": yadáyim, ragláyim,
  shamáyim, máyim. Plurals in -im / -ot / -ut are stressed on the ending: anashím, khaverím, khalomót.
- Daniel's shortenings and slang the model misread get a fixed spelling (תה → ta, אנלא → anló, יו נואו איט → yu nóu it);
  "x2" repeat marks are dropped instead of being sung; doubled consonants and phonikud's stray "ie" are cleaned up.
- `CLEAN = True` leaves out the 11 clips whose lyrics are the recogniser's words, so run 4 trained on 49 clips.

**Kaggle run 4** (80 rounds, 1 h 52 min, 49 clips), sung from the fixed Latin form, 12 takes at 1.5 times:

| | letters heard | words heard that are right | against the Hebrew layer, take by take |
| --- | --- | --- | --- |
| none | 76.4% | 84.1% | -2.4, better in 5 of 12 (standard error 1.8) |
| Hebrew layer, run 2 round 80 | 78.9% | 84.0% | |
| Latin layer, run 3 round 80 | 73.2% | 81.0% | |
| fixed Latin layer, run 4 round 40 | 75.2% | 85.1% | -3.7, better in 4 of 12 (2.4) |
| fixed Latin layer, run 4 round 80 | 76.0% | 85.6% | -2.8, better in 6 of 12 (2.8) |

- The fix lifts the Latin layer by about 3 points and gives the most words right of any version, but the recogniser
  still hears a little more with the Hebrew layer. Words that run 3 got wrong are now heard right in the same take:
  "כולם פה שקרנים" (was "שתי הקרנים"), "גם הגברים" (was "הקברים").
- A test lyric written for this, not from Daniel's songs, with the words he named (`real\dataset\wordtest.json`,
  `VF_SET=wordtest`; 24 s, sung for 36 s, the caption of the held-out verse, 2 takes): none 55.2%, Hebrew layer 78.5%,
  run 4 round 40 81.2%, round 80 82.2%. In run 4's seed 22 take ידיים, רגליים, עיניים, שמיים, צהריים, פעמיים, אנשים and
  חברים אמיתיים are all heard right; מים comes out "מועים" and הפחדים "הבחרים". In seed 11 it skips the first lines.
- Daniel was sent `hebrew-layer-listen\round3`: the test lyric three ways (none, Hebrew layer, run 4 round 80, seed 22)
  and the run 4 take of the song he heard in round 2. Both downloaded run 4 layers were deleted after the test; they are
  still in the run's output on Kaggle.

**Daniel listened (2026-12-10, round 3):** run 4 is the best so far but still not good enough. Said wrong: פעמיים, לחיים,
אנשים, אימבצילים, חבורה, לחשוש, "מי אתה שתחנך", "מחפשים את מי להאשים".

- **Why ח comes out as k:** the lyrics reach the model through Qwen3's subword tokenizer and a frozen lyric encoder. It
  splits "kh" into k + h in 35% of the training lyrics (243 of 688): mekhapsím → `me | k | haps | ím`, shetekhanékh →
  `ek | han`, and "lakh" is an English word said "lak". Run 4 sings "מקפשים" and "שתכנך". "ch" is never split (0 of 688),
  "tz" is split more than "ts" (68% against 15%). לחשוש was spelled with an extra vowel (phonikud): fixed.
- Untrained, on a test lyric dense with ח (`real\dataset\khtest.json`, Daniel's lines and a few more; `wordhits.py`
  counts the target words heard exactly, 13 ח words × 3 takes): Hebrew script 30/39, `kh` 16, the Hebrew letter ח
  inside the Latin form 19, `ch` 6, `x` 4, `j` 1. Dropping the apostrophe between vowels did not help (פעמיים, להאשים).

**Kaggle run 5** (1 h 31 min): the notebook now trains several spellings side by side, one per T4 (`VARIANTS`; the
preparation one after the other, then both trainings at full speed, 72 s a round each). 60 rounds, 49 clips, `ח` and
`ch` in place of `kh`:

| round 60 / 80, 1.5 times | Daniel's songs, 12 takes | test lyric, 2 takes | ח test: letters | ח words |
| --- | --- | --- | --- | --- |
| none, Hebrew script | 76.4% | 55.2% | 81.3% | 30/39 |
| Hebrew layer, run 2 | 78.9% | 78.5% | 84.5% | 33/39 |
| Latin `kh`, run 4 | 76.0% | 82.2% | 63.8% | 23/39 |
| Latin `ch`, run 5 | 73.3% | 78.2% | 72.7% | 18/39 |
| Latin with ח, run 5 | 68.5% | 79.2% | 52.6% | 19/39 |

- Neither spelling fixes ח after training; the Hebrew-script layer reads ח best. The ח spelling skips lines more often
  (2 of 3 ח-test takes start at the chorus); in its full take the ח words are right.
- Daniel was sent `hebrew-layer-listen\round4`: his lines (ח test, seed 22, every take complete) four ways: run 4,
  `ch`, ח, Hebrew layer. The three downloaded layers were deleted after the test.

**Daniel listened (round 4):** the Hebrew-script layer is the best of the four. Still wrong: אימבצילים, "אין ממי לחשוש",
שקרנים, להאשים. The recogniser heard all of them right in that take except אימבצילים (it never writes that word), so
on these words only his ear can judge.

**Kaggle run 6** (2 h): Hebrew script again, on the 49 clean clips (`real\hebrew_forms.py`): plain, with "x2" lines
written out, and with phonikud's niqqud on a random quarter of the words, so that a niqqud hint on a hard word would be
read. 80 rounds. On the ח test, 5 takes each:

| layer | ח test | words he named | Daniel's songs, 12 takes | test lyric |
| --- | --- | --- | --- | --- |
| Hebrew layer, run 2 round 80 | 80.2% | 13/25 | 78.9% | 78.5% |
| run 6 Hebrew, round 80 | 76.4% | 13/25 | 77.2% | 72.7% |
| run 6 partial niqqud, round 80 | 78.4% | 15/25 | 77.0% | 74.3% |
| the same, niqqud on the named words only | 62.1% | 5/25 | | |

- Run 6 is no better than run 2 (which also had the 11 clips with the recogniser's lyrics). Niqqud hints make the
  model skip whole lines, with or without niqqud in training (the same hints with the run 2 layer: 8/25 against 13).
  Both run 6 layers were deleted after the test.
- **Hard words in Latin letters inside the Hebrew line** (`lyrics_mix` in `khtest_phon.json`), run 2 layer: שקרנים as
  `shakranim` was heard right in 5 of 5 takes (1 of 5 in Hebrew); `lehaashim` loses its "le" more often than Hebrew
  letters; `imbetsilim` is still never written as אימבצילים. Marking the stress with an accent (`shakraním`) did worse.
  Daniel was sent `hebrew-layer-listen\round5`: the Latin-word version of the very take he heard as file 4, and one
  more take.

## Status before training (2026-12-09)

- **Songs** (`D:\vf-build\train\real\realsongs.py`): 33 videos on his channel are not VORTEX tracks; 8 of them are
  instrumental. Of the other 25: 21 have the lyrics in the description (all written by him), 4 do not, and their lyrics are
  the recogniser's words (it is sure of 95% of them). Two songs are held out: עף על החיים שלי and צבא העם.
- **Clips:** 60 clips from 23 songs, 39 minutes, 13 to 56 s each. In the 49 with written lyrics the recogniser hears 86%
  of his letters on average (the held-out clips: 86.4%). Two of 66 clips were left out because text and singing didn't match.
  Upload: `Documents\VortexForge\אימון\vf-hebrew-songs.zip` (249 MB, FLAC).
- **Before** (`real\compare.py before`): the installed model sings the held-out lines (same captions and lyrics, 3 seeds):
  45.4% of the letters heard, against Daniel's 86.4%. Dense rap is where it falls short.
- **Notebook** (`training/kaggle_hebrew_lora.ipynb`, written by `training/make_notebook.py`):
  - builds sftturbo50 from the official MIT weights (`ACE-Music/acestep-v15-xl-turbo` and `-xl-sft`, averaged 50/50 shard by
    shard: the rule of the published merge);
  - turns the clips into tensors and trains with this PC's scripts (above) for up to 80 rounds with a checkpoint every 10:
    10 hours at most, and never past 11.2 hours into the run, so the result is packed before Kaggle's 12-hour limit;
  - leaves `hebrew-lora.zip` (the last layer, the checkpoints, the log) in the run's Output. The checkpoint chosen is the one
    that does best on the held-out songs (`real\compare.py after <adapters> <name>`): with 60 clips, later rounds may learn
    the clips by heart.
- **Checked here** (`D:\vf-build\train\nbtest.py`): every cell runs end to end on this PC with the 2B model on the CPU, last
  on two of Daniel's clips (a flat key, 2/4 time, lyrics from the recogniser). The first run caught two faults that would
  have cost a Kaggle evening: the trainer reads tensors only from under the folder it runs in, and it exits with success
  even when training fails. The installed runner loads the layer it writes (192 of 192 pairs merged).
- **Not checked:** the speed on a T4, and whether training stays finite there in fp16 (if not, it carries on in fp32).
- **Daniel's part:** `Documents\VortexForge\אימון\הוראות.txt` (account with phone check, upload the clips, import the notebook,
  Save & Run All). Then the layer is judged on the held-out songs, with and without it, before it goes into the app.

### English and psytrance with the Hebrew layer (2026-12-11)

Daniel asked that the model also sing English well and make psytrance. The training clips are all Hebrew hip-hop, lo-fi
and trap: no English, no psytrance. `training/local/styletest.py` sings 5 songs from `eval/songs.py` (English pop, rap,
trance, psytrance, and the Hebrew psy song) with the base model and with the run 2 layer, seeds 1 and 2, and
`judge_style.py` scores them (`judge.py`, the Hebrew psy song against real psytrance).

| Mean of 10 takes | Base | Run 2 layer |
| --- | --- | --- |
| Total | 8.46 | 8.35 |
| Style | 6.33 | 6.25 |
| Words heard | 8.04 | 7.85 |

English is intact: pop, rap and trance lyrics are heard as well as with the base model. Psytrance style is weak in both:
the English psytrance song lands near trance and deep house (style 5–8), and the Hebrew psy song near Israeli pop and EDM
(style 1–4). The layer neither causes this nor fixes it; a psytrance style needs psytrance training audio, and Daniel
has no human-made psytrance of his own, so that waits on his decision about other artists' music.

The lyric encoder has been frozen in every run: Side-Step precomputes the condition encoder's output, and
acestep.cpp merges adapters into `decoder.*` only. Training it means encoding live in training and merging into
`encoder.lyric_encoder.*` in the engine.

### Run 7: the lyric encoder trains too (2026-12-11)

Run 2's data (60 clips, the Hebrew as in `dataset.json`), 80 rounds, with a rank-32 LoRA on the lyric encoder as well
(its token projection and every layer's attention and MLP, 57 projections; `streamtrain.py --lyric-encoder`). Two
versions: the encoder at the decoder's learning rate (`enc1`) and at 3 times it (`enc3`). Kaggle Version 7, 2 h 48 min.
acestep.cpp now merges an adapter's `encoder.*` tensors into the condition encoder (`patch_engine_encoder.py`); a
decoder-only layer gives the same audio as before, bit for bit.

| Test | Run 2 | Run 7 enc1 | Run 7 enc3 |
| --- | --- | --- | --- |
| Held-out songs, letters heard (12 takes) | 78.9 | **82.1** | 80.7 |
| Daniel's lines with the hard words, letters (5 takes) | 80.2 | 80.9 | **83.1** |
| Named words (אימבצילים ממי לחשוש שקרנים להאשים), hits | 13/25 | 14/25 | **18/25** |
| Pairs and plurals (`wordtest`), letters | 78.5 | 86.3 | **87.0** |

The first real gain since run 2: the frozen lyric encoder was the bottleneck. Daniel was sent enc3 on the same take as
the layer he last judged (round 7 files), to judge by ear.

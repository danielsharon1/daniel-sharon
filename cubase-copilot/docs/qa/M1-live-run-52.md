# M1 live run 52 (build cac37a6, contains 50ee976)

Date: 2026-12-05, about 00:00–00:25 on the Cubase clock. Daniel idle (I waited for 5 minutes of no input before starting), Codex idle.

## Setup
- Installed build: Copilot.vst3 6,097,920 bytes, 12/04 23:21:30, the CI build cac37a6.
- Cubase restarted with Don't Save, Create Empty, Copilot on Stereo Out.
- Audio 01 was made through Copilot ("תוסיף ערוץ אודיו" → "נוצר ערוץ Audio 01").
- Nothing was saved.

## Results (no help from me this time)

| # | Request | Copilot | Check (MCU LCD) | Verdict |
|---|---|---|---|---|
| 1 | תשים קומפרסור בסטריפ ב-Audio 01 | "הוספתי Standard Compressor ל-Channel Strip של Audio 01." | — | **PASS** |
| 2 | תשנה את הקומפרסור בסטריפ של אודיו 1 לווינטג' | "Standard Compressor → VintageCompressor." Log: `page 2: "Standard Compres…"`, `still on the old module … reloading`, `page 2: "VintageCompresso…"`, ok | page 2 `VintageCompresso` / `INPUT  OUTPUT ATTACKRELEASE` | **PASS** |
| 3 | תוריד את האטאק … ב-5 | **"ATTACK של VintageCompressor ב-Audio 01: 1.0 → 0.2."** on the first try | page 2 `  0.0    0.0    0.2    500` | **PASS** (the run-51 bug is fixed) |
| 4 | בטל | "ביטלתי: ATTACK ב-Audio 01." | `  0.0    0.0    1.0    500` | **PASS** |
| 5a | תשנה את הקומפרסור בסטריפ של אודיו 1 לטיוב (1st time) | **"לא מצאתי קומפרסור מהסוג הזה ב-Channel Strip של Audio 01."** | page 1 `Comp On Tube Compressor`, page 2 **stale `Standard Compres` / THRES…** | **FAIL** (see below) |
| 5b | תוריד את הת'רשהולד … ב-3 | 1st send was lost: Copilot showed "הפורטים נמצאו. ממתין ל-Cubase…" (MCU reconnect). 2nd send: the fallback, "פתחתי את Channel Settings… (הדף שלו עוד מציג את המודול הקודם), אז לא שיניתי את Threshold" | THRES on the stale page still `-20.0`; nothing changed | safe fallback, correct (the stale page *had* a THRES, and it wasn't touched) |
| 5a' | Vintage, then Tube again | "Tube Compressor → VintageCompressor", then "VintageCompressor → Tube Compressor". Log: `reloading` each time, then the right page-2 name, ok | page 2 `Tube Compressor` / `INPUT  OUTPUT ATTACKRELEASE DRIVE   MIX` | **PASS** |
| 5b' | תוריד את הת'רשהולד … ב-3 | "ב-קומפרסור של Audio 01 אין Threshold. יש: INPUT, OUTPUT, ATTACK, RELEASE, DRIVE, MIX." | nothing changed | **PASS** |
| 6a | תוריד את הקומפרסור מהסטריפ של אודיו 1 | "הורדתי את Tube Compressor מה-Channel Strip של Audio 01." | page 1 `Comp On Not Loaded` | **PASS** |
| 6b | בטל | "ביטלתי: Channel Strip של Audio 01." | page 1 `Comp On Tube Compressor` | **PASS** |

Side note: my typo "של אודיו 1לווינטג'" (no space) got a channel question with an Audio 01 button. That's fair. A follow-up "לטיוב" then answered "Tube Compressor כבר ב-Channel Strip של Audio 01." Correct for page 1, though page 2 was still stale at that moment, and "כבר" doesn't check or fix it.

## The one failure: first Vintage → Tube

Log:

```
00:05:24.664 mcu strip page 2: "VintageCompressoAudio 01 Page:02/02"
00:05:24.798 mcu strip page 2 still on the old module after VintageCompressor → Tube Compressor: reloading
00:05:37.832 mcu strip Comp Audi01: {"ok":false,"before":"VintageCompressor","after":"VintageCompressor"}
00:07:15.748 # driver: mackie
```

- The reload took **13 s** here. A good one takes about 4.3 s, e.g. 00:17:33.161 → 00:17:37.723 for the same Vintage → Tube.
- It ended with `after: VintageCompressor`, but Cubase actually had **Tube** on page 1, with page 2 stuck on **Standard**.
- So the −1 went to Standard, the +1 back to Tube, and Copilot then read the wrong name. Or its reads timed out and fell back to the old name.
- Copilot then said "לא מצאתי קומפרסור מהסוג הזה", which is wrong, since the type had changed.
- About 1.5 minutes later Copilot dropped and re-found the MCU ports (`# driver: mackie`, header "הפורטים נמצאו. ממתין ל-Cubase…"). A message sent during that was lost with no reply.
- Nothing else ran on the MCU at the time. My own LCD read (p2r) ran after Copilot's answer, and Daniel was idle.
- So it looks like the MCU link stalled during this reload. It didn't happen again in two more Vintage → Tube changes.

**Suggestions:**
- When the type step ends with `ok:false` but page 1 already names the target, say it was changed (and that page 2 may not be ready), not "לא מצאתי".
- If a reload step gets no LCD answer within a few seconds, read page 1 and page 2 again before deciding.
- "כבר <type>" could also run the page-2 check and reload when page 2 is stale.

## Summary
- **Fixed:** the first parameter request after a Copilot type change now works over MCU. Vintage worked on the first try, and Tube worked twice out of three. The log shows the page-2 checks and the reloads.
- **Still open:**
  - one Vintage → Tube change ended in a slow (13 s) failed reload with a wrong "לא מצאתי" message, followed by an MCU reconnect that swallowed one request;
  - "כבר" doesn't fix a stale page 2.

## End state
- Cubase quit with Don't Save and restarted empty with Copilot on Stereo Out.

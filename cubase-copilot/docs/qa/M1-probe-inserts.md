# M1 probe: loading and removing insert effects on an EXISTING channel (Cubase 11.0.41)

Date: 2026-11-30, about 15:45–16:05 local time. Unsaved project (HALion Sonic SE 01 from the smoke check, plus an Audio track added for the probe via F1 + BM_CLICK "Add Track"). The Copilot window was closed, so the plugin stayed idle. No PrintWindow on Copilot (PrintWindow was used only on Cubase's own windows). No other agent active. All coordinates are **physical px, 120 DPI**, client area of the window named.

## 1. Channel Settings and its Inserts rack
- MCU SELECT strip 2 (0x19) → EDIT (0x33) → **"Channel Settings : Audio 01 [stereo]"**, window 1418×703, **client 1400×656**. In this run it opened at screen (1945,345); the Stereo Out one opened at (1805,395), so always use client coordinates.
- The Inserts rack is the left column, **16 slots, all visible** (no scrolling or expanding needed). A dotted line after slot 14 marks the post-fader slots 15–16.
- Slot centres (client): slot 1 **(127, 105)**, slot 2 (127, 138), slot 3 (127, 170), … **row pitch ≈ 32.7 px** (slot n: y ≈ 105 + 32.7·(n−1); slot 14 ≈ 530, slots 15–16 ≈ 562, 594).
- Fractions: slot 1 = **(0.091, 0.160)**, pitch = **0.0498** of the client height. The slot's **arrow** (right end) is at x = 224 → **0.160**.

## 2. Loading into an EMPTY slot (slot 1, "Compressor")
- A posted click (WM_MOUSEMOVE/LBUTTONDOWN/UP) at the slot centre (127,105) → the **plug-in selector opens**: an untitled `SteinbergWindowClass`, 375×827, foreground, **search field focused** (caret = focus HWND).
- Unicode "Compressor" → the list filters to Dynamics › Compressor, MCompressor, MultibandCompressor, Shadow Hills…, TR5…, Tube…, VintageCompressor, Melda MCompressor, with **"Compressor" (exact) highlighted first**.
- Enter → the selector closes, **slot 1 = Compressor**, and its editor **"Audio 01: Ins. 1 - Compressor"** (700×709) opens and takes the foreground.
- MCU check (PLUG-INS 0x2B, V-Pot 1 only): **"IFX 1    On       Compressor" | "Inserts  Audio 01  Page:01/03"**.

## 3. Slot 2, "RoomWorks"
- The same at (127,138) → selector → "RoomWorks" → Enter → **slot 2 = RoomWorks**, editor "Audio 01: Ins. 2 - RoomWorks" opens.
- MCU: V-Pot 1 +1 → **"IFX 2    On        RoomWorks"**; +1 → "IFX 3  No Effect".

## 4. Removing
- A posted click on the **centre of an OCCUPIED slot** **opens or toggles that plug-in's editor** (here "Audio 01: Ins. 2 - RoomWorks"); it doesn't open a selector.
- A posted click on the **slot's arrow** (224,138) opens the **same selector**, with **"No Effect" at the top** and the current plug-in highlighted.
- Typing **"No Effect"** filters the list to exactly "No Effect", highlighted. **Enter → slot 2 is empty** (it shows the placeholder "2 - Pre"). No "Discard changes" dialog appeared.
- MCU: **"IFX 2              No Effect"**; slot 1 still "Compressor".
- So the reliable remove is: **arrow click → type "No Effect" → Enter**. The same arrow path can also *replace* a plug-in.

## 5. Other channel types
- Instrument track ("Channel Settings : HALion Sonic SE 01 [stereo]") and FX channel ("Channel Settings : FX 1-RoomWorks [stereo]"): **the same window and client size (1400×656), with slot 1 at the same (127,105)**. The FX channel's slot 1 held its RoomWorks.

## 6. Stereo Out
- MCU **SHIFT (0x53) + button 7 (0x44)** → the strips show the I/O busses: lower LCD row "Stereo Stereo" (Stereo In, Stereo Out). No MixConsole change visible.
- SELECT strip 2 (0x19) → **EDIT (no SHIFT)** → **"Channel Settings : Stereo Out [stereo]"**, client 1400×656, same layout: **slot 1 = Copilot**, slot 2 at (127,138) free. The header shows "3 Sources".
- EDIT again closes it. **SHIFT + button 1 (0x3E)** → back to all channels (LCD "HALi01 Audi01 FX1-Ro").
- EDIT was never sent with SHIFT held.

## 7. Focus and windows
- Every load opens the plug-in's **editor window, which takes the foreground** (Compressor 700×709, RoomWorks 1398×632). Copilot should close it (WM_CLOSE on "<track>: Ins. N - <plugin>") or bring itself back afterwards.
- Clicking an occupied slot's centre toggles its editor, so a "load" aimed at an occupied slot opens an editor instead of a selector. Pick the first slot that shows empty (MCU PLUG-INS: "No Effect"), or use the arrow.
- No modal dialogs appeared (Compressor and RoomWorks are Steinberg plug-ins; third-party ones may raise license windows, as seen with Waves earlier).
- Typing "No Effect" depends on the English UI string.

## Suggested automation ("תשים קומפרסור על הבס")
1. Resolve the channel → MCU SELECT its strip → EDIT → wait for "Channel Settings : <name> [" (≤ 2.5 s).
2. Find the first empty slot over MCU (PLUG-INS, V-Pot 1, the first "No Effect"), or try slot n.
3. Posted click at (0.091, 0.160 + 0.0498·(n−1)) → wait for the untitled selector in front → type the plug-in name → Enter.
4. Close the editor window "<name>: Ins. n - <plugin>" → verify "IFX n On <plugin>" over MCU → EDIT to close Channel Settings.
5. Undo/remove: the same, but click the arrow at x 0.160 → type "No Effect" → Enter.

Windows opened by the probe were closed again. Cubase is left on the unsaved project (HALion Sonic SE 01; Audio 01 with Compressor in slot 1; FX 1-RoomWorks).

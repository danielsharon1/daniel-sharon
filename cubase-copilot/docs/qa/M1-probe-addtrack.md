# M1 probe: driving Cubase 11's Add Track dialog from outside (instrument part)

Date: 2026-11-30, early morning local time. Cubase Pro 11.0.41 on Daniel's PC, display at 125% (DPI 120). The probe process was per-monitor DPI aware, so all numbers are **physical pixels**. Captures were made with PrintWindow and are described in words, not committed.

**Stopped early.** During the probe it turned out Daniel was actively working in the same unsaved project with Copilot: an Audio 02 track he created, Audio 01 muted, a Channel Settings window open, and his own chat requests (rename to "קיק"). The probe added one track (HALion Sonic SE 01) to that session. To avoid interfering with his work, it was left in place and nothing was undone. The FX-channel part (step 7) was NOT run.

## 1. Opening
"תפתח ערוץ אינסטרומנט" in the Copilot chat (F2) opened **"Add Track"** within about 3 s.
- HWND class `SteinbergWindowClass`, title `Add Track`.
- Window 491×377. **Client 473×330.** Client origin on screen (959,498) in this run, so not fixed.
- `GetDpiForWindow` = **120**.
- At open, the dialog was **not** foreground. The foreground and focus stayed on the Copilot plugin window (it had just received the typed command). After forcing the dialog to the front, the thread focus was a child HWND (11869556), caret none.

Layout (client coords, physical px; fraction of the client size):

| Element | Center | Fraction (x, y) | Notes |
|---|---|---|---|
| Instrument dropdown | (330, 161) | (0.698, 0.488) | shows the current choice ("TB-303", the last used) |
| Audio Outputs dropdown | (330, 199) | (0.698, 0.603) | "Stereo Out" |
| Count spin box | (408, 237) | (0.863, 0.718) | "1" |
| Name field | — | — | **not present** in the Instrument dialog of 11.0.41 |
| "Add Track" button | (302, 305) | (0.638, 0.924) | default button at open (highlighted border) |
| "Cancel" button | (412, 305) | (0.871, 0.924) | |

## 2. Keyboard
- **Tab** (×4): focus moves only between **Add Track ↔ Cancel**. The dropdowns never get keyboard focus.
- **Alt+Down**: no effect.
- Space/Enter on the dialog were not tried on purpose: they press whichever button has focus. **Pitfall:** after an even/odd number of Tabs, Enter hits Cancel instead of Add Track.
- → The plug-in selector **cannot** be opened with the keyboard.

## 3. Mouse
- **Test A (PostMessage WM_MOUSEMOVE + WM_LBUTTONDOWN/UP to the dialog HWND at client (330,161), real cursor untouched): WORKS.** The selector opens at once as a **new top-level window**: class `SteinbergWindowClass`, **empty title**, 375×705, below the field (screen (991,675)). It becomes foreground. A second open created a new HWND, so it's not reused.
- Test B (SendInput) was not needed.

## 4. Selector
- On open, the **search field has keyboard focus**: thread focus = caret HWND (a child). The list shows categories (Cherry Audio, Drum, FabFilter, KORG, KV331 Audio, Newfangled Audio, Other…), with the current value (TB-303) highlighted.
- Typing "HALion Sonic SE" with Unicode SendInput, about 0.5 s after the click (no wait needed), filters the list to **"Synth › HALion Sonic SE", highlighted**.
- **Enter** → the selector closes and the dialog's Instrument field shows **"HALion Sonic SE"**. The dialog becomes foreground again.
- Partial **"halion"** (lowercase) → same single result, highlighted. Case-insensitive substring match.
- **Esc** in the selector did NOT close it. It only took focus off the search field (the field shows its magnifier icon; the list stays filtered).
- Then one **Enter** (sent to the foreground, which was still the selector) selected HALion **and** the Add Track dialog closed with the track created. My posted click on "Add Track" found no dialog any more. Treat Enter-after-Esc as "select and confirm". Don't rely on it; use the clean path below.

## 5. Result
Track **"HALion Sonic SE 01"** created as an instrument track: Inspector output "HALion Sonic SE", instrument editor window "01 - HALion Sonic SE" opened (closed by the probe). Copilot read back in its chat: **"נוצר ערוץ HALi01 (4 ערוצים). האינסטרומנט בערוץ: HALion Sonic SE."**, and "אילו ערוצים יש?" lists HALi01.

## Recommended automation path (instrument)
1. Press F2 (Add Instrument Track). Wait for the visible top-level `Add Track` window of the Cubase process (≈1–3 s).
2. PostMessage a click to the Instrument dropdown at client (0.698·W, 0.488·H). Don't use keyboard focus.
3. Wait for the new untitled 375×705-type `SteinbergWindowClass` window (it appears immediately), then type the name as Unicode key events (the search field already has focus) and press Enter.
4. Verify the dialog field shows the name (or trust the read-back afterwards), then PostMessage a click on **Add Track** at (0.638·W, 0.924·H). **Don't** press Enter on the dialog: focus may be on Cancel.
5. Close the instrument editor window that opens, if wanted, and verify through the Mackie INSTRUMENT read-back.

## Risks
- **Foreground:** the dialog opens behind the window that has focus (here the Copilot plugin window). Unicode typing goes to the foreground window, so the selector must be the foreground. It was, as soon as it opened. Inside the plugin (same process), use the selector HWND directly instead of the global foreground.
- **Focus on Cancel:** don't use Enter to confirm the dialog.
- **Esc semantics:** Esc doesn't close the selector, and a later Enter may confirm the whole dialog.
- **DPI:** the client size is in physical px (473×330 at 120 DPI). Use fractions or scale by DPI/96. Logical/virtualized coordinates from a non-DPI-aware caller are off by 1.25.
- **Position:** the dialog appears at different screen positions; always use client coordinates on the HWND.
- **Unlicensed or slow plugins** may raise their own modals (Waves/PACE) when instantiated. HALion didn't.
- **Not covered:** the FX-channel dialog (Effect field, "RoomWorks"). To be done on a project Daniel isn't using.

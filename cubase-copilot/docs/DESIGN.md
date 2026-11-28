# Design

## Principles
- **Feels native to Cubase:** a dark UI with neutral greys biased slightly cool, matching Cubase's chrome. It should never look like a web page pasted on top.
- **One accent:** amber, like a hardware LED or VU meter. It is used only for the assistant's own presence (bubble, active state, primary action).
- **Hebrew-first, RTL panel; Cubase content stays LTR.** Track and plugin names are shown exactly as in Cubase (LTR isolates inside RTL text).
- **Show before doing:** every action appears as a card listing its steps. Each step is tagged by how it runs: *ישיר* (direct API), *לאימות* (unverified until M1) or *הנחיה* (guided, the user clicks).
- **Never surprise:** destructive steps wait for approval; undo is always one click away.

## Tokens
| Token | Value | Use |
|---|---|---|
| `--bg` | `#111316` | Desktop behind the Cubase window |
| `--win` | `#1a1d21` | Cubase window |
| `--surface` | `#22262b` | Rows, panel body |
| `--surface-2` | `#2b3036` | Cards, inputs |
| `--line` | `#363c44` | Dividers |
| `--fg` / `--muted` | `#e8eaed` / `#9aa2ab` | Text |
| `--accent` | `#f0b54a` | Assistant presence |
| `--sel` | `#5b9cff` | Cubase-style selection |
| `--ok` / `--danger` | `#5cc581` / `#e8594f` | Semantic only |

Type: Rubik (headings, bubble label), Heebo (Hebrew body), JetBrains Mono (dB, BPM, values). Base size 14px; scale 12/14/16/20.
Radius: 6px on cards, 999px on the bubble and chips. Motion: 150–250 ms ease-out; the listening waveform respects `prefers-reduced-motion`.

## Components
- **Bubble** (48px): idle / listening (amber pulse ring) / thinking (rotating arc) / executing (filled) / attention (badge) / disconnected (grey with a red dot).
- **Panel** (380px docked to the Cubase window edge; a bottom sheet on phones): header with a connection chip, message list, suggestion chips, composer (text field, push-to-talk mic, send).
- **Cards:** Action (steps with status and tags, plus Undo), Confirm (danger; Approve/Cancel), Clarify (option chips), Guide (numbered steps with the menu path and a "done" check), Diagnose (checks that resolve one by one), Recommend (plugins with the reason they matched, including "identified by listening").

## States per screen
- **Loading:** connecting to Cubase.
- **Empty:** a first-run greeting with 4 example commands.
- **Error:** the command failed, with the reason and the next step.
- **Disconnected:** what is wrong, plus a 3-step fix (Cubase running → MIDI Remote script enabled → ports).
- **Success:** the action card turns done, with read-back of the values.

## Flows (MVP stories)
1. Click the bubble → the panel opens with focus in the composer.
2. Type or hold the mic → the request is parsed → an Action card appears → steps run → read-back → Undo is available.
3. Ambiguous target → Clarify card → the user picks → continues as flow 2.
4. Destructive → Confirm card → Approve → flow 2.
5. Setup request → Guide card; diagnostics → Diagnose card with an auto-fix where the API allows.

## Accessibility
Contrast of 4.5:1 or more for text; targets of 40px or more (44px on touch); full keyboard path (Ctrl+Space opens and focuses, Esc closes); `aria-live` on the message list.

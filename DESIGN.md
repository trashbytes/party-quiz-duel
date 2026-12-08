# Design

<!-- impeccable:design-schema 1 -->

## World

The trashbytes dark-app family, established by the sibling app Pixel Quiz: a near-black stage, thin light rules, and one saturated orange that carries every actionable element. Loud where a finger must land, quiet everywhere text is read.

## Mode

Operate. The host completes a task under pressure, in a lit room, on a shared screen. Ambition shows as precision: enormous type for what the room reads, unmistakable targets for what the finger touches, and nothing on the screen that is not either content or a control.

## Colour

Restrained: tinted neutrals plus one accent.

| Token | Value | Use |
|---|---|---|
| `--bg` | `#0e0e10` | app background |
| `--panel` | `#131313` | cards, board tiles |
| `--panel-2` | `#1b1b1d` | raised rows, inputs |
| `--line` | `rgba(255,255,255,0.12)` | borders, dividers |
| `--ink` | `#f4f4f5` | primary text |
| `--muted` | `#9b9b9b` | secondary text, counts |
| `--accent` | `#ff6600` | primary action, active topic, focus ring |
| `--accent-ink` | `#241600` | text on accent |
| `--accent-soft` | `rgba(255,102,0,0.12)` | accent-tinted surfaces |
| `--ok` | `#1fbb39` | score gain |
| `--danger` | `#ee481e` | destructive action, exhausted topic |

Dark only. A light theme is not part of this product.

## Type

Segoe UI stack (`'Segoe UI', Tahoma, Geneva, Verdana, sans-serif`), matching the family. No webfonts.

| Role | Size | Weight |
|---|---|---|
| Question / answer on the card | `clamp(28px, 5.2vw, 72px)` | 700 |
| Screen title | `clamp(22px, 2.6vw, 34px)` | 700 |
| Board tile name | `clamp(15px, 1.5vw, 21px)` | 600 |
| Board tile meta | 13–15px | 400, `--muted` |
| Body / controls | 16–18px | 600 |

Card text is centred and balanced; long questions shrink through the clamp and wrap, never scroll horizontally.

## Space and shape

4 px base grid. Radius 2 px on cards and tiles (the family's hard edge), 8 px only on the rounded score buttons. Nothing floats: separation comes from 1 px `--line` borders and two panel tints, not from heavy shadows.

## Components

- **Screen shell**: full-viewport grid, `header` (title + home/back), `main` (scrolls if needed), `footer` (score bar). The footer is always visible on every screen.
- **Score bar**: two halves, each with editable team name (inline, tap to edit), huge score, and a `−` / `+` pair of 64 px buttons. Tap the score itself to open a small action sheet (reset game, rename teams, reset scores).
- **Board tile**: name, meta line (`7 / 10 Fragen` or `Aufgebraucht`), accent left bar when it has questions left, muted and struck-through when exhausted. Whole tile is the target.
- **Question card / answer card**: full-stage panel, one large text block, a single bottom action (`Antwort zeigen` → `Weiter`). Reveal is a short cross-fade; no motion that costs the host time.
- **Editor**: pool list → pool detail (topics accordion) → topic detail (question rows). Every row editable in place, drag-free reordering via explicit `↑` / `↓` buttons (touch-safe), delete behind a confirm.
- **Import/export**: export as file download and as copyable text; import via file picker and via textarea paste.

## Interaction rules

- Interaction lands on `pointerdown`-equivalent taps; no `hover` is required to reach anything, no `mousedown`/right-click semantics.
- All controls are `<button>` or a real form field; the container is not the click handler.
- `touch-action: manipulation` globally; no double-tap zoom, no 300 ms delay.
- Focus is visible (2 px `--accent` outline, offset 2 px) for keyboard users.
- Transitions 120–180 ms, disabled under `prefers-reduced-motion`.

## Responsive

- ≥ 1024 px: board tiles in a 4-column grid; score bar 25–30 % height.
- 640–1023 px: 3 columns, tile meta stays on one line.
- < 640 px portrait: 2 columns; score bar becomes a compact strip with 56 px buttons; card text uses the lower clamp bound.
- Landscape phone (height < 480 px): score bar collapses to a single slim row.

## What this app does not do

No pixelated photos, no animated pixel background, no countdown timer, no image-based question type. Those belong to Pixel Quiz.

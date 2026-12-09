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
| `--panel` | `#131313` | cards, board tiles, dock cells |
| `--panel-2` | `#1b1b1d` | raised rows, inputs |
| `--line` | `rgba(255,255,255,0.12)` | borders, dividers, dock separators |
| `--ink` | `#f4f4f5` | primary text |
| `--muted` | `#9b9b9b` | secondary text, counts, team names |
| `--accent` | `#ff6600` | primary action, tick fill, crown, focus ring |
| `--accent-ink` | `#241600` | text on accent |
| `--accent-soft` | `rgba(255,102,0,0.12)` | answer tint, notices |
| `--ok` | `#1fbb39` | score gain |
| `--danger` | `#ee481e` | destructive action, exhausted topic |

Dark only. A light theme is not part of this product.

## Type

Segoe UI stack (`'Segoe UI', Tahoma, Geneva, Verdana, sans-serif`), matching the family. No webfonts.

| Role | Size | Weight |
|---|---|---|
| Question / answer on the card | `clamp(32px, 5vw, 76px)` | 700 |
| Screen title | `clamp(20px, 2.2vw, 30px)` | 700 |
| Board tile name | `clamp(19px, 1.9vw, 28px)` | 600 |
| Board tile meta | 13–15px | 400, `--muted` |
| Score in the dock | `clamp(40px, 4vw, 56px)`; 26–38px at five or six teams | 700 |
| Team name in the dock | 13px, uppercase, 0.14em | 700, `--muted` |
| Body / controls | 16–18px | 600 |

Card text is left-aligned and balanced, and the display measure lives on the display element as `ch`. Long questions wrap; nothing scrolls horizontally and no word breaks mid-syllable.

## Space and shape

4 px base grid. Radius 2 px on cards and tiles (the family's hard edge), 8 px only on the rounded score buttons. Nothing floats: separation comes from 1 px `--line` borders and two panel tints, not from heavy shadows.

## Components

- **Screen shell**: full-viewport grid, `header` (back + title + menu — no brand block: the screen title is the identity, and the bar keeps one fixed height so it never jumps), `main` (scrolls if needed), `footer` (score dock). The dock is part of the game, not of the tooling: it is visible on the play screens and hidden in the editors and on the import screen.
- **Board**: a gap grid of independent tiles — 4 columns ≥1024 px, 3 columns 640–1023 px, 2 columns below. Each tile is its own bordered panel: a `⋯` in the top-right corner (that topic's reset) with the topic name starting below it, a row of ticks (one per question, filled to `used`), then `7 / 10 Fragen`. Exhausted tiles recess, strike their name and turn their ticks `--danger`. An incomplete last row simply ends; nothing is measured or clipped.
- **Score dock**: one column per team, two to six teams, separated by 1 px gaps over the line colour. Each column carries the editable team name (tap to rename), a small orange crown on every team that currently leads, the score, and a `−` / `+` pair of 56 px buttons beside it. A 3 px hairline along the bottom of each column is that team's share of all points. The menu is a button in the screen bar, never in the dock.
- **Question card / answer card**: full-stage panel, one large text block, one wide bottom action (`Antwort zeigen` → `Weiter`). The answer card tints its ground `--accent-soft` and sets the answer in `--accent`.
- **Home**: pool tiles at full width (one pool takes the whole measure), each with a `⋯` in its top-right corner for the pool-wide reset, then a `Werkzeuge` block with Editor and Import.
- **Editor**: pool list → pool detail (its topics) → topic detail (its questions). Two levels, never one long page. A name is a button with a pencil; tapping it opens the field with `Speichern` and `Abbrechen`. Rows reorder by dragging a grip (pointer events, so finger and mouse behave the same; arrow keys move a focused grip). Renaming opens a field with `Speichern` and `Abbrechen`; there is no inline rename on the pool list. Deleting asks inline. A topic carries a `Zufällige Reihenfolge` switch.
- **Import/export**: export as file download and as copyable text; import via file picker and via textarea paste.

## Interaction rules

- Interaction lands on `pointerdown`-equivalent taps; no `hover` is required to reach anything, no `mousedown`/right-click semantics.
- All controls are `<button>` or a real form field; the container is not the click handler.
- `touch-action: manipulation` globally; no double-tap zoom, no 300 ms delay.
- Focus is visible (2 px `--accent` outline, offset 2 px) for keyboard users. `Space` fires the primary action of a screen.
- Transitions 120–180 ms, disabled under `prefers-reduced-motion`.

## Responsive

- ≥ 1024 px: board in 4 columns; the dock one column per team.
- 640–1023 px: 3 columns, tile meta stays on one line.
- < 640 px: 2 columns; the dock wraps to two teams per row.
- Landscape phone (height < 480 px): the dock stays one row of every team; each column stacks name, score and the 56 px steppers so six teams still fit side by side.
- 320 px: each dock column holds name over score over steppers.

## What this app does not do

No pixelated photos, no animated pixel background, no countdown timer, no image-based question type. Those belong to Pixel Quiz.

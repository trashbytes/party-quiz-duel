# Party-Quiz-Duel

Browser quiz board for a live quiz evening with two teams — a static replacement for an old
Electron desktop quiz. No framework, no bundler, no build step, no dependencies, no backend:
`index.html` plus native ES modules and plain CSS.

Live: <https://trashbytes.github.io/party-quiz-duel/>

## Data model

```js
Pool    { id, name, custom: true, topics: [Topic] }
Topic   { id, name, questions: [Question] }
Question{ id, question, answer }
```

**The app ships no question material.** Every pool in `state.pools` was created in the editor
or imported; there is no built-in list, no read-only tier and no copy-to-own action, and a
fresh install must render the empty home state. Sample sets live in `examples/` as plain JSON
for the importer — nothing in `js/` may read that directory, and a change there needs no code
change. Every pool, topic and question carries a UUID.

Storage (all reads pass a normalizing validator, all writes are caught, both degrade silently):

| Key | Contents |
|---|---|
| `partyquizduel.pools` | own pools only (`custom: true`) |
| `partyquizduel.game` | `{ poolId, topicId, questionId, used: { [topicId]: n }, teams: [{ id, name, score }] }` |
| `partyquizduel.ui` | `{ lastPoolId }` — convenience only |

`teams` holds **two to six** entries; `id` is `team<n>` and doubles as the CSS hook
(`.team--team<n>`). A stored `{ scores, names }` pair from an older version is migrated on
read. Adding a team takes the first free slot, removing one is refused below two, and a
team's score uses the same shared `--share` hairline as everyone else.

`used[topicId]` is a **count**, not a set: questions are asked in authored order and the next
question is the first one not yet counted. A question is counted the moment its card is shown.
Choosing a *different* pool clears `used`; choosing the same pool keeps it.

## JSON format

Export produces an envelope. The importer accepts that envelope, a bare array of pools, a bare
array of topics, and the original Electron app's `{ "pools": [ [topic, …], … ] }` shape. Every
shape goes through the same validator in `js/store.js`; imported pools get fresh ids and keep
the file's order.

```json
{ "app": "party-quiz-duel", "version": 1, "pools": [
  { "name": "Mein Pool", "custom": true, "topics": [
    { "name": "Astronomie", "questions": [
      { "question": "Welcher Planet ist der Sonne am nächsten?", "answer": "Merkur" } ] } ] } ] }
```

## Conventions

- **UI text is German** and lives only in `js/strings.js` (flat object, `{n}` placeholders via
  `format()`). Code, comments, identifiers, README and error strings are English. A second
  language means a parallel object, not string literals in a view.
- Vanilla ES modules, one entry point (`js/app.js`). Views under `js/views/` render into
  `shell.main` and never keep their own state; state lives in `js/app.js` and is persisted
  through `js/store.js`.
- All DOM is built with `el()` in `js/app.js`. User data goes in through `text` (textContent)
  or as text nodes; **`innerHTML` is only for the icon set** in `js/icons.js`.
- No `alert`/`confirm`/`prompt`. Destructive actions use `inlineConfirm()`; transient feedback
  uses `toast()`; multi-option actions use `openSheet()`.
- Every tappable element is a real `<button>` or form field, at least 44 px (score `−`/`+` at
  least 56 px), `touch-action: manipulation`, no hover-only affordance, no right-click
  semantics. The score dock is present on every screen and carries the standing only —
  name, score, steppers, nothing else: no percentages, no share bar. The menu lives in the
  screen bar and its sheet opens under it; the leading team is marked with a small crown.
- CSS is one file (`css/app.css`) built on the tokens in `DESIGN.md`. Breakpoints: ≥1024 px
  4-column board, 640–1023 px 3 columns, <640 px 2 columns. The dock is one column per team
  on desktop and stays one row of teams on a landscape phone; below 640 px it wraps two teams
  per row.

## Verify in a real browser

```bash
node --check js/app.js          # and every other module
node scripts/smoke.mjs          # 92 assertions, headless Chromium over CDP
```

`scripts/smoke.mjs` starts its own static server, finds Chromium under `~/.cache/ms-playwright`,
and plays the app: load without console errors, pools and board, question → answer → board,
exhaustion, score persistence across a reload, editor create → export → delete → import on
`#/import`, legacy `pools: [[…]]` import, invalid-input handling, corrupt storage, 390 px and 320 px
layouts, and touch-target sizes **at desktop and phone widths**. Never weaken an assertion to
make it pass; fix the cause.

Editor structure, do not regress it:

- **Import lives on `#/import` only.** It used to sit inside the editor, and the home entry
  pointed at `#/editor?import=1`, which the router never understood — the entry landed on a
  placeholder. Anything that imports goes through the import screen.
- **Topics are flat.** No accordion, no collapsed state, no chevron: every topic renders its
  questions directly. A flat block needs no per-topic toggle and no `openTopics` set.
- **The topic action row must fit one line at 320 px.** Five controls (two icons, two labels,
  a separated delete) are tight; the row wraps and the two words shorten to `Name`/`+ Frage`
  below 381 px via `data-short`. The suite asserts one line and zero overflow at 390/320/1440.
- **Focus after a repaint uses `setTimeout`, never `requestAnimationFrame`.** A new topic
  opens its name field by itself; with rAF that silently never happened in a background tab.
  The suite neutralises rAF and requires the field to open anyway.

Two traps this suite was extended for, keep both:

- **The score bar must never be sized from the viewport.** It carried `min-height: 30vh;
  max-height: 34vh`, which capped it below its content height, so the `−`/`+` steppers were
  clipped at the bottom edge on *every* desktop size (it needed 329 px at 900 px viewport
  height, cap was 306 px). Height is content-driven with `min-height: 132px`; the digits use
  a fixed clamp, not `vh`, so a resize cannot reflow the bar. `Score bar layout` in the suite
  asserts no clipping at four sizes and that a short *wide* window keeps the desktop layout.
- **Short-window rules need a width guard.** The landscape-phone block keyed only on
  `max-height: 480px`, so a desktop window dragged short got the compressed phone bar. It is
  now `and (max-width: 959px)`.
- **A board tile is its own panel, never a cell of a shared canvas.** The board used to draw
  one tinted sheet with hairline rules between cells and then measured a cell after paint to
  `clip-path` the leftover columns away — with 13 topics at 1440 px that clipped three of
  four columns, so nine topics were invisible. The grid now has a gap and every tile its own
  border, so an incomplete last row simply ends. Do not reintroduce a measured clip, a
  `--cols`/`--clip-r` pair, a `fitBoard`/`attachBoards` pass or a ResizeObserver for the
  board: nothing about the board is measured any more, and the suite asserts exactly that.
- **The dock is a grid of `--teams` columns plus one gap over the line colour.** Five and six
  teams shrink the figures and tighten the padding; the steppers never go below 56 px, so a
  column stacks score and steppers when it is narrow (320 px, landscape phone). The name
  button hugs its text: a full-width invisible target turned a resting thumb into a rename.
- The touch-target check originally ran only at 1280 px, so a 28 px team-name target at 390 px
  shipped once. Any new score-bar rule must keep name and score at ≥44 px and the `−`/`+` at
  ≥56 px in the compact phone layout.
- The original Electron `quiz.json` stores `pools` as an array of topic arrays. The importer
  wraps that shape before validation; a regression there silently rejects real question sets.

Inline editor fields commit on `input` (question/answer) or on `change`/`blur`/`Enter`
(names). A headless test that sets `.value` and never blurs will not persist a rename — drive
the real pointer/keyboard, as a user does.

## Run locally

```bash
python3 -m http.server 8080     # then open http://localhost:8080
```

Needs a server, not `file://`, because the app loads module scripts.

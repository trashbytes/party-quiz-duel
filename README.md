# Party-Quiz-Duel

A browser quiz board for a live quiz evening with two to six teams. It replaces an old Electron
desktop app, keeps that app's flow, and adds an editor for own questions, JSON import/export
and browser-side persistence.

The app ships **no questions**. A fresh install starts empty; question sets come from the
editor or from a JSON file. Three ready-made sets live in [`examples/`](examples/) and reach
the app through **Importieren**.

Vanilla JavaScript with native ES modules and plain CSS. No framework, no bundler, no
build step, no dependencies, no backend. Everything runs in the browser; question material
and progress never leave the device.

Live: <https://trashbytes.github.io/party-quiz-duel/> — deployed by GitHub Pages from `main`,
the repository root is the site root.

## How to run

Serve the folder over HTTP and open it in a current browser:

```
python3 -m http.server 8081
# then open http://localhost:8081/
```

Opening `index.html` straight from disk mostly works, but a real HTTP server is the
supported path (module scripts and consistent storage behaviour).

## Using it

- `#/home` — pick a pool. `Editor` and `Importieren` sit below the list.
- `#/pool` — the topic board. A tile opens the next unused question of that topic and is
  disabled with `Aufgebraucht` once every question has been asked.
- `#/question` → `#/answer` — the full-stage card. `Antwort zeigen` reveals the answer,
  `Weiter` returns to the board.
- The score bar at the bottom is on every screen. Tap a team name to rename it, tap the
  score to open the menu (reset points, reset game, rename teams), `−`/`+` change the score.
- `#/editor` — your pools (create, rename, duplicate, delete, export). Nothing here
  imports; that is its own screen.
- `#/editor/pool/<id>` — one own pool as a flat list: every topic with its questions
  underneath, nothing collapsed. Actions carry words (`Umbenennen`, `+ Frage`); only
  reordering and deleting stay icons because they repeat on every row.
- `#/import` — the one place JSON comes in, reached from `Importieren` on the home screen.
  Accepts a file or pasted JSON, keeps the file's order and never touches existing pools.

Extras for keyboard users: `Escape` goes back one screen, `Space`/`Enter` triggers the
primary action of the current screen.

## JSON format

Export writes a small envelope; the importer also accepts a bare array of pools, a
bare array of topics, and the shape the original Electron app used
(`{ "pools": [ [topic, …], … ] }`, a bare topic array per pool). All shapes go through
the same validation. Imported pools always receive fresh ids, so an import never
overwrites or collides with an existing pool, and the order of the file is kept.

```json
{
  "app": "party-quiz-duel",
  "version": 1,
  "pools": [
    {
      "name": "Mein Pool",
      "custom": true,
      "topics": [
        {
          "name": "Astronomie",
          "questions": [
            { "question": "Welcher Planet ist der Sonne am nächsten?", "answer": "Merkur" }
          ]
        }
      ]
    }
  ]
}
```

A question needs a non-empty `question` and `answer`. A topic needs a name and a
`questions` array; a pool needs a name and a `topics` array. Invalid input is rejected
with `Ungültiges Format: …` naming the exact spot and leaves existing data untouched.

## Storage keys

All state lives in `localStorage`:

| Key | Contents |
|---|---|
| `partyquizduel.pools` | JSON array of own pools only |
| `partyquizduel.game` | `{ poolId, topicId, questionId, used: { [topicId]: n }, scores: { team1, team2 }, names: { team1, team2 } }` |
| `partyquizduel.ui` | `{ lastPoolId }` — a convenience, never required to play |

The keys are namespaced by the app name. Renaming the app therefore starts from empty
storage on every device: own pools and a running game saved under an older prefix are not
migrated, by design. Export a pool before switching if it should survive.

Every read passes a normalizing validator: corrupt or foreign data degrades to defaults
instead of throwing, and one broken key never wipes the others. Every write is caught as
well; without storage the app keeps working in memory for the open tab and says so.

## Development checks

```
node --check js/app.js                     # and every other module
node scripts/smoke.mjs                     # headless Chromium over CDP, no dependencies
```

`scripts/smoke.mjs` starts its own static server on port 8081, finds the Chromium that
Playwright installed under `~/.cache/ms-playwright`, and asserts the full flow in 71 checks:
load without errors, pools and board, question → answer → board, exhaustion, score
persistence, an editor export/delete/import round trip, 390 px and 320 px layouts, touch
target sizes, and the score-bar/board layout rules — no clipped steppers at any size, the
desktop bar in a short wide window, the board clipped on first paint, and a resize round
trip that has to restore the exact layout of a fresh load.

## Assumptions

- **No shipped questions.** An empty app is the default state, and the home screen says so.
  `examples/` holds sample sets and the format reference; the app never reads that directory.
- **Ids.** Every pool, topic and question gets a UUID, whether it was created in the editor or
  imported. Imports always receive fresh ids, so nothing can collide with an existing pool.
- **"Used" is a count per topic.** Questions are asked in authored order; the next
  question of a topic is the first one not yet counted. A question is counted the moment
  its question card is shown, and `questionId` remembers it so the answer reveal and a
  reload point at the same card.
- **New game vs new pool.** Choosing a different pool clears all used counts (with a
  one-line confirmation on the board). Choosing the same pool again keeps them. `Spiel
  zurücksetzen` clears the used counts but keeps the scores and names.
- **Score edits.** `−` may take a team below zero; nothing in the brief forbids it and
  corrections sometimes need it. Team names fall back to `Team 1`/`Team 2` when emptied.
- **Empty question drafts.** A newly added question row that has no question text is not
  playable and is not counted until text is entered.
- **Deleting the running pool** clears `poolId`; the app then asks for a pool instead of
  pointing at something that no longer exists.
- **Dialogs.** No `alert`, `confirm` or `prompt` is used anywhere; destructive actions
  use an inline confirm row.
- **Download fallback.** If a browser blocks the download, the exported JSON is placed in
  the import field instead and a toast says so, so the export is never lost.
- **Language.** All German UI text lives in `js/strings.js` as a flat object; code,
  comments and this README are English so a second language can be added later.

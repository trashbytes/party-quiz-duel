# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vanilla JavaScript with native ES modules and plain CSS, no build step and no bundler. The app must work when served as static files from GitHub Pages. Third-party code is not used: no framework, no jQuery, no SCSS.

## Users

Two groups, both present at the same time and at the same screen:

- **The host**: runs the quiz evening. Sits at a laptop connected to a TV or projector, or holds a tablet. Drives the whole session: picks a pool, opens a topic, reads the question aloud, reveals the answer, awards or deducts points.
- **The players**: a room of people split into exactly two teams. They watch the shared screen and shout answers. They do not touch the device.

The user also prepares quizzes alone beforehand: he writes his own questions in the editor, or imports a question set he received as a JSON file.

## Product Purpose

A browser quiz board for a live quiz evening, modelled on the classic Jeopardy-style topic board. Success means the host never has to explain the UI, never has to hunt for a button while a room waits, and can run a whole evening without a mouse — a finger on a tablet does everything.

This replaces an Electron desktop app from 2017 that only ran on Windows. The web version keeps that app's question material and flow, drops Electron, and adds what was missing: an editor for own questions, JSON import/export and browser-side persistence.

## Positioning

Pixel Quiz asks one player to guess a pixelated photo. This is the other half of a games night: a shared board for a whole room, driven by one host, with the questions stored on the device rather than on a server. No accounts, no backend, no network after the first load.

## Operating Context

- Used live, in a room, often on a TV or projector at 1080p, sometimes on a tablet or phone in portrait.
- The host reads aloud from the screen from a distance of one to three metres, so text is large and contrast is high.
- A typical evening: pick a pool, work through several topics, keep two team scores visible the whole time.
- Question sets travel as JSON files between people (the host receives one from someone else, or hands his own to another host).
- Preparation happens on a desktop browser; the question material is German.

## Capabilities and Constraints

Confirmed:

1. **No shipped questions.** The app contains no question material. A fresh install starts with an empty pool list and a home screen that says what to do next; every pool is one the user created or imported. There is no read-only tier and no copy action.
2. **Example sets live in the repository**, under `examples/`, as plain JSON for the importer. The app never reads them; a first-time user reaches them through **Importieren**.
3. **Pools** live in `localStorage` and are created, renamed, duplicated and deleted in the app.
4. **Editor**: topics and their questions can be created, edited, reordered and deleted. Question and answer are free text.
5. **JSON import/export**: export one pool or all user pools; import a JSON file or pasted JSON. Invalid input is rejected with a readable message and never destroys existing data.
6. **Flow**: pool selection → topic board → question card → answer reveal → back to the board. A topic shows how many of its questions are already used and cannot be opened again once exhausted.
7. **Exhausted questions are marked as used for the current run**, so the same question is not asked twice in one evening. Used state resets with a new game.
8. **Two teams, names editable, score persisted** for the current evening. Points are given with explicit `+` / `−` buttons; each press is one point. A reset clears both scores.
9. **Everything is touch-first**: no interaction depends on right-click, hover or a keyboard. Primary targets are at least 56 px, secondary at least 44 px. Works in portrait and landscape without horizontal scrolling.
10. **No backend, no telemetry, no external fonts or assets.** All storage is local. The app must keep working when opened from a plain static file server.
11. **UI language is German.** Strings live in one place so a second language can be added later.
12. Everything the user sees survives a reload: scores, used questions of the running game, own pools, team names.

Explicitly undecided: deployment target beyond GitHub Pages, question-set sharing beyond file export, any multi-device or online play.

## Brand Commitments

Belongs to the trashbytes family of apps. The sibling app Pixel Quiz sets the visual family: near-black panels, one saturated orange accent, bold Segoe UI, generous type. This app must look like a relative of Pixel Quiz without copying its pixelated-photo imagery.

## Evidence on Hand

- `examples/`: three ready-made question sets taken from the original app's `quiz.json` (25 topics, 290 questions in total), as JSON files the importer accepts, plus a README that documents the format.
- `.reference/`: the original Electron app's files (`index.html`, `renderer.js`, `styles.css`, `main.js`, `quiz.json`) for behaviour reference only. They are not to be shipped or copied.

## Product Principles

1. The room is watching: every state must be readable at a glance from three metres away.
2. The host's finger is the only input: if it needs a mouse, a right-click or two hands, it is wrong.
3. Never lose the evening's progress to a misclick or a reload.
4. Prepared content is precious: import and edit paths never destroy questions without an explicit confirmation.
5. Ship as static files: no build step, no dependencies, no service beyond HTTP.

## Accessibility & Inclusion

High text contrast on a dark surface, no colour-only state signalling (used topics also show a count and a distinct label), visible focus rings for keyboard users as a graceful extra, `prefers-reduced-motion` respected, and layout that survives 320 px width as well as 1920 px.

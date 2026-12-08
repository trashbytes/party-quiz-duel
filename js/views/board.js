// #/pool — the topic board. One tile per topic, disabled once it is exhausted.
import { strings } from '../strings.js';
import { el, actionButton, navigate, saveGame, toast, state, findPool, plural } from '../app.js';
import { countPool } from '../store.js';

export function renderBoard() {
  const pool = state.game.poolId ? findPool(state.game.poolId) : null;

  if (!pool) {
    return {
      title: strings.boardTitle,
      backTo: '#/home',
      layout: 'page',
      body: el('div', { class: 'centered' }, [
        el('p', { class: 'lead', text: strings.homeIntro }),
        actionButton(strings.homeTitle, {
          className: 'btn--primary btn--lg',
          'data-primary': 'true',
          onClick: () => { location.hash = '#/home'; },
        }),
      ]),
    };
  }

  // A notice set by pool selection is shown once, inline, and then dropped.
  const notice = sessionStorage.getItem('partyquizduel.notice');
  if (notice) sessionStorage.removeItem('partyquizduel.notice');

  const { topics: topicCount, questions: questionCount } = countPool(pool);
  const board = el('div', { class: 'board', role: 'list' });
  let done = 0;

  for (const topic of pool.topics) {
    const total = topic.questions.length;
    const rawUsed = state.game.used[topic.id] || 0;
    const used = Math.min(rawUsed, total);
    const exhausted = total > 0 && used >= total;
    const disabled = total === 0 || exhausted;
    if (exhausted) done += 1;
    board.append(topicTile(pool, topic, { used, total, exhausted, disabled }));
  }

  const body = el('div', { class: 'boardwrap' });
  const columns = boardColumns();
  board.style.setProperty('--cols', String(columns));
  if (notice) body.append(el('p', { class: 'notice', role: 'status', text: notice }));
  if (pool.topics.length === 0) {
    body.append(el('div', { class: 'empty empty--pool' }, [
      el('p', { class: 'empty__text', text: strings.emptyPool }),
      pool.custom
        ? navButton(strings.emptyPoolAction, `#/editor/pool/${pool.id}`, 'btn--primary')
        : null,
    ]));
  } else {
    body.append(board);
    // Columns are written now so the CSS rules match before the first paint; the
    // clip-path itself is measured in app.js after the tree is attached (see
    // attachBoards), because a detached board has no layout and measures as zero.
    board.style.setProperty('--cols', String(columns));
    if (done === pool.topics.length) {
      body.append(el('p', { class: 'board__done', role: 'status', text: strings.boardDone }));
    }
  }
  return {
    title: pool.name,
    subtitle: `${plural(strings.questionsOne, strings.questionsMany, questionCount)} · ${plural(strings.topicsOne, strings.topicsMany, topicCount)}`,
    backTo: '#/home',
    layout: 'page',
    body,
  };
}

function topicTile(pool, topic, { used, total, exhausted, disabled }) {
  const tile = el('button', {
    type: 'button',
    class: `tile${exhausted ? ' tile--done' : ''}${total === 0 ? ' tile--empty' : ''}`,
    role: 'listitem',
    'data-topic-id': topic.id,
    'aria-label': disabled
      ? `${topic.name}, ${exhausted ? strings.exhausted : strings.noQuestions}`
      : `${topic.name}, ${topic.questions.length} ${topic.questions.length === 1 ? 'Frage' : 'Fragen'}`,
  });
  if (disabled) {
    tile.disabled = true;
    tile.setAttribute('aria-disabled', 'true');
  }
  const count = el('span', { class: 'tile__count' }, [
    el('span', { class: 'tile__used', text: String(used) }),
    el('span', { class: 'tile__slash', text: '/' }),
    el('span', { class: 'tile__total', text: String(total) }),
    el('span', { class: 'tile__unit', text: total === 1 ? 'Frage' : 'Fragen' }),
  ]);
  const meta = el('span', { class: 'tile__meta' }, [
    exhausted ? el('span', { class: 'tile__tag', text: strings.exhausted }) : null,
    total === 0 ? el('span', { class: 'tile__tag', text: strings.noQuestions }) : null,
    exhausted || total === 0 ? null : count,
  ]);
  if (exhausted || total === 0) {
    // The count stays readable as a struck-out figure, not as colour alone.
    meta.append(count);
  }
  tile.append(el('span', { class: 'tile__name', text: topic.name }), meta);
  if (!disabled) {
    tile.addEventListener('click', () => openTopic(topic.id));
  }
  return tile;
}

function openTopic(topicId) {
  const pool = state.game.poolId ? findPool(state.game.poolId) : null;
  if (!pool) return navigate('#/home');
  const topic = pool.topics.find((t) => t.id === topicId);
  if (!topic || topic.questions.length === 0) return;
  const used = state.game.used[topicId] || 0;
  if (used >= topic.questions.length) {
    toast(strings.exhausted);
    return;
  }
  state.game.topicId = topicId;
  saveGame();
  navigate('#/question');
}

/** The grid's column count at the current width, mirroring css/app.css. */
export function boardColumns() {
  const width = window.innerWidth;
  if (width < 640) return 2;
  if (width < 1024) return 3;
  return 4;
}

/**
 * Clips the empty cells of an incomplete last row. The gap is zero, so every cell is
 * exactly one column wide and one row tall; measuring one tile is enough. Only call this
 * on a board that is already in the document — a detached board measures as zero.
 */
export function fitBoard(board) {
  const tiles = board.querySelectorAll('.tile');
  const columns = boardColumns();
  const leftover = tiles.length % columns;
  if (!tiles.length || leftover === 0) {
    board.style.setProperty('--clip-r', '0px');
    return;
  }
  const cell = tiles[0].getBoundingClientRect();
  board.style.setProperty('--clip-r', `${(columns - leftover) * cell.width}px`);
}

/**
 * Fits every board and keeps it fitted.
 *
 * A ResizeObserver is the right primitive here, not a resize listener: it fires *after*
 * layout, so the cell measurement is always fresh, and it fires again when a background
 * tab becomes visible. A requestAnimationFrame-based refit looked correct in a visible tab
 * and silently never ran in a hidden one (rAF is throttled to zero there), which is exactly
 * the case where the user returns to a stale board.
 */
export function attachBoards() {
  if (!observer && typeof ResizeObserver === 'function') {
    observer = new ResizeObserver(() => {
      for (const board of document.querySelectorAll('.board')) {
        board.style.setProperty('--cols', String(boardColumns()));
        fitBoard(board);
      }
    });
  }
  for (const board of document.querySelectorAll('.board')) {
    board.style.setProperty('--cols', String(boardColumns()));
    fitBoard(board);
    if (observer) observer.observe(board);
  }
  if (!visibilityHooked) {
    visibilityHooked = true;
    // A tab that was in the background when it was resized gets one guaranteed re-fit here.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      for (const board of document.querySelectorAll('.board')) {
        board.style.setProperty('--cols', String(boardColumns()));
        fitBoard(board);
      }
    });
  }
}

let observer = null;
let visibilityHooked = false;

function navButton(label, hash, className = 'btn--ghost') {
  const button = el('button', { type: 'button', class: `btn ${className} btn--lg`, 'data-primary': 'true' }, label);
  button.addEventListener('click', () => { location.hash = hash; });
  return button;
}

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
  if (notice) body.append(el('p', { class: 'notice', role: 'status', text: notice }));
  if (pool.topics.length === 0) {
    body.append(el('div', { class: 'empty empty--pool' }, [
      el('p', { class: 'empty__text', text: strings.emptyPool }),
      navButton(strings.emptyPoolAction, `#/editor/pool/${pool.id}`, 'btn--primary'),
    ]));
  } else {
    body.append(board);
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
  // An exhausted topic says it with its full ticks and a recessed tile: no word needed.
  const meta = el('span', { class: 'tile__meta' }, [
    total === 0 ? el('span', { class: 'tile__tag', text: strings.noQuestions }) : null,
    tickRow(used, total),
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

/**
 * One tick per question, filled up to `used`. Ten ticks read as a bar from across a room;
 * beyond twelve the row would stop being countable, so the figure alone carries it then.
 */
function tickRow(used, total) {
  if (total < 2 || total > 12) return null;
  const row = el('span', { class: 'tile__ticks', 'aria-hidden': 'true' });
  for (let i = 0; i < total; i += 1) {
    row.append(el('span', { class: i < used ? 'tick tick--on' : 'tick' }));
  }
  return row;
}

function navButton(label, hash, className = 'btn--ghost') {
  const button = el('button', { type: 'button', class: `btn ${className} btn--lg`, 'data-primary': 'true' }, label);
  button.addEventListener('click', () => { location.hash = hash; });
  return button;
}
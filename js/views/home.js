// #/home — pool selection. Every pool here is one the user created or imported; the app
// ships no question material of its own. Example sets live in the repository under
// examples/ and reach the app through #/import.
import { strings } from '../strings.js';
import { icon } from '../icons.js';
import {
  el, plural, num, navigate, saveGame, saveUi, state, findPool, iconButton, openResetMenu,
} from '../app.js';
import { countPool } from '../store.js';

export function renderHome() {
  const pools = state.pools;

  const list = el('div', { class: 'pool-list' });
  for (const pool of pools) list.append(poolCard(pool));

  if (pools.length === 0) {
    list.append(el('div', { class: 'empty empty--home' }, [
      el('p', { class: 'empty__text', text: strings.homeEmptyTitle }),
      el('p', { class: 'empty__hint', text: strings.homeEmptyHint }),
    ]));
  }

  const shelf = el('nav', { class: 'shelf', 'aria-label': strings.toolsHead }, [
    shelfItem('edit', strings.openEditor, strings.openEditorHint, () => navigate('#/editor')),
    shelfItem('upload', strings.openImport, strings.openImportHint, () => navigate('#/import')),
  ]);
  const tools = el('section', { class: 'home__tools' }, [
    el('h2', { class: 'section-head', text: strings.toolsHead }),
    shelf,
  ]);

  return {
    title: strings.homeTitle,
    subtitle: pools.length ? strings.homeIntro : null,
    layout: 'page',
    body: el('div', { class: 'home' }, [list, tools]),
  };
}

function poolCard(pool) {
  const { topics, questions } = countPool(pool);
  const current = state.game.poolId === pool.id;
  const used = pool.topics.reduce((sum, t) => sum + Math.min(state.game.used[t.id] || 0, t.questions.length), 0);
  const done = used >= questions && questions > 0;

  const button = el('button', {
    type: 'button',
    class: 'pool',
    'data-pool-id': pool.id,
    'aria-label': `${pool.name}, ${plural(strings.topicsOne, strings.topicsMany, topics)}, ${plural(strings.questionsOne, strings.questionsMany, questions)}`,
  });
  const head = el('span', { class: 'pool__head' }, [
    el('span', { class: 'pool__name', text: pool.name }),
    current ? el('span', { class: 'tag tag--live', text: 'Aktiv' }) : null,
  ]);
  const meta = el('span', { class: 'pool__meta' }, [
    el('span', { text: plural(strings.topicsOne, strings.topicsMany, topics) }),
    el('span', { class: 'pool__dot', 'aria-hidden': 'true', text: '·' }),
    el('span', { text: plural(strings.questionsOne, strings.questionsMany, questions) }),
  ]);
  const progress = questions > 0
    ? el('span', { class: 'pool__progress', 'aria-hidden': 'true' }, `${num(used)} / ${num(questions)}`)
    : null;
  button.append(head, meta);
  // append(null) would print the word "null" into the card: add the progress only when it exists.
  if (progress) button.append(progress);
  if (questions > 0) {
    const fill = el('span', { class: 'pool__fill' });
    fill.style.width = `${Math.round((used / questions) * 100)}%`;
    button.append(el('span', { class: 'pool__bar', 'aria-hidden': 'true' }, [fill]));
  }
  if (done) button.classList.add('pool--done');
  if (current) button.classList.add('pool--current');

  button.addEventListener('click', () => choosePool(pool.id));

  // Reopening every question of this pool: the card carries the menu, not the bar.
  const wrap = el('div', { class: 'pool-wrap' }, [
    button,
    iconButton('more', `${pool.name} — ${strings.more}`, {
      className: 'btn--ghost pool__more',
      onClick: () => openResetMenu({ pool }),
    }),
  ]);
  return wrap;
}

export function choosePool(poolId) {
  const pool = findPool(poolId);
  if (!pool) return;
  const changed = state.game.poolId !== poolId;
  state.game.poolId = poolId;
  if (changed) {
    state.game.used = {};
    state.game.orders = {};
    state.game.topicId = null;
    state.game.questionId = null;
  }
  state.ui = { ...state.ui, lastPoolId: poolId };
  saveGame();
  saveUi();
  if (changed && pool.topics.length === 0) {
    navigate(`#/editor/pool/${pool.id}`);
    return;
  }
  navigate('#/pool');
}

function shelfItem(iconName, label, hint, onClick) {
  const button = el('button', { type: 'button', class: 'shelf__item', 'aria-label': `${label}: ${hint}` });
  const mark = el('span', { class: 'shelf__icon', 'aria-hidden': 'true' });
  // Icon markup from js/icons.js only — never user data. Same rule as el()'s `html` prop.
  mark.innerHTML = icon(iconName);
  button.append(mark, el('span', { class: 'shelf__text' }, [
    el('span', { class: 'shelf__label', text: label }),
    el('span', { class: 'shelf__hint', text: hint }),
  ]));
  button.addEventListener('click', onClick);
  return button;
}

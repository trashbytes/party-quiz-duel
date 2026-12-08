// #/home — pool selection. Custom pools first, then the three built-in pools.
import { strings } from '../strings.js';
import { icon } from '../icons.js';
import { el, actionButton, plural, num, navigate, saveGame, saveUi, state, findPool } from '../app.js';
import { getBuiltinPools } from '../builtin.js';
import { countPool } from '../store.js';

export function renderHome() {
  const custom = state.pools;
  const builtin = getBuiltinPools();
  const available = custom.length + builtin.length;

  const list = el('div', { class: 'pool-list' });

  if (custom.length) list.append(sectionLabel(strings.customPool));
  for (const pool of custom) list.append(poolCard(pool));

  if (builtin.length) list.append(sectionLabel(strings.builtinPool));
  for (const pool of builtin) list.append(poolCard(pool));

  if (!available) {
    list.append(el('p', { class: 'empty', text: strings.emptyPool }));
  }

  const shelf = el('nav', { class: 'shelf', 'aria-label': strings.appName }, [
    shelfItem('edit', strings.openEditor, strings.openEditorHint, () => navigate('#/editor')),
    shelfItem('upload', strings.openImport, strings.openImportHint, () => navigate('#/editor?import=1')),
  ]);

  return {
    title: strings.homeTitle,
    subtitle: available ? strings.homeIntro : null,
    layout: 'page',
    body: el('div', { class: 'home' }, [list, shelf]),
  };
}

function sectionLabel(text) {
  return el('p', { class: 'list-label', text });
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
  });  const head = el('span', { class: 'pool__head' }, [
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
  const chevron = el('span', { class: 'pool__go', 'aria-hidden': 'true', html: icon('back') });
  button.append(head, meta, progress, chevron);
  if (done) button.classList.add('pool--done');
  if (current) button.classList.add('pool--current');

  button.addEventListener('click', () => choosePool(pool.id));
  return button;
}

export function choosePool(poolId) {
  const pool = findPool(poolId);
  if (!pool) return;
  const changed = state.game.poolId !== poolId;
  state.game.poolId = poolId;
  if (changed) {
    state.game.used = {};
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
  if (changed) {
    sessionStorage.setItem('partyquizduel.notice', strings.poolChanged);
  }
}

function shelfItem(iconName, label, hint, onClick) {
  const button = el('button', { type: 'button', class: 'shelf__item', 'aria-label': `${label}: ${hint}` });
  const mark = el('span', { class: 'shelf__icon', 'aria-hidden': 'true' });
  mark.innerHTML = icon(iconName);
  button.append(mark, el('span', { class: 'shelf__text' }, [
    el('span', { class: 'shelf__label', text: label }),
    el('span', { class: 'shelf__hint', text: hint }),
  ]));
  button.addEventListener('click', onClick);
  return button;
}

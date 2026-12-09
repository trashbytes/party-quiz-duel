// #/editor — the list of the user's pools. Import lives on its own screen; nothing here
// refers to it. The app ships no question material, so there is nothing to copy either.
import { strings } from '../strings.js';
import {
  el, actionButton, iconButton, inlineConfirm, navigate, savePools, state, num, plural,
} from '../app.js';
import { countPool, newId, format } from '../store.js';
import { exportPool, exportAll } from '../export.js';

export function renderEditor() {
  const body = el('div', { class: 'editor' });

  body.append(el('h2', { class: 'section-head', text: strings.editorPools }));
  const list = el('div', { class: 'rows' });
  if (state.pools.length === 0) {
    list.append(el('div', { class: 'empty empty--editor' }, [
      el('p', { class: 'empty__text', text: strings.emptyEditorTitle }),
      el('p', { class: 'empty__hint', text: strings.emptyEditorHint }),
    ]));
  }
  for (const pool of state.pools) list.append(poolRow(pool));
  body.append(list);

  // The action sits under the list, where the pool it creates will appear.
  body.append(el('div', { class: 'editor__bar' }, [
    actionButton(strings.newPool, { className: 'btn--primary', iconName: 'plusBox', onClick: createPool }),
    state.pools.length > 0
      ? actionButton(strings.exportAll, {
        className: 'btn--ghost',
        iconName: 'download',
        onClick: exportAll,
      })
      : null,
  ]));

  return {
    title: strings.editorTitle,
    backTo: '#/home',
    layout: 'page',
    body,
  };
}

function counts(pool) {
  const { topics, questions } = countPool(pool);
  return `${plural(strings.topicsOne, strings.topicsMany, topics)} · ${plural(strings.questionsOne, strings.questionsMany, questions)}`;
}

function poolRow(pool) {
  const row = el('div', { class: 'row', dataset: { poolId: pool.id } });
  const main = el('button', {
    type: 'button',
    class: 'row__main',
    'aria-label': `${pool.name} — ${strings.openPool}`,
  }, [
    el('span', { class: 'row__name', text: pool.name }),
    el('span', { class: 'row__meta', text: counts(pool) }),
  ]);
  main.addEventListener('click', () => navigate(`#/editor/pool/${pool.id}`));

  // No rename here: the pool's name is edited in the pool editor, together with its topics.
  row.append(main, el('div', { class: 'row__tools' }, [
    iconButton('download', `${pool.name} — ${strings.exportAction}`, { className: 'btn--ghost', onClick: () => exportPool(pool) }),
    iconButton('trash', `${pool.name} — ${strings.delete}`, { className: 'btn--ghost btn--danger-ghost', onClick: () => askDeletePool(row, pool) }),
  ]));
  return row;
}

function createPool() {
  const pool = { id: newId(), name: uniquePoolName(strings.newPoolName), custom: true, topics: [] };
  state.pools.unshift(pool);
  savePools();
  navigate(`#/editor/pool/${pool.id}`);
}

/** A pool name that is not taken yet, so two "Neuer Pool" never collide. */
export function uniquePoolName(base) {
  const taken = new Set(state.pools.map((p) => p.name));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base} ${n}`)) n += 1;
  return `${base} ${n}`;
}

function askDeletePool(row, pool) {
  const { topics, questions } = countPool(pool);
  inlineConfirm(row, format(strings.confirmDeletePool, {
    name: pool.name, topics: num(topics), questions: num(questions),
  }), {
    onConfirm: () => {
      state.pools = state.pools.filter((p) => p.id !== pool.id);
      savePools();
      // The running game must not point at a deleted pool.
      if (state.game.poolId === pool.id) {
        state.game.poolId = null;
        state.game.used = {};
        state.game.topicId = null;
        state.game.questionId = null;
      }
      navigate('#/editor');
    },
    onCancel: () => { navigate('#/editor'); },
  });
}


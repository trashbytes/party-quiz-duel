// #/editor — the list of the user's pools. Import lives on its own screen; nothing here
// refers to it. The app ships no question material, so there is nothing to copy either.
import { strings } from '../strings.js';
import {
  el, actionButton, iconButton, inlineConfirm, navigate, openSheet, closeSheet, savePools, state,
  num, plural, toast, resetPoolQuestions,
} from '../app.js';
import { countPool, newId, envelope, format } from '../store.js';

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
    iconButton('more', `${pool.name} — ${strings.resetAllQuestions}`, {
      className: 'btn--ghost', onClick: () => openPoolMenu(pool),
    }),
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

/** The pool's own actions, in its row: today only resetting the question progress. */
function openPoolMenu(pool) {
  const body = el('div', { class: 'menu' });
  body.append(actionButton(strings.resetAllQuestions, {
    className: 'btn--ghost btn--row',
    iconName: 'reset',
    onClick: () => {
      closeSheet();
      resetPoolQuestions(pool);
    },
  }));
  body.append(el('p', { class: 'menu__note', text: strings.resetNotePool }));
  openSheet({ title: pool.name, content: body });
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
      location.hash = '#/editor';
    },
    onCancel: () => { location.hash = '#/editor'; },
  });
}

// ---------- export ----------

// A stable download name: a date stamp would churn the file list for no benefit.
const ENVELOPE_FILE = 'party-quiz-duel-export';

function downloadJSON(data) {
  try {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = el('a', { href: url, download: `${ENVELOPE_FILE}.json` });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch {
    return false;
  }
}

/**
 * Download, and when the browser blocks it, open the import screen with the JSON ready to
 * copy. The import field used to live in this screen; it lives on its own screen now.
 */
function deliver(data) {
  if (downloadJSON(data)) {
    toast(strings.downloadDone, 'ok');
    return;
  }
  try {
    sessionStorage.setItem('partyquizduel.export', JSON.stringify(data, null, 2));
  } catch {
    // Nothing left to fall back to; the toast still names the problem.
  }
  navigate('#/import');
  toast(strings.copyFailed, 'error');
}

function exportPool(pool) {
  deliver(envelope([pool]));
}

function exportAll() {
  if (state.pools.length === 0) return;
  deliver(envelope(state.pools));
}

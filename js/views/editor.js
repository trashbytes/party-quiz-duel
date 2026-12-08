// #/editor — the list of own pools plus the read-only built-in pools with a copy action.
// Import lives on the home screen only; nothing here refers to it.
import { strings } from '../strings.js';
import {
  el, actionButton, iconButton, inlineConfirm, navigate, savePools, state, num, plural, toast,
} from '../app.js';
import { getBuiltinPools } from '../builtin.js';
import { countPool, newId, clonePool, envelope, format } from '../store.js';
import { copyBuiltin } from './pool-editor.js';

export function renderEditor() {
  const body = el('div', { class: 'editor' });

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

  body.append(el('h2', { class: 'section-head', text: strings.builtinPool }));
  body.append(el('p', { class: 'section-note', text: strings.builtinCopyHint }));
  const builtinList = el('div', { class: 'rows' });
  for (const pool of getBuiltinPools()) builtinList.append(builtinRow(pool));
  body.append(builtinList);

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

  row.append(main, el('div', { class: 'row__tools' }, [
    iconButton('edit', `${pool.name} — ${strings.renameAction}`, { className: 'btn--ghost', onClick: () => renamePool(row, pool) }),
    iconButton('copy', `${pool.name} — ${strings.duplicateAction}`, { className: 'btn--ghost', onClick: () => duplicatePool(pool) }),
    iconButton('download', `${pool.name} — ${strings.exportAction}`, { className: 'btn--ghost', onClick: () => exportPool(pool) }),
    iconButton('trash', `${pool.name} — ${strings.delete}`, { className: 'btn--ghost btn--danger-ghost', onClick: () => askDeletePool(row, pool) }),
  ]));
  return row;
}

function builtinRow(pool) {
  const row = el('div', { class: 'row row--builtin' });
  const main = el('div', { class: 'row__main row__main--static' }, [
    el('span', { class: 'row__name', text: pool.name }),
    el('span', { class: 'row__meta', text: counts(pool) }),
  ]);
  const tools = el('div', { class: 'row__tools' }, [
    actionButton(strings.copyAction, {
      className: 'btn--ghost btn--sm',
      iconName: 'copy',
      'aria-label': `${pool.name} — ${strings.copyAction}`,
      onClick: () => copyBuiltin(pool),
    }),
  ]);
  row.append(main, tools);
  return row;
}

function createPool() {
  const pool = { id: newId(), name: uniquePoolName(strings.newPoolName), custom: true, topics: [] };
  state.pools.unshift(pool);
  savePools();
  navigate(`#/editor/pool/${pool.id}`);
}

function duplicatePool(pool) {
  const copy = clonePool(pool);
  copy.name = uniquePoolName(pool.name, true);
  const index = state.pools.findIndex((p) => p.id === pool.id);
  state.pools.splice(index + 1, 0, copy);
  savePools();
  navigate('#/editor');
}

export function uniquePoolName(base, withCopy = false) {
  const stem = withCopy ? `${base}${strings.copySuffix}` : base;
  const taken = new Set(state.pools.map((p) => p.name));
  if (!taken.has(stem)) return stem;
  let n = 2;
  while (taken.has(`${stem} ${n}`)) n += 1;
  return `${stem} ${n}`;
}

function renamePool(row, pool) {
  const main = row.querySelector('.row__main');
  const field = el('input', {
    type: 'text',
    class: 'field field--inline',
    value: pool.name,
    maxlength: '200',
    'aria-label': strings.poolNamePlaceholder,
    autocomplete: 'off',
    enterkeyhint: 'done',
  });
  main.replaceWith(field);
  field.focus();
  field.select();
  let done = false;
  const commit = (keep) => {
    if (done) return;
    done = true;
    const next = field.value.trim();
    if (keep && next) pool.name = next;
    savePools();
    location.hash = '#/editor';
  };
  field.addEventListener('input', () => { done = false; });
  field.addEventListener('blur', () => commit(true));
  field.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') { event.preventDefault(); done = false; commit(true); }
    else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); done = false; commit(false); }
  });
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

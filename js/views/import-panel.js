// #/import — the one place JSON comes in. A file picker and a paste field both go through
// the same validator in store.js. Failures are named precisely and existing data stays
// untouched. The editor no longer carries an import panel; this is its own screen.
import { strings } from '../strings.js';
import { el, actionButton, toast, savePools, state, num, navigate } from '../app.js';
import { parseImport, importErrorMessage, newId, format } from '../store.js';

const MAX_FILE = 4 * 1024 * 1024;

export function renderImport() {
  const body = el('div', { class: 'importpage' });
  body.append(el('p', { class: 'section-note', text: strings.importIntro }));

  // No inner heading: the screen title already says "Importieren".
  const panel = el('section', { class: 'import', id: 'import', 'aria-label': strings.importTitle });

  const fileInput = el('input', {
    type: 'file', accept: '.json,application/json', class: 'visually-hidden', id: 'import-file', tabindex: '-1',
  });
  const error = el('p', { class: 'inline-error', role: 'alert', hidden: true });
  const paste = el('textarea', {
    class: 'field field--area',
    id: 'import-paste',
    rows: '6',
    placeholder: strings.importPastePlaceholder,
    spellcheck: 'false',
    autocapitalize: 'off',
  });

  const pick = actionButton(strings.importFile, {
    className: 'btn--ghost btn--lg',
    iconName: 'upload',
    onClick: () => fileInput.click(),
  });
  const submit = actionButton(strings.importAction, {
    className: 'btn--primary btn--lg',
    onClick: () => {
      const text = paste.value.trim();
      error.hidden = true;
      if (!text) return showError(error, strings.importEmpty);
      importText(text, error, () => { paste.value = ''; });
    },
  });

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    error.hidden = true;
    if (file.size > MAX_FILE) {
      showError(error, format(strings.invalidFormat, { reason: strings.errTooBig }));
      fileInput.value = '';
      return;
    }
    let text = '';
    try {
      text = await file.text();
    } catch {
      showError(error, format(strings.invalidFormat, { reason: strings.errRead }));
      fileInput.value = '';
      return;
    }
    importText(text, error);
    fileInput.value = '';
  });

  panel.append(
    el('div', { class: 'import__row' }, [pick, fileInput]),
    el('div', { class: 'field-group' }, [
      el('label', { class: 'field-label', for: 'import-paste', text: strings.importPaste }),
      paste,
    ]),
    el('div', { class: 'import__row' }, [submit]),
    error,
  );
  body.append(panel);

  // A blocked download hands its JSON over through this key; show it ready to copy.
  const pending = takePendingExport();
  if (pending) {
    paste.value = pending;
    showError(error, strings.copyFailed);
  }

  return {
    title: strings.openImport,
    subtitle: strings.importSubtitle,
    backTo: '#/home',
    layout: 'page',
    body,
  };
}

function takePendingExport() {
  try {
    const value = sessionStorage.getItem('partyquizduel.export');
    if (!value) return '';
    sessionStorage.removeItem('partyquizduel.export');
    return value;
  } catch {
    return '';
  }
}

function showError(node, message) {
  node.textContent = message;
  node.hidden = false;
}

function importText(text, error, after) {
  let pools;
  try {
    pools = parseImport(text);
  } catch (problem) {
    showError(error, importErrorMessage(problem));
    return;
  }
  // Keep the file's order: the first pool in the JSON must appear first in the app.
  const inserted = [];
  for (const pool of pools) {
    // A pool id from the file never overrides something that already exists.
    while (state.pools.some((p) => p.id === pool.id)) pool.id = newId();
    inserted.push(pool);
  }
  state.pools = [...inserted, ...state.pools];
  savePools();
  toast(pools.length === 1 ? strings.importOkOne : format(strings.importOkMany, { n: num(pools.length) }), 'ok');
  if (after) after();
  navigate('#/editor');
}

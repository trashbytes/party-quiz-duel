// Import panel: one file picker plus one paste field, both going through the same
// validator in store.js. Failures are named precisely and existing data is untouched.
import { strings } from '../strings.js';
import { el, actionButton, toast, savePools, state, num } from '../app.js';
import { parseImport, importErrorMessage, newId, format } from '../store.js';

const MAX_FILE = 4 * 1024 * 1024;

export function importPanel() {
  const panel = el('section', { class: 'import', id: 'import', tabindex: '-1', 'aria-labelledby': 'import-title' });
  panel.append(el('h2', { class: 'section-head', id: 'import-title', text: strings.importTitle }));

  const fileInput = el('input', {
    type: 'file', accept: '.json,application/json', class: 'visually-hidden', id: 'import-file', tabindex: '-1',
  });
  const error = el('p', { class: 'inline-error', role: 'alert', hidden: true });
  const paste = el('textarea', {
    class: 'field field--area',
    id: 'import-paste',
    rows: '3',
    placeholder: strings.importPastePlaceholder,
    spellcheck: 'false',
    autocapitalize: 'off',
  });

  const pick = actionButton(strings.importFile, {
    className: 'btn--ghost',
    iconName: 'upload',
    onClick: () => fileInput.click(),
  });
  const submit = actionButton(strings.importAction, {
    className: 'btn--primary',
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
  return panel;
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
  location.hash = '#/editor';
}

/** #/editor?import=1 scrolls the panel into view once the editor has painted. */
export function openQueuedImport() {
  if (!location.hash.includes('import=1')) return;
  requestAnimationFrame(() => {
    const panel = document.getElementById('import');
    if (!panel) return;
    panel.scrollIntoView({ block: 'start' });
    panel.classList.add('is-target');
  });
}

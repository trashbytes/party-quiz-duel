// Export lives here once, so every screen that offers it writes the same envelope and the
// same file name. A pool, all pools — the import screen accepts either.
import { strings } from './strings.js';
import { el, toast, navigate, state } from './app.js';
import { envelope } from './store.js';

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
 * copy. The import field used to live in the pool list; it lives on its own screen now.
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

export function exportPool(pool) {
  deliver(envelope([pool]));
}

export function exportAll() {
  if (state.pools.length === 0) return;
  deliver(envelope(state.pools));
}

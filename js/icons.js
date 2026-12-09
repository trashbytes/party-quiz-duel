// Authored SVG icons, one consistent 24 px grid with a 2 px stroke and round joins.
// Colour comes from currentColor. No icon fonts, no emoji.
const labels = {
  back: 'Zurück',
  min: 'Minus',
  plus: 'Plus',
  up: 'Nach oben',
  down: 'Nach unten',
  trash: 'Löschen',
  edit: 'Bearbeiten',
  copy: 'Kopieren',
  download: 'Exportieren',
  upload: 'Importieren',
  menu: 'Menü',
  close: 'Schließen',
  plusBox: 'Hinzufügen',
  check: 'Fertig',
  warning: 'Achtung',
  crown: 'Führend',
  drag: 'Verschieben',
  more: 'Weitere Aktionen',
  reset: 'Zurücksetzen',
};

const paths = {
  back: '<path d="M15 5 8 12l7 7"/>',
  min: '<path d="M6 12h12"/>',
  plus: '<path d="M12 6v12M6 12h12"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M11 11v5M13 11v5"/>',
  edit: '<path d="m4 20 1-4L16 5l3 3L9 19l-5 1ZM14 7l3 3"/>',
  copy: '<path d="M9 9h10v10H9zM5 15V5h10"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 19h14"/>',
  upload: '<path d="M12 16V5M7 10l5-5 5 5M5 19h14"/>',
  menu: '<path d="M5 7h14M5 12h14M5 17h14"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  plusBox: '<path d="M5 5h14v14H5zM12 9v6M9 12h6"/>',
  check: '<path d="m5 12 5 5L19 7"/>',
  warning: '<path d="M12 4 3 20h18L12 4ZM12 10v5M12 18h.01"/>',
  crown: '<path d="m4 8 4 4 4-6 4 6 4-4-1.6 9H5.6L4 8Z"/>',
  drag: '<path d="M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
  reset: '<path d="M4 10a8 8 0 1 1 2.4 6.4"/><path d="M4 4v6h6"/>',
};

const ICONS = {};
for (const [name, body] of Object.entries(paths)) {
  ICONS[name] = `<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

/** Markup for one icon; the aria-label is the caller's job on the button. */
export function icon(name) {
  return ICONS[name] || '';
}

/** Builds a real element from an icon, for places that need a node. */
export function iconNode(name) {
  const span = document.createElement('span');
  span.className = 'ico-wrap';
  span.innerHTML = ICONS[name] || '';
  return span;
}

export function iconLabel(name) {
  return labels[name] || '';
}

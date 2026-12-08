// Application shell: persistence wiring, hash router, screen header, score bar,
// menu sheet, toasts, page-level helpers and the keyboard extras.
import { strings } from './strings.js';
import { icon } from './icons.js';
import { getBuiltinPools } from './builtin.js';
import * as store from './store.js';
import { renderHome } from './views/home.js';
import { renderBoard, attachBoards } from './views/board.js';
import { renderCard } from './views/card.js';
import { renderEditor } from './views/editor.js';
import { renderPoolEditor } from './views/pool-editor.js';
import { renderImport } from './views/import-panel.js';

// ---------- state ----------

export const state = {
  pools: [],        // custom pools only
  game: store.defaultGame(),
  ui: {},
  route: { name: 'home' },
  storageOk: true,
};

export function allPools() {
  return [...state.pools, ...getBuiltinPools()];
}

export function findPool(id) {
  return allPools().find((p) => p.id === id) || null;
}

export function findTopic(poolId, topicId) {
  const pool = findPool(poolId);
  if (!pool) return null;
  const topic = pool.topics.find((t) => t.id === topicId) || null;
  return topic ? { pool, topic } : null;
}

export function findQuestion(poolId, topicId, questionId) {
  const found = findTopic(poolId, topicId);
  if (!found) return null;
  const question = found.topic.questions.find((q) => q.id === questionId) || null;
  return question ? { ...found, question } : null;
}

// ---------- persistence ----------

function saveGame() {
  state.storageOk = store.saveGame(state.game) && state.storageOk;
  if (!state.storageOk) showStorageNotice();
}

export function savePools() {
  state.storageOk = store.savePools(state.pools) && state.storageOk;
  if (!state.storageOk) showStorageNotice();
}

export function saveUi() {
  store.saveUi(state.ui);
}

// ---------- toasts ----------

const toastRoot = document.getElementById('toast-root');
let toastTimer = 0;

let currentToast = null;

export function toast(message, kind = 'info') {
  if (currentToast) currentToast.remove();
  const line = document.createElement('p');
  line.className = `toast toast--${kind}`;
  if (kind === 'error') {
    const mark = document.createElement('span');
    mark.className = 'toast__mark';
    mark.innerHTML = icon('warning');
    line.append(mark);
  }
  line.append(document.createTextNode(message));
  toastRoot.append(line);
  currentToast = line;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    line.remove();
    if (currentToast === line) currentToast = null;
  }, 5200);
}

let storageNoticeShown = false;
function showStorageNotice() {
  if (storageNoticeShown) return;
  storageNoticeShown = true;
  toast(strings.storageNotice, 'error');
}

// ---------- DOM helpers ----------

/**
 * Builds an element. `props` sets attributes/classes, children are appended as text
 * (always via textContent) or as nodes. Strings never go through innerHTML.
 */
export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'html') node.innerHTML = value; // icons only, never user data
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key === 'on') for (const [ev, fn] of Object.entries(value)) node.addEventListener(ev, fn);
    else if (key in node && typeof value !== 'string') node[key] = value;
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of [].concat(children)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

/**
 * A `<button>` whose visible content is an icon. `label` is required and becomes the
 * accessible name; if `showLabel` is set the text is visible next to the icon.
 */
export function iconButton(iconName, label, { className = '', showLabel = false, onClick = null, ...rest } = {}) {
  const button = el('button', {
    type: 'button',
    class: `btn ${className}`.trim(),
    'aria-label': label,
    ...rest,
  });
  button.innerHTML = icon(iconName);
  if (showLabel) {
    button.append(el('span', { class: 'btn__label' }, label));
    button.removeAttribute('aria-label');
  }
  if (onClick) button.addEventListener('click', onClick);
  return button;
}

/** Prominent action button with a visible text label. */
export function actionButton(label, { className = '', onClick = null, iconName = null, ...rest } = {}) {
  const button = el('button', { type: 'button', class: `btn ${className}`.trim(), ...rest });
  if (iconName) button.innerHTML = icon(iconName);
  button.append(el('span', { class: 'btn__label' }, label));
  if (onClick) button.addEventListener('click', onClick);
  return button;
}

const numberFormat = new Intl.NumberFormat('de-DE');
export function num(n) {
  return numberFormat.format(n);
}

export function plural(templateOne, templateMany, n) {
  const key = n === 1 ? templateOne : templateMany;
  return store.format(key, { n: num(n) });
}

// ---------- inline confirm ----------

/**
 * Swaps `container`'s content for a two-button confirm row and calls `onCancel` when
 * the host backs out. The caller repaints its own content there. Never window.confirm.
 */
export function inlineConfirm(container, message, { confirmLabel = strings.delete, cancelLabel = strings.cancel, onConfirm, onCancel, danger = true } = {}) {
  const row = el('div', { class: 'confirm', role: 'group', 'aria-label': message });
  row.append(el('p', { class: 'confirm__text', text: message }));
  const cancel = actionButton(cancelLabel, { className: 'btn--ghost btn--sm' });
  const ok = actionButton(confirmLabel, { className: `btn--sm ${danger ? 'btn--danger' : 'btn--primary'}` });
  let settled = false;
  cancel.addEventListener('click', () => {
    if (settled) return;
    settled = true;
    if (onCancel) onCancel();
  });
  ok.addEventListener('click', () => {
    if (settled) return;
    settled = true;
    onConfirm();
  });
  row.append(cancel, ok);
  container.replaceChildren(row);
  ok.focus();
  return () => { if (!settled) { settled = true; if (onCancel) onCancel(); } };
}

// ---------- sheet ----------

const sheetRoot = document.getElementById('sheet-root');

export function openSheet({ title, content, onClose = null }) {
  closeSheet();
  const backdrop = el('div', { class: 'sheet-backdrop' });
  const sheet = el('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title });
  const head = el('div', { class: 'sheet__head' }, [el('h2', { class: 'sheet__title', id: 'sheet-title', text: title })]);
  sheet.setAttribute('aria-labelledby', 'sheet-title');
  const closeBtn = iconButton('close', strings.close, { className: 'btn--ghost sheet__close' });
  head.append(closeBtn);
  const body = el('div', { class: 'sheet__body' }, content);
  sheet.append(head, body);
  sheetRoot.append(backdrop, sheet);

  const previouslyFocused = document.activeElement;
  const finish = (runOnClose) => {
    if (!sheetRoot.firstChild) return;
    state.sheetFinish = null;
    sheetRoot.replaceChildren();
    document.removeEventListener('keydown', onKey, true);
    if (previouslyFocused && previouslyFocused.focus) previouslyFocused.focus();
    if (runOnClose && onClose) onClose();
  };
  const onKey = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      finish(true);
    } else if (event.key === 'Tab') {
      trapFocus(sheet, event);
    }
  };
  backdrop.addEventListener('click', () => finish(true));
  closeBtn.addEventListener('click', () => finish(true));
  document.addEventListener('keydown', onKey, true);
  state.sheetFinish = { close: () => finish(true) };
  sheet.tabIndex = -1;
  const firstFocusable = sheet.querySelector('button, [href], input, textarea');
  (firstFocusable || sheet).focus();
}

export function closeSheet() {
  if (state.sheetFinish) state.sheetFinish.close();
}

function trapFocus(container, event) {
  const items = [...container.querySelectorAll('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])')]
    .filter((node) => !node.disabled && node.offsetParent !== null);
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

// ---------- router ----------

export function navigate(hash) {
  const target = hash.startsWith('#') ? hash : `#${hash}`;
  if (location.hash === target) route();
  else location.hash = target;
}

export function back() {
  const { name } = state.route;
  if (name === 'question' || name === 'answer') navigate('#/pool');
  else if (name === 'pool') navigate('#/home');
  else if (name === 'poolEditor') navigate('#/editor');
  else if (name === 'editor') navigate('#/home');
  else if (name === 'notFound') navigate('#/home');
}

function parseRoute(hash) {
  const path = (hash || '').replace(/^#/, '') || '/home';
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  if (parts[0] !== 'home' && parts[0] !== undefined) {
    if (parts[0] === 'pool') return { name: 'pool' };
    if (parts[0] === 'question') return { name: 'question' };
    if (parts[0] === 'answer') return { name: 'answer' };
    if (parts[0] === 'editor') {
      if (parts[1] === 'pool' && parts[2]) return { name: 'poolEditor', poolId: parts[2] };
      return { name: 'editor' };
    }
    if (parts[0] === 'import') return { name: 'import' };
    return { name: 'notFound' };
  }
  return { name: 'home' };
}

const main = document.getElementById('main');
const header = document.getElementById('screen-header');
const footer = document.getElementById('scorebar');

/** Screen descriptor returned by every view: { title, backTo?, actions?, body, layout? } */
function route() {
  closeSheet();
  const routeInfo = parseRoute(location.hash);
  state.route = routeInfo;
  let descriptor;
  switch (routeInfo.name) {
    case 'pool': descriptor = renderBoard(); break;
    case 'question':
    case 'answer': descriptor = renderCard(routeInfo.name === 'answer'); break;
    case 'editor': descriptor = renderEditor(); break;
    case 'poolEditor': descriptor = renderPoolEditor(routeInfo.poolId); break;
    case 'import': descriptor = renderImport(); break;
    case 'notFound': descriptor = notFoundScreen(); break;
    default: descriptor = renderHome();
  }
  if (!descriptor) return;
  paint(descriptor);
  document.title = descriptor.title ? `${descriptor.title} · ${strings.appName}` : strings.appName;
}

function notFoundScreen() {
  return {
    title: strings.appName,
    backTo: '#/home',
    layout: 'page',
    body: el('div', { class: 'centered' }, [
      el('p', { class: 'lead', text: strings.openEditorHint }),
      actionButton(strings.back, { className: 'btn--primary btn--lg', 'data-primary': 'true', onClick: () => navigate('#/home') }),
    ]),
  };
}

function paint(descriptor) {
  header.replaceChildren();
  main.replaceChildren();
  main.scrollTop = 0;
  main.className = `stage stage--${descriptor.layout || 'page'}`;

  const head = el('div', { class: 'bar__inner' });
  if (descriptor.backTo) {
    head.append(iconButton('back', strings.back, {
      className: 'btn--ghost btn--back',
      showLabel: true,
      onClick: () => { location.hash = descriptor.backTo; },
    }));
  } else {
    const score = state.game.scores;
    head.append(el('span', { class: 'bar__brand' }, [
      el('span', { class: 'bar__mark', text: '?' }),
      el('span', { class: 'bar__name', text: strings.appName }),
      el('span', { class: 'bar__score', 'aria-hidden': 'true', text: `${num(score.team1)} : ${num(score.team2)}` }),
    ]));
  }
  const titleWrap = el('div', { class: 'bar__titles' }, [
    el('h1', { class: 'bar__title', tabIndex: -1, text: descriptor.title || '' }),
    descriptor.subtitle ? el('p', { class: 'bar__sub', text: descriptor.subtitle }) : null,
  ]);
  head.append(titleWrap);
  const actions = el('div', { class: 'bar__actions' });
  for (const action of descriptor.actions || []) actions.append(action);
  head.append(actions);
  header.append(head);

  if (descriptor.frame) {
    const frame = el('div', { class: 'frame' });
    frame.append(descriptor.body);
    main.append(frame);
  } else {
    main.append(descriptor.body);
  }

  renderScoreBar();
  // Boards measure their cells here, after the tree is in the document. Inside renderBoard
  // the board is still detached, so every measurement came back as zero and the leftover
  // last-row cells were never clipped until the first resize.
  attachBoards();
  document.body.dataset.screen = state.route.name;
  // A long topic name that was cut off in the bar stays reachable in full.
  if (descriptor.title) header.setAttribute('title', descriptor.title);
  else header.removeAttribute('title');
  // Move focus to the heading after navigation so screen readers and keyboard users
  // land at the top of the new screen. Not on the very first paint.
  if (state.hasPainted) header.querySelector('.bar__title')?.focus({ preventScroll: true });
  state.hasPainted = true;
}

export const shell = { header, main, footer };

// ---------- score bar ----------

function renderScoreBar() {
  const g = state.game;
  const total = g.scores.team1 + g.scores.team2;
  const share = total > 0 ? Math.round((g.scores.team1 / total) * 100) : 50;
  footer.replaceChildren();
  footer.style.setProperty('--share', `${share}%`);
  footer.append(scoreHalf('team1'), el('div', { class: 'scorebar__spine', 'aria-hidden': 'true' }), scoreHalf('team2'));
  const menu = iconButton('menu', strings.scoreMenu, { className: 'btn--ghost scorebar__menu', showLabel: true, onClick: openMenu });
  footer.append(menu);
}

function scoreHalf(team) {
  const name = state.game.names[team];
  const score = state.game.scores[team];
  const half = el('div', { class: `team team--${team}`, dataset: { team } });

  const nameButton = el('button', {
    type: 'button',
    class: 'team__name',
    title: strings.editTeamNames,
    'aria-label': `${strings.teamNameLabel}: ${name} — ${strings.editTeamNames}`,
  }, name);
  nameButton.addEventListener('click', () => startRenameTeam(team, nameButton));

  const value = el('span', {
    class: 'team__score',
    'aria-label': `${name}: ${num(score)} ${score === 1 ? 'Punkt' : 'Punkte'}`,
    text: formatScore(score),
  });
  const scoreButton = el('button', {
    type: 'button',
    class: 'team__value',
    'aria-label': `${name} — ${strings.scoreMenu}`,
  }, value);
  scoreButton.addEventListener('click', openMenu);

  const minus = iconButton('min', `${name} — ${strings.scoreMinus}`, {
    className: 'btn--score btn--minus', dataset: { step: 'minus', team },
  });
  minus.addEventListener('click', () => changeScore(team, -1));
  const plus = iconButton('plus', `${name} — ${strings.scorePlus}`, {
    className: 'btn--score btn--plus', dataset: { step: 'plus', team },
  });
  plus.addEventListener('click', () => changeScore(team, 1));

  const read = el('div', { class: 'team__read' }, [
    el('div', { class: 'team__id' }, [
      nameButton,
      el('span', { class: 'team__share', 'aria-hidden': 'true', text: percentShare(team) }),
    ]),
    scoreButton,
  ]);
  const steppers = el('div', { class: 'team__steppers' }, [minus, plus]);
  half.append(read, steppers);
  return half;
}

/** Share of the points between both teams, so the room reads standing at a glance. */
function percentShare(team) {
  const { team1, team2 } = state.game.scores;
  const total = team1 + team2;
  if (total <= 0) return '0 %';
  const own = team === 'team1' ? team1 : team2;
  return `${Math.round((own / total) * 100)} %`;
}

function formatScore(score) {
  if (score < 0) return `−${num(Math.abs(score))}`;
  return num(score);
}

function changeScore(team, delta) {
  state.game.scores[team] += delta;
  saveGame();
  // Update in place: the button under the finger must not be replaced mid-tap.
  const half = footer.querySelector(`.team--${team}`);
  if (!half) return renderScoreBar();
  const value = half.querySelector('.team__score');
  const score = state.game.scores[team];
  value.textContent = formatScore(score);
  value.setAttribute('aria-label', `${state.game.names[team]}: ${num(score)} ${score === 1 ? 'Punkt' : 'Punkte'}`);
  for (const side of footer.querySelectorAll('.team')) {
    const which = side.dataset.team;
    side.querySelector('.team__share').textContent = percentShare(which);
  }
  const total = state.game.scores.team1 + state.game.scores.team2;
  footer.style.setProperty('--share', `${total > 0 ? Math.round((state.game.scores.team1 / total) * 100) : 50}%`);
  const brand = header.querySelector('.bar__score');
  if (brand) brand.textContent = `${num(state.game.scores.team1)} : ${num(state.game.scores.team2)}`;
}

export function startRenameTeam(team, nameNode) {
  if (nameNode.dataset.editing === '1') return;
  const old = state.game.names[team];
  const input = el('input', {
    type: 'text',
    class: 'team__name-input',
    value: old,
    maxlength: '40',
    'aria-label': team === 'team1' ? strings.renameTeam1 : strings.renameTeam2,
    enterkeyhint: 'done',
    autocomplete: 'off',
  });
  nameNode.dataset.editing = '1';
  nameNode.replaceWith(input);
  input.focus();
  input.select();
  let done = false;
  const commit = (keep) => {
    if (done) return;
    done = true;
    const next = input.value.trim();
    if (keep && next) state.game.names[team] = next;
    saveGame();
    renderScoreBar();
  };
  input.addEventListener('input', () => { done = false; });
  input.addEventListener('blur', () => commit(true));
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      commit(true);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      done = false;
      input.value = old;
      commit(false);
    }
  });
}

function openMenu() {
  const body = el('div', { class: 'menu' });
  const item = (label, iconName, fn, className = '') => {
    const button = actionButton(label, { className: `btn--ghost btn--row ${className}`.trim(), iconName, onClick: fn });
    body.append(button);
    return button;
  };
  const namesWrap = el('div', { class: 'menu__names', hidden: true }, [
    teamNameField('team1', strings.renameTeam1),
    teamNameField('team2', strings.renameTeam2),
  ]);

  item(strings.resetScores, 'min', () => {
    state.game.scores = { team1: 0, team2: 0 };
    saveGame();
    closeSheet();
    renderScoreBar();
    toast(strings.scoresReset);
  });
  item(strings.resetGame, 'check', () => {
    state.game.used = {};
    saveGame();
    closeSheet();
    route();
    toast(strings.gameReset);
  });
  const namesButton = item(strings.editTeamNames, 'edit', () => {
    const open = namesWrap.hidden;
    namesWrap.hidden = !open;
    namesButton.setAttribute('aria-expanded', String(open));
    if (open) namesWrap.querySelector('input').focus();
  });
  namesButton.setAttribute('aria-expanded', 'false');
  body.append(namesWrap);
  openSheet({ title: strings.menuTitle, content: body });
}

function teamNameField(team, label) {
  const input = el('input', {
    type: 'text',
    class: 'field',
    id: `name-${team}`,
    value: state.game.names[team],
    maxlength: '40',
    autocomplete: 'off',
    enterkeyhint: 'done',
  });
  input.addEventListener('change', () => {
    const next = input.value.trim();
    state.game.names[team] = next || (team === 'team1' ? strings.team1 : strings.team2);
    input.value = state.game.names[team];
    saveGame();
    renderScoreBar();
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      input.blur();
    }
  });
  return el('div', { class: 'field-group' }, [el('label', { class: 'field-label', for: `name-${team}`, text: label }), input]);
}

// ---------- keyboard extras ----------

function onKeydown(event) {
  if (event.defaultPrevented) return;
  const target = event.target;
  const typing = target instanceof HTMLElement
    && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
  if (event.key === 'Escape') {
    if (state.sheetFinish) return; // the sheet's capture handler owns it
    if (typing) { target.blur(); return; }
    if (state.route.name === 'home') return;
    event.preventDefault();
    back();
    return;
  }
  if (typing) return;
  if (event.key === ' ' || event.key === 'Enter') {
    const action = main.querySelector('[data-primary="true"]');
    if (action && document.activeElement !== action) {
      event.preventDefault();
      action.click();
    }
  }
}

// ---------- bootstrap ----------

export function start() {
  try {
    state.pools = store.loadPools();
    state.game = store.loadGame();
    state.ui = store.loadUi();
    state.storageOk = store.storageAvailable();
    document.addEventListener('keydown', onKeydown);
    window.addEventListener('hashchange', route);
    if (!location.hash || location.hash === '#' || location.hash === '#/') {
      history.replaceState(null, '', '#/home');
    }
    if (!state.storageOk) showStorageNotice();
    route();
    // Pools changed in another tab: adopt them instead of overwriting on the next save.
    window.addEventListener('storage', (event) => {
      if (event.key === 'partyquizduel.pools') {
        state.pools = store.loadPools();
        route();
      }
    });
  } catch (error) {
    showFatal(error);
    throw error;
  }
}

function showFatal(error) {
  // A broken first paint is the one failure the host cannot recover from in the room:
  // say so plainly instead of leaving an empty dark stage.
  main.replaceChildren(el('div', { class: 'centered' }, [
    el('p', { class: 'lead', text: strings.storageNotice }),
    el('p', { class: 'lead', text: String(error && error.message ? error.message : error) }),
  ]));
}

start();

// Expose a narrow hook for the smoke script, nothing else is exported globally.
if (typeof window !== 'undefined') {
  window.__partyquizduel = {
    get game() { return state.game; },
    get pools() { return state.pools; },
    get route() { return state.route; },
    storageAvailable: () => state.storageOk,
  };
}

export { saveGame, route };

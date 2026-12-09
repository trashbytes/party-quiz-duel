// Application shell: persistence wiring, hash router, screen header, score bar,
// menu sheet, toasts, page-level helpers and the keyboard extras.
import { strings } from './strings.js';
import { icon } from './icons.js';
import * as store from './store.js';
import { renderHome } from './views/home.js';
import { renderBoard } from './views/board.js';
import { renderCard } from './views/card.js';
import { renderEditor } from './views/editor.js';
import { renderPoolEditor, renderTopicEditor } from './views/pool-editor.js';
import { renderImport } from './views/import-panel.js';

// ---------- state ----------

export const state = {
  pools: [],        // every pool in the app is one the user owns or imported
  game: store.defaultGame(),
  ui: {},
  route: { name: 'home' },
  storageOk: true,
};

export function allPools() {
  return state.pools;
}

export function findPool(id) {
  return state.pools.find((p) => p.id === id) || null;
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
  // A sheet belongs to the button that opened it: on a wide screen it drops from under the
  // bar, on a phone it rises as a bottom sheet where the thumb already is.
  if (window.matchMedia('(max-width: 639px)').matches) {
    sheet.classList.add('sheet--docked');
    sheet.style.top = 'auto';
    sheet.style.bottom = '0';
  } else {
    sheet.style.top = `${Math.round(header.getBoundingClientRect().bottom + 8)}px`;
    sheet.style.bottom = 'auto';
  }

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

/**
 * Every entry this app pushes carries its depth. The browser's own history is the back stack:
 * counting entries in a variable went wrong because Chrome also fires `popstate` for plain
 * hash changes, so "back" kept thinking it was at the root and replaced the screen instead of
 * popping — and a back press then landed on the question that was just played.
 */
function depthOf() {
  const { state } = history;
  return state && Number.isInteger(state.depth) ? state.depth : 0;
}

// Bumped by every navigation, so a late fallback from `back()` can tell that the user has
// moved on and stays out of the way.
let navToken = 0;

export function navigate(hash, { replace = false } = {}) {
  const target = hash.startsWith('#') ? hash : `#${hash}`;
  const depth = depthOf();
  navToken += 1;
  if (replace) history.replaceState({ depth }, '', target);
  else history.pushState({ depth: depth + 1 }, '', target);
  route();
}

/** The screen one level up from where we are: the only thing back ever means. */
function parentHash() {
  const { name } = state.route;
  if (name === 'question' || name === 'answer') return '#/pool';
  if (name === 'pool') return '#/home';
  if (name === 'topicEditor') return `#/editor/pool/${state.route.poolId}`;
  if (name === 'poolEditor') return '#/editor';
  return '#/home';
}

/**
 * Up one screen, never sideways into an old one: our own entry is popped when there is one,
 * so history stays one level deep and the browser button lands on the board, not on the
 * question that was just answered.
 */
export function back(fallback) {
  const target = fallback || parentHash();
  if (depthOf() > 0) {
    const token = navToken;
    history.back();
    // Chrome ignores a programmatic back that never followed a real tap. Land on the parent
    // anyway, so the button can never leave the screen it was pressed on — but only if the
    // user has not navigated on in the meantime.
    window.setTimeout(() => {
      if (token !== navToken) return;
      if (location.hash === target) return;
      history.replaceState({ depth: 0 }, '', target);
      route();
    }, 150);
    return;
  }
  navToken += 1;
  history.replaceState({ depth: 0 }, '', target);
  route();
}

function parseRoute(hash) {
  const path = (hash || '').replace(/^#/, '') || '/home';
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  if (parts[0] !== 'home' && parts[0] !== undefined) {
    if (parts[0] === 'pool') return { name: 'pool' };
    if (parts[0] === 'question') return { name: 'question' };
    if (parts[0] === 'answer') return { name: 'answer' };
    if (parts[0] === 'editor') {
      if (parts[1] === 'pool' && parts[2] && parts[3] === 'topic' && parts[4]) {
        return { name: 'topicEditor', poolId: parts[2], topicId: parts[4] };
      }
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
let lastRouted = null;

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
    case 'topicEditor': descriptor = renderTopicEditor(routeInfo.poolId, routeInfo.topicId); break;
    case 'import': descriptor = renderImport(); break;
    case 'notFound': descriptor = notFoundScreen(); break;
    default: descriptor = renderHome();
  }
  if (!descriptor) return;
  paint(descriptor);
  lastRouted = location.hash;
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
      onClick: () => back(descriptor.backTo),
    }));
  }
  const titleWrap = el('div', { class: 'bar__titles' }, [
    el('h1', { class: 'bar__title', tabIndex: -1, text: descriptor.title || '' }),
    descriptor.subtitle ? el('p', { class: 'bar__sub', text: descriptor.subtitle }) : null,
  ]);
  head.append(titleWrap);
  const actions = el('div', { class: 'bar__actions' });
  for (const action of descriptor.actions || []) actions.append(action);
  // The menu lives in the bar, not in the score dock: the dock carries the standing only.
  // A screen may bring its own menu: while editing, that is the topic in front of you.
  const menu = descriptor.menu || { iconName: 'menu', label: strings.scoreMenu, onClick: openMenu };
  actions.append(iconButton(menu.iconName || 'menu', menu.label, {
    className: 'btn--ghost bar__menu', dataset: { menu: 'true' }, onClick: menu.onClick,
  }));
  head.append(actions);
  header.append(head);

  if (descriptor.frame) {
    const frame = el('div', { class: 'frame' });
    frame.append(descriptor.body);
    main.append(frame);
  } else {
    main.append(descriptor.body);
  }

  // The dock belongs to the running game. The editors and the import screen are setup
  // tools: there the room is not being played, so the standing stays out of the way.
  footer.hidden = TOOL_SCREENS.has(state.route.name);
  renderScoreBar();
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

/** Screens that are setup tools, not play: the score dock is hidden there. */
const TOOL_SCREENS = new Set(['editor', 'poolEditor', 'topicEditor', 'import']);

// ---------- score bar ----------

/** Two to six teams share the dock; the column count is the only thing the layout needs. */
function renderScoreBar() {
  const teams = state.game.teams;
  footer.replaceChildren();
  footer.style.setProperty('--teams', String(teams.length));
  footer.dataset.teams = String(teams.length);
  for (const team of teams) footer.append(scoreHalf(team));
}

/** Every team that currently holds the highest score, unless nobody has scored yet. */
function leaders() {
  const best = Math.max(...state.game.teams.map((t) => t.score));
  if (best <= 0) return new Set();
  return new Set(state.game.teams.filter((t) => t.score === best).map((t) => t.id));
}

function scoreHalf(team) {
  const leading = leaders().has(team.id);
  const half = el('div', {
    class: `team team--${team.id}${leading ? ' team--leading' : ''}`,
    dataset: { team: team.id },
  });

  // The name is a label. Renaming lives in the Teams sheet, so a resting thumb on the
  // scoreboard cannot turn the standing into an input field.
  const nameLabel = el('span', {
    class: 'team__name',
    'aria-label': `${strings.teamNameLabel}: ${team.name}${leading ? ` — ${strings.leadingTeam}` : ''}`,
  }, team.name);
  if (leading) nameLabel.append(crownNode());

  const value = el('span', {
    class: 'team__score',
    'aria-label': `${team.name}: ${num(team.score)} ${team.score === 1 ? 'Punkt' : 'Punkte'}`,
    text: formatScore(team.score),
  });
  const scoreButton = el('button', {
    type: 'button',
    class: 'team__value',
    'aria-label': `${team.name} — ${strings.scoreMenu}`,
  }, value);
  scoreButton.addEventListener('click', openMenu);

  const minus = iconButton('min', `${team.name} — ${strings.scoreMinus}`, {
    className: 'btn--score btn--minus', dataset: { step: 'minus', team: team.id },
  });
  minus.addEventListener('click', () => changeScore(team.id, -1));
  const plus = iconButton('plus', `${team.name} — ${strings.scorePlus}`, {
    className: 'btn--score btn--plus', dataset: { step: 'plus', team: team.id },
  });
  plus.addEventListener('click', () => changeScore(team.id, 1));

  const steppers = el('div', { class: 'team__steppers' }, [minus, plus]);
  // Name on the first line, score and steppers on the second. Two lines hold up at six
  // teams as well as at two, and the buttons stay beside the number they change.
  const read = el('div', { class: 'team__read' }, [
    el('div', { class: 'team__id' }, [nameLabel]),
    el('div', { class: 'team__pair' }, [scoreButton, steppers]),
  ]);
  half.append(read);
  return half;
}

function formatScore(score) {
  if (score < 0) return `−${num(Math.abs(score))}`;
  return num(score);
}

/** Moves the crowns without repainting the dock: the button under the finger must stay put. */
function refreshLeaders() {
  const leading = leaders();
  for (const half of footer.querySelectorAll('.team')) {
    const team = findTeam(half.dataset.team);
    if (!team) continue;
    const isLeading = leading.has(team.id);
    half.classList.toggle('team--leading', isLeading);
    const name = half.querySelector('.team__name');
    if (!name) continue; // being renamed right now; the next paint settles it
    const crown = name.querySelector('.team__crown');
    if (isLeading && !crown) name.append(crownNode());
    else if (!isLeading && crown) crown.remove();
    name.setAttribute('aria-label',
      `${strings.teamNameLabel}: ${team.name}${isLeading ? ` — ${strings.leadingTeam}` : ''} — ${strings.editTeamNames}`);
  }
}

/** The crown itself. Markup comes from the icon set, never from user data. */
function crownNode() {
  const crown = el('span', { class: 'team__crown', 'aria-hidden': 'true' });
  crown.innerHTML = icon('crown');
  return crown;
}

function findTeam(teamId) {
  return state.game.teams.find((t) => t.id === teamId) || null;
}

function changeScore(teamId, delta) {
  const team = findTeam(teamId);
  if (!team) return;
  team.score += delta;
  saveGame();
  // Update in place: the button under the finger must not be replaced mid-tap.
  const half = footer.querySelector(`.team--${teamId}`);
  if (!half) return renderScoreBar();
  const value = half.querySelector('.team__score');
  value.textContent = formatScore(team.score);
  value.setAttribute('aria-label', `${team.name}: ${num(team.score)} ${team.score === 1 ? 'Punkt' : 'Punkte'}`);
  refreshLeaders();
}

// ---------- resetting the questions of a pool or a topic ----------

export function resetTopicQuestions(topic, { last = false } = {}) {
  if (last) {
    const used = state.game.used[topic.id] || 0;
    if (used <= 0) {
      toast(strings.resetLastNone);
      return false;
    }
    state.game.used[topic.id] = used - 1;
    if (state.game.topicId === topic.id) state.game.questionId = null;
    saveGame();
    toast(strings.resetLastDone);
    return true;
  }
  delete state.game.used[topic.id];
  delete state.game.orders[topic.id];
  if (state.game.topicId === topic.id) state.game.questionId = null;
  saveGame();
  toast(strings.resetTopicDone);
  return true;
}

/**
 * The reset lives with the running game, not in the editor: while a round is on, the host is
 * the one who needs to put a question back — from the board or from the card in front of them.
 */
export function openResetMenu({ pool, topic }) {
  const body = el('div', { class: 'menu' });
  const act = (label, onClick) => {
    body.append(actionButton(label, {
      className: 'btn--ghost btn--row',
      iconName: 'reset',
      onClick: () => {
        closeSheet();
        onClick();
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      },
    }));
  };
  if (topic) {
    act(strings.resetLastQuestion, () => resetTopicQuestions(topic, { last: true }));
    act(strings.resetAllQuestions, () => resetTopicQuestions(topic));
  } else {
    act(strings.resetAllQuestions, () => resetPoolQuestions(pool));
  }
  body.append(el('p', { class: 'menu__note', text: topic ? strings.resetNoteTopic : strings.resetNotePool }));
  openSheet({ title: (topic || pool).name, content: body });
}

export function resetPoolQuestions(pool) {
  for (const topic of pool.topics) {
    delete state.game.used[topic.id];
    delete state.game.orders[topic.id];
  }
  if (pool.topics.some((topic) => topic.id === state.game.topicId)) state.game.questionId = null;
  saveGame();
  toast(strings.resetPoolDone);
}

// ---------- teams ----------

function nextTeamSlot() {
  const taken = new Set(state.game.teams.map((t) => t.id));
  for (let n = 1; n <= store.MAX_TEAMS; n += 1) if (!taken.has(`team${n}`)) return n;
  return state.game.teams.length + 1;
}

function addTeam() {
  if (state.game.teams.length >= store.MAX_TEAMS) {
    toast(store.format(strings.teamLimit, { n: store.MAX_TEAMS }));
    return;
  }
  state.game.teams.push(store.newTeam(nextTeamSlot()));
  saveGame();
  renderScoreBar();
  openMenu();
}

function removeTeam(teamId) {
  if (state.game.teams.length <= store.MIN_TEAMS) {
    toast(store.format(strings.teamMin, { n: store.MIN_TEAMS }));
    return;
  }
  state.game.teams = state.game.teams.filter((t) => t.id !== teamId);
  saveGame();
  closeSheet();
  renderScoreBar();
  openMenu();
}

function openMenu() {
  const body = el('div', { class: 'menu' });

  const list = el('div', { class: 'menu__teams' });
  state.game.teams.forEach((team, index) => list.append(menuTeamRow(team, index)));
  body.append(list);

  const add = actionButton(strings.addTeam, {
    className: 'btn--ghost btn--row', iconName: 'plus', onClick: addTeam,
  });
  if (state.game.teams.length >= store.MAX_TEAMS) {
    add.disabled = true;
    add.title = store.format(strings.teamLimit, { n: store.MAX_TEAMS });
  }
  body.append(add);

  openSheet({ title: strings.menuTitle, content: body });
}

function menuTeamRow(team, index) {
  const row = el('div', { class: 'menu__team', dataset: { team: team.id } });
  const input = el('input', {
    type: 'text',
    class: 'field',
    id: `name-${team.id}`,
    value: team.name,
    maxlength: '40',
    autocomplete: 'off',
    enterkeyhint: 'done',
    'aria-label': `${strings.teamNameLabel} ${index + 1}`,
  });
  input.addEventListener('change', () => {
    const next = input.value.trim();
    team.name = next || store.format(strings.teamN, { n: index + 1 });
    input.value = team.name;
    saveGame();
    renderScoreBar();
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      input.blur();
    }
  });

  const remove = iconButton('trash', `${team.name} — ${strings.removeTeam}`, {
    className: 'btn--ghost btn--danger-ghost',
    onClick: () => {
      if (state.game.teams.length <= store.MIN_TEAMS) {
        toast(store.format(strings.teamMin, { n: store.MIN_TEAMS }));
        return;
      }
      inlineConfirm(row, store.format(strings.removeTeamConfirm, { name: team.name }), {
        confirmLabel: strings.removeTeam,
        onConfirm: () => removeTeam(team.id),
        onCancel: () => openMenu(),
      });
    },
  });

  row.append(input, remove);
  return row;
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
    // A back press changes the entry without a hash change event of its own.
    window.addEventListener('popstate', () => {
      if (location.hash !== lastRouted) route();
    });
    if (!location.hash || location.hash === '#' || location.hash === '#/') {
      history.replaceState({ depth: 0 }, '', '#/home');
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

// localStorage persistence, import/export, validation and id generation.
// Every read degrades to a default instead of throwing; every write is caught and
// reports whether the value survives a reload.
import { strings } from './strings.js';

export const KEY_POOLS = 'partyquizduel.pools';
export const KEY_GAME = 'partyquizduel.game';
export const KEY_UI = 'partyquizduel.ui';

const ENVELOPE_APP = 'party-quiz-duel';
const ENVELOPE_VERSION = 1;

// ---------- small helpers ----------

export function newId() {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  // Fallback for non-secure contexts (file://, plain http on odd hosts).
  const bytes = new Uint8Array(16);
  if (c && typeof c.getRandomValues === 'function') c.getRandomValues(bytes);
  else for (let i = 0; i < 16; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function format(template, values) {
  return String(template).replace(/\{(\w+)\}/g, (m, key) => (key in values ? String(values[key]) : m));
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function text(value, max = 20000) {
  if (typeof value !== 'string') return '';
  return value.slice(0, max);
}

function count(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

// ---------- storage ----------

let storageBroken = false;

export function storageAvailable() {
  return !storageBroken;
}

function readRaw(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    storageBroken = true;
    return null;
  }
}

function readJSON(key) {
  const raw = readRaw(key);
  if (raw === null) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

export function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    storageBroken = true;
    return false;
  }
}

// ---------- normalizers ----------

export function normalizeQuestion(raw) {
  if (!isObject(raw)) return null;
  const question = text(raw.question).trim();
  const answer = text(raw.answer);
  if (!question) return null;
  return { id: text(raw.id, 80) || newId(), question, answer };
}

export function normalizeTopic(raw) {
  if (!isObject(raw)) return null;
  const name = text(raw.name, 200).trim();
  if (!name) return null;
  const list = Array.isArray(raw.questions) ? raw.questions : [];
  return {
    id: text(raw.id, 80) || newId(),
    name,
    shuffle: raw.shuffle === true,
    questions: list.map(normalizeQuestion).filter(Boolean),
  };
}

export function normalizePool(raw, { forceCustom = true } = {}) {
  if (!isObject(raw)) return null;
  const name = text(raw.name, 200).trim();
  if (!name) return null;
  const list = Array.isArray(raw.topics) ? raw.topics : [];
  return {
    id: text(raw.id, 80) || newId(),
    name,
    custom: forceCustom ? true : raw.custom === true,
    topics: list.map(normalizeTopic).filter(Boolean),
  };
}

/** Gives every pool, topic and question inside a fresh, unique id. Used on import and copy. */
export function reassignIds(pool) {
  return {
    ...pool,
    id: newId(),
    custom: true,
    topics: pool.topics.map((topic) => ({
      ...topic,
      id: newId(),
      questions: topic.questions.map((q) => ({ ...q, id: newId() })),
    })),
  };
}

export function clonePool(pool, suffix = '') {
  const copy = {
    ...pool,
    name: suffix ? `${pool.name}${suffix}` : pool.name,
    topics: pool.topics.map((topic) => ({
      ...topic,
      questions: topic.questions.map((q) => ({ ...q })),
    })),
  };
  return reassignIds(copy);
}

/**
 * The order a topic is played in. Authored order unless the topic asks for a shuffle, which
 * is rolled once per game so progress keeps pointing at the right question.
 */
export function playOrder(topic, game) {
  const ids = topic.questions.map((q) => q.id);
  if (!topic.shuffle) return ids;
  const stored = game.orders[topic.id];
  if (Array.isArray(stored) && stored.length === ids.length) return stored;
  const shuffled = [...ids];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  game.orders[topic.id] = shuffled;
  return shuffled;
}

export function countPool(pool) {
  const topics = pool.topics.length;
  const questions = pool.topics.reduce((sum, t) => sum + t.questions.length, 0);
  return { topics, questions };
}

// ---------- pools ----------

export function loadPools() {
  const raw = readJSON(KEY_POOLS);
  if (!Array.isArray(raw)) return [];
  const pools = raw.map((p) => normalizePool(p)).filter(Boolean);
  // Repair duplicate ids that a hand-edited storage or an old bug may have left behind.
  const seen = new Set();
  for (const pool of pools) {
    if (seen.has(pool.id)) pool.id = newId();
    seen.add(pool.id);
  }
  return pools;
}

export function savePools(pools) {
  return writeJSON(KEY_POOLS, pools.map((p) => ({ id: p.id, name: p.name, topics: p.topics })));
}

// ---------- game ----------

export const MIN_TEAMS = 2;
export const MAX_TEAMS = 6;

/** A fresh team for slot `index` (1-based); the id doubles as the CSS hook. */
export function newTeam(index) {
  return { id: `team${index}`, name: format(strings.teamN, { n: index }), score: 0 };
}

export function defaultGame() {
  return {
    poolId: null,
    topicId: null,
    questionId: null,
    used: {},
    // Play order per shuffled topic: created on first use, cleared with the game.
    orders: {},
    teams: [newTeam(1), newTeam(2)],
  };
}

export function normalizeGame(raw) {
  const game = defaultGame();
  if (!isObject(raw)) return game;
  if (typeof raw.poolId === 'string') game.poolId = raw.poolId;
  if (typeof raw.topicId === 'string') game.topicId = raw.topicId;
  if (typeof raw.questionId === 'string') game.questionId = raw.questionId;
  if (isObject(raw.used)) {
    for (const [topicId, value] of Object.entries(raw.used)) {
      if (typeof topicId === 'string' && count(value) > 0) game.used[topicId] = count(value);
    }
  }
  if (isObject(raw.orders)) {
    for (const [topicId, value] of Object.entries(raw.orders)) {
      if (typeof topicId !== 'string' || !Array.isArray(value)) continue;
      const ids = value.filter((id) => typeof id === 'string' && id.length <= 80).slice(0, 500);
      if (ids.length) game.orders[topicId] = ids;
    }
  }
  if (Array.isArray(raw.teams)) {
    const teams = raw.teams.map(normalizeTeam).filter(Boolean).slice(0, MAX_TEAMS);
    if (teams.length >= MIN_TEAMS) game.teams = teams;
  } else if (isObject(raw.scores) || isObject(raw.names)) {
    // Stored by an earlier version that knew exactly two teams.
    const legacy = [1, 2].map((n) => normalizeTeam({
      id: `team${n}`,
      name: isObject(raw.names) ? raw.names[`team${n}`] : null,
      score: isObject(raw.scores) ? raw.scores[`team${n}`] : 0,
    }));
    game.teams = legacy.filter(Boolean);
    if (game.teams.length < MIN_TEAMS) game.teams = defaultGame().teams;
  }
  ensureTeamIds(game.teams);
  return game;
}

function normalizeTeam(raw) {
  if (!isObject(raw)) return null;
  const id = text(raw.id, 20).trim();
  const name = text(raw.name, 40).trim();
  const score = Math.trunc(Number(raw.score)) || 0;
  if (!name) return null;
  return { id: /^team[1-9]$/.test(id) ? id : '', name, score };
}

/** Gives every team a unique `team<n>` id; a hand-edited storage may hold duplicates. */
function ensureTeamIds(teams) {
  const seen = new Set();
  let next = 1;
  for (const team of teams) {
    let id = team.id;
    if (!id || seen.has(id)) {
      while (seen.has(`team${next}`)) next += 1;
      id = `team${next}`;
    }
    team.id = id;
    seen.add(id);
  }
}

export function loadGame() {
  return normalizeGame(readJSON(KEY_GAME));
}

export function saveGame(game) {
  return writeJSON(KEY_GAME, game);
}

export function loadUi() {
  const raw = readJSON(KEY_UI);
  if (!isObject(raw)) return {};
  return typeof raw.lastPoolId === 'string' ? { lastPoolId: raw.lastPoolId } : {};
}

export function saveUi(ui) {
  return writeJSON(KEY_UI, ui);
}

// ---------- import / export ----------

export function envelope(pools) {
  return {
    app: ENVELOPE_APP,
    version: ENVELOPE_VERSION,
    pools: pools.map((p) => ({
      name: p.name,
      custom: true,
      topics: p.topics.map((t) => ({
        name: t.name,
        ...(t.shuffle ? { shuffle: true } : {}),
        questions: t.questions.map((q) => ({ question: q.question, answer: q.answer })),
      })),
    })),
  };
}

class FormatError extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

function fail(reason) {
  throw new FormatError(reason);
}

/** Throws a FormatError with a German reason; returns a list of validated, fresh-id pools. */
export function parseImport(rawText) {
  let data;
  try {
    data = JSON.parse(rawText);
  } catch (error) {
    fail(format(strings.errNotJson, { detail: error.message }));
  }
  if (data === null || data === undefined) fail(strings.errEmpty);

  let poolNodes;
  if (Array.isArray(data)) {
    // Bare array: a list of pools, a list of topics of one pool, or — as the original
    // Electron app stored it — a list of topic arrays, one array per pool.
    if (data.length === 0) fail(strings.errNoPools);
    const looksLikeTopicArrays = data.every((item) => Array.isArray(item));
    const looksLikeTopics = data.every((item) => isObject(item) && Array.isArray(item.questions)
      && typeof item.name === 'string' && !Array.isArray(item.topics));
    if (looksLikeTopicArrays) {
      poolNodes = data.map((topics, index) => ({
        name: format(strings.importedPoolName, { n: index + 1 }),
        topics,
      }));
    } else {
      poolNodes = looksLikeTopics ? [{ name: ENVELOPE_APP, topics: data }] : data;
    }
  } else if (isObject(data) && Array.isArray(data.pools)) {
    poolNodes = data.pools;
  } else if (isObject(data) && Array.isArray(data.topics)) {
    poolNodes = [data];
  } else {
    fail(strings.errNotObject);
  }
  if (poolNodes.length === 0) fail(strings.errNoPools);

  // The original Electron app stored `pools: [ [topic, topic], … ]` — a bare topic array
  // per pool, with no pool name of its own. Wrap those before validation.
  poolNodes = poolNodes.map((node, index) => (Array.isArray(node)
    ? { name: format(strings.importedPoolName, { n: index + 1 }), topics: node }
    : node));

  const pools = poolNodes.map((node, poolIndex) => validatePoolNode(node, poolIndex));
  return pools.map((p) => reassignIds(p));
}

function validatePoolNode(node, poolIndex) {
  const n = poolIndex + 1;
  if (!isObject(node)) fail(format(strings.errPoolNotObject, { n }));
  const name = typeof node.name === 'string' ? node.name.trim() : '';
  if (!name) fail(format(strings.errPoolName, { n }));
  if (!Array.isArray(node.topics)) fail(format(strings.errPoolTopics, { n }));
  const topics = node.topics.map((topic, ti) => validateTopicNode(topic, ti, name));
  return { id: newId(), name, custom: true, topics };
}

function validateTopicNode(node, topicIndex, poolName) {
  const n = topicIndex + 1;
  if (!isObject(node)) fail(format(strings.errTopicNotObject, { n, pool: poolName }));
  const name = typeof node.name === 'string' ? node.name.trim() : '';
  if (!name) fail(format(strings.errTopicName, { n, pool: poolName }));
  if (!Array.isArray(node.questions)) fail(format(strings.errTopicQuestions, { topic: name, pool: poolName }));
  const questions = node.questions.map((q, qi) => validateQuestionNode(q, qi, name));
  return { id: newId(), name, shuffle: node.shuffle === true, questions };
}

function validateQuestionNode(node, qIndex, topicName) {
  const n = qIndex + 1;
  if (!isObject(node)) fail(format(strings.errQuestionNotObject, { n, topic: topicName }));
  if (typeof node.question !== 'string' || !node.question.trim()) {
    fail(format(strings.errQuestionText, { n, topic: topicName }));
  }
  if (typeof node.answer !== 'string' || !node.answer.trim()) {
    fail(format(strings.errQuestionAnswer, { n, topic: topicName }));
  }
  return { id: newId(), question: node.question.trim(), answer: node.answer };
}

/** Turns a FormatError into a user-facing German line; rethrows anything else. */
export function importErrorMessage(error) {
  if (error instanceof FormatError) return format(strings.invalidFormat, { reason: error.reason });
  return format(strings.invalidFormat, { reason: String(error && error.message ? error.message : error) });
}

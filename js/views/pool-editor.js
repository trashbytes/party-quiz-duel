// #/editor/pool/<id> — topics of one custom pool, each expandable to its question rows.
// Every row edits in place; reordering uses explicit up/down buttons; deletes confirm
// inline. Built-in pools have no route here, so they cannot be edited.
import { strings } from '../strings.js';
import {
  el, actionButton, iconButton, inlineConfirm, toast, savePools, state, num, plural,
} from '../app.js';
import { isBuiltinPoolId } from '../builtin.js';
import { newId, clonePool, countPool, format } from '../store.js';
import { uniquePoolName } from './editor.js';

// Which topic sections are expanded. Kept per session so repaints do not collapse them.
const openTopics = new Set();

export function renderPoolEditor(poolId) {
  const pool = state.pools.find((p) => p.id === poolId) || null;

  if (!pool || isBuiltinPoolId(poolId)) {
    return {
      title: strings.editorTitle,
      backTo: '#/editor',
      layout: 'page',
      body: el('div', { class: 'centered' }, [
        el('p', { class: 'lead', text: strings.builtinLocked }),
        actionButton(strings.editorBack, {
          className: 'btn--primary btn--lg',
          'data-primary': 'true',
          onClick: () => { location.hash = '#/editor'; },
        }),
      ]),
    };
  }

  const { topics, questions } = countPool(pool);
  const body = el('div', { class: 'pooleditor' });

  const nameField = el('input', {
    type: 'text',
    class: 'field field--title',
    id: 'pool-name',
    value: pool.name,
    maxlength: '200',
    'aria-label': strings.poolNamePlaceholder,
    autocomplete: 'off',
    enterkeyhint: 'done',
  });
  nameField.addEventListener('change', () => {
    const next = nameField.value.trim();
    if (next && next !== pool.name) {
      pool.name = next;
      savePools();
      // Header and document title carry the name too: repaint keeps them in sync.
      repaint(pool.id, { keepFocus: 'pool-name' });
    }
  });
  nameField.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') { event.preventDefault(); nameField.blur(); }
  });

  body.append(el('div', { class: 'pooleditor__head' }, [
    el('div', { class: 'field-group field-group--grow' }, [
      el('label', { class: 'field-label', for: 'pool-name', text: strings.poolNamePlaceholder }),
      nameField,
    ]),
    el('p', { class: 'pooleditor__count', text: `${plural(strings.topicsOne, strings.topicsMany, topics)} · ${plural(strings.questionsOne, strings.questionsMany, questions)}` }),
  ]));

  body.append(el('div', { class: 'editor__bar' }, [
    actionButton(strings.newTopic, { className: 'btn--primary', iconName: 'plusBox', onClick: () => addTopic(pool) }),
  ]));

  if (pool.topics.length === 0) {
    body.append(el('div', { class: 'empty empty--editor' }, [
      el('p', { class: 'empty__text', text: strings.emptyPool }),
      el('p', { class: 'empty__hint', text: strings.editorPoolHint }),
    ]));
  }

  const list = el('div', { class: 'topics' });
  pool.topics.forEach((topic, index) => list.append(topicBlock(pool, topic, index)));
  body.append(list);

  return {
    title: pool.name,
    subtitle: strings.editorTitle,
    backTo: '#/editor',
    layout: 'page',
    body,
  };
}

function topicBlock(pool, topic, index) {
  const open = openTopics.has(topic.id);
  const block = el('section', { class: `topic${open ? ' topic--open' : ''}`, dataset: { topicId: topic.id } });
  const qCount = topic.questions.length;

  const toggle = el('button', {
    type: 'button',
    class: 'topic__toggle',
    'aria-expanded': String(open),
    'aria-controls': `questions-${topic.id}`,
  }, [
    el('span', { class: 'topic__mark', 'aria-hidden': 'true' }),
    el('span', { class: 'topic__text' }, [
      el('span', { class: 'topic__name', text: topic.name }),
      el('span', { class: 'topic__meta', text: `${plural(strings.questionsOne, strings.questionsMany, qCount)}` }),
    ]),
  ]);
  toggle.addEventListener('click', () => {
    if (open) openTopics.delete(topic.id);
    else openTopics.add(topic.id);
    repaint(pool.id);
  });

  const tools = el('div', { class: 'topic__tools' }, [
    iconButton('up', `${topic.name} — ${strings.moveUp}`, {
      className: 'btn--ghost', disabled: index === 0, onClick: () => moveItem(pool.topics, index, -1, pool.id),
    }),
    iconButton('down', `${topic.name} — ${strings.moveDown}`, {
      className: 'btn--ghost', disabled: index === pool.topics.length - 1, onClick: () => moveItem(pool.topics, index, 1, pool.id),
    }),
    iconButton('edit', `${topic.name} — ${strings.renameAction}`, {
      className: 'btn--ghost', onClick: () => startEditTopic(block, pool, topic),
    }),
    iconButton('plus', `${topic.name} — ${strings.newQuestion}`, {
      className: 'btn--ghost', onClick: () => addQuestion(pool, topic),
    }),
    iconButton('trash', `${topic.name} — ${strings.deleteTopic}`, {
      className: 'btn--ghost btn--danger-ghost', onClick: () => askDeleteTopic(block, pool, topic),
    }),
  ]);

  block.append(el('div', { class: 'topic__head' }, [toggle, tools]));

  if (open) {
    const questions = el('div', { class: 'questions', id: `questions-${topic.id}` });
    if (qCount === 0) questions.append(el('p', { class: 'questions__empty', text: strings.emptyPool }));
    topic.questions.forEach((question, qIndex) => {
      questions.append(questionRow(pool, topic, question, qIndex));
    });
    block.append(questions);
  }
  return block;
}

function questionRow(pool, topic, question, index) {
  const row = el('div', { class: 'qrow', dataset: { questionId: question.id } });
  const n = num(index + 1);

  const qField = el('textarea', { class: 'field field--q', rows: '2', 'aria-label': `${strings.questionPlaceholder} ${n}`, spellcheck: 'false' });
  const aField = el('textarea', { class: 'field field--a', rows: '2', 'aria-label': `${strings.answerPlaceholder} ${n}`, spellcheck: 'false' });
  qField.textContent = question.question;
  aField.textContent = question.answer;

  // Typing writes straight through to storage; the counter label stays accurate because
  // an empty question is simply not playable and the next repaint shows the new count.
  const commit = () => {
    question.question = qField.value;
    question.answer = aField.value;
    savePools();
  };
  qField.addEventListener('input', commit);
  aField.addEventListener('input', commit);
  const onKey = (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); event.target.blur(); }
  };
  qField.addEventListener('keydown', onKey);
  aField.addEventListener('keydown', onKey);

  const fields = el('div', { class: 'qrow__fields' }, [
    el('label', { class: 'qrow__label' }, [el('span', { class: 'qrow__tag', text: n }), qField]),
    el('label', { class: 'qrow__label qrow__label--answer' }, [el('span', { class: 'qrow__tag qrow__tag--answer', text: 'A' }), aField]),
  ]);

  const tools = el('div', { class: 'qrow__tools' }, [
    iconButton('up', `${strings.questionPlaceholder} ${n} — ${strings.moveUp}`, {
      className: 'btn--ghost btn--sm', disabled: index === 0, onClick: () => moveItem(topic.questions, index, -1, pool.id),
    }),
    iconButton('down', `${strings.questionPlaceholder} ${n} — ${strings.moveDown}`, {
      className: 'btn--ghost btn--sm', disabled: index === topic.questions.length - 1, onClick: () => moveItem(topic.questions, index, 1, pool.id),
    }),
    iconButton('trash', `${strings.questionPlaceholder} ${n} — ${strings.deleteQuestion}`, {
      className: 'btn--ghost btn--sm btn--danger-ghost', onClick: () => askDeleteQuestion(row, pool, topic, question),
    }),
  ]);

  row.append(fields, tools);
  return row;
}

// ---------- actions ----------

/** Repaints the current pool editor without a route round-trip. */
function repaint(poolId, { keepFocus = null } = {}) {
  const next = `#/editor/pool/${encodeURIComponent(poolId)}`;
  if (location.hash === next) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = next;
  if (keepFocus) requestAnimationFrame(() => document.getElementById(keepFocus)?.focus());
}

function moveItem(list, index, delta, poolId) {
  const target = index + delta;
  if (target < 0 || target >= list.length) return;
  const [item] = list.splice(index, 1);
  list.splice(target, 0, item);
  savePools();
  repaint(poolId);
}

function addTopic(pool) {
  const taken = new Set(pool.topics.map((t) => t.name));
  let name = strings.newTopic;
  let n = 2;
  while (taken.has(name)) { name = `${strings.newTopic} ${n}`; n += 1; }
  const topic = { id: newId(), name, questions: [] };
  pool.topics.push(topic);
  openTopics.add(topic.id);
  savePools();
  repaint(pool.id);
}

function startEditTopic(block, pool, topic) {
  const head = block.querySelector('.topic__head');
  const input = el('input', {
    type: 'text',
    class: 'field field--inline',
    value: topic.name,
    maxlength: '200',
    'aria-label': strings.topicNamePlaceholder,
    autocomplete: 'off',
    enterkeyhint: 'done',
  });
  const wrap = el('div', { class: 'topic__edit' }, [input]);
  head.replaceWith(wrap);
  input.focus();
  input.select();
  let done = false;
  const commit = (keep) => {
    if (done) return;
    done = true;
    const next = input.value.trim();
    if (keep && next) topic.name = next;
    savePools();
    repaint(pool.id);
  };
  input.addEventListener('input', () => { done = false; });
  input.addEventListener('blur', () => commit(true));
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') { event.preventDefault(); done = false; commit(true); }
    else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); done = false; commit(false); }
  });
}

function askDeleteTopic(block, pool, topic) {
  inlineConfirm(block, format(strings.confirmDeleteTopic, {
    name: topic.name, questions: num(topic.questions.length),
  }), {
    onConfirm: () => {
      pool.topics = pool.topics.filter((t) => t.id !== topic.id);
      openTopics.delete(topic.id);
      savePools();
      // Question progress is keyed by topic id; a removed topic takes its count along.
      repaint(pool.id);
    },
    onCancel: () => repaint(pool.id),
  });
}

function addQuestion(pool, topic) {
  const question = { id: newId(), question: '', answer: '' };
  topic.questions.push(question);
  openTopics.add(topic.id);
  savePools();
  repaint(pool.id);
  requestAnimationFrame(() => {
    const row = document.querySelector(`[data-question-id="${CSS.escape(question.id)}"]`);
    const field = row?.querySelector('.field--q');
    if (field) field.focus();
  });
}

function askDeleteQuestion(row, pool, topic, question) {
  inlineConfirm(row, strings.confirmDeleteQuestion, {
    onConfirm: () => {
      topic.questions = topic.questions.filter((q) => q.id !== question.id);
      savePools();
      repaint(pool.id);
    },
    onCancel: () => repaint(pool.id),
  });
}

/** Copies a built-in pool into an editable own pool; the editor's built-in rows call this. */
export function copyBuiltin(pool) {
  const copy = clonePool(pool);
  copy.name = uniquePoolName(pool.name, true);
  state.pools.unshift(copy);
  savePools();
  toast(format(strings.copiedPool, { name: copy.name }), 'ok');
  // Always repaint: copying from inside a pool editor adds a row to the editor list.
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  repaint(copy.id);
}

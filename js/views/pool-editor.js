// #/editor/pool/<id> — one custom pool as a flat list: every topic with its questions
// laid out underneath, nothing collapsed. Actions carry visible text; only reordering and
// deleting stay as icons, because they repeat on every row. Built-in pools have no route
// here, so they cannot be edited.
import { strings } from '../strings.js';
import {
  el, actionButton, iconButton, inlineConfirm, toast, savePools, state, num, plural,
} from '../app.js';
import { isBuiltinPoolId } from '../builtin.js';
import { newId, countPool, format } from '../store.js';
import { uniquePoolName } from './editor.js';

/**
 * Runs the callback once the DOM of the current paint exists.
 *
 * Deliberately a timeout and not requestAnimationFrame: inside a background tab rAF is
 * throttled to zero, so a focus call scheduled that way silently never ran — exactly the
 * case where a fresh topic appeared without its name field. The host drags the window or
 * opens a paused tab, both of which are background moments.
 */
function afterPaint(fn) {
  setTimeout(fn, 0);
}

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
  } else {
    body.append(el('h2', { class: 'section-head', text: strings.poolTopicsHead }));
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

/** A topic with its questions directly underneath: no accordion, no hidden state. */
function topicBlock(pool, topic, index) {
  const block = el('section', { class: 'topic topic--open', dataset: { topicId: topic.id } });
  const qCount = topic.questions.length;

  const name = el('span', { class: 'topic__name', text: topic.name });
  const meta = el('span', { class: 'topic__meta', text: plural(strings.questionsOne, strings.questionsMany, qCount) });

  // Reorder and delete repeat on every row: icons keep the row short. Everything that
  // creates or names something gets a word.
  const tools = el('div', { class: 'topic__tools' }, [
    iconButton('up', `${topic.name} — ${strings.moveUp}`, {
      className: 'btn--ghost', disabled: index === 0, onClick: () => moveItem(pool.topics, index, -1, pool.id),
    }),
    iconButton('down', `${topic.name} — ${strings.moveDown}`, {
      className: 'btn--ghost', disabled: index === pool.topics.length - 1, onClick: () => moveItem(pool.topics, index, 1, pool.id),
    }),
    actionButton(strings.renameAction, {
      className: 'btn--ghost btn--sm', 'aria-label': `${topic.name} — ${strings.renameAction}`,
      dataset: { short: strings.renameShort },
      onClick: () => startEditTopic(block, pool, topic),
    }),
    actionButton(strings.addQuestionShort, {
      className: 'btn--primary btn--sm', 'aria-label': `${topic.name} — ${strings.newQuestion}`,
      dataset: { short: strings.addQuestionShort },
      onClick: () => addQuestion(pool, topic),
    }),
    // Deleting the whole topic sits behind a divider so it cannot be mistaken for the
    // delete on a question row underneath.
    el('span', { class: 'topic__toolgap', 'aria-hidden': 'true' }),
    iconButton('trash', `${topic.name} — ${strings.deleteTopic}`, {
      className: 'btn--ghost btn--danger-ghost', onClick: () => askDeleteTopic(block, pool, topic),
    }),
  ]);

  block.append(el('div', { class: 'topic__head' }, [
    el('div', { class: 'topic__title' }, [name, meta]),
    tools,
  ]));

  const questions = el('div', { class: 'questions', id: `questions-${topic.id}` });
  if (qCount === 0) questions.append(el('p', { class: 'questions__empty', text: strings.noQuestionsYet }));
  topic.questions.forEach((question, qIndex) => {
    questions.append(questionRow(pool, topic, question, qIndex));
  });
  block.append(questions);
  return block;
}

function questionRow(pool, topic, question, index) {
  const row = el('div', { class: 'qrow', dataset: { questionId: question.id } });
  const n = num(index + 1);

  const qField = el('textarea', { class: 'field field--q', rows: '2', 'aria-label': `${strings.questionPlaceholder} ${n}`, placeholder: strings.questionPlaceholder, spellcheck: 'false' });
  const aField = el('textarea', { class: 'field field--a', rows: '2', 'aria-label': `${strings.answerPlaceholder} ${n}`, placeholder: strings.answerPlaceholder, spellcheck: 'false' });
  qField.textContent = question.question;
  aField.textContent = question.answer;

  // Typing writes straight through to storage; an empty question is simply not playable.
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
      className: 'btn--ghost btn--sm', disabled: index === topic.questions.length - 1,
      onClick: () => moveItem(topic.questions, index, 1, pool.id),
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
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  if (keepFocus) {
    afterPaint(() => {
      const field = document.getElementById(keepFocus);
      if (field) { field.focus(); field.select(); }
    });
  }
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
  savePools();
  repaint(pool.id);
  // A new topic starts as a shell: go straight to its name so it can be typed over.
  afterPaint(() => {
    const block = document.querySelector(`[data-topic-id="${CSS.escape(topic.id)}"]`);
    if (block) startEditTopic(block, pool, topic);
  });
}

function startEditTopic(block, pool, topic) {
  const head = block.querySelector('.topic__head');
  const title = head ? head.querySelector('.topic__title') : null;
  // Already editing (a new topic opens its name field by itself): nothing to swap out.
  if (!title) {
    const existing = block.querySelector('.topic__edit input');
    if (existing) { existing.focus(); existing.select(); }
    return;
  }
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
  title.replaceWith(wrap);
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
  savePools();
  repaint(pool.id);
  afterPaint(() => {
    const row = document.querySelector(`[data-question-id="${CSS.escape(question.id)}"]`);
    const field = row ? row.querySelector('.field--q') : null;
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
  const clone = JSON.parse(JSON.stringify(pool));
  const copy = { ...clone, name: uniquePoolName(clone.name, true), custom: true, id: newId() };
  copy.topics = clone.topics.map((t) => ({
    ...t,
    id: newId(),
    questions: t.questions.map((q) => ({ ...q, id: newId() })),
  }));
  state.pools.unshift(copy);
  savePools();
  toast(format(strings.copiedPool, { name: copy.name }), 'ok');
  // Copying adds a row to the editor list: repaint it.
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  repaint(copy.id);
}

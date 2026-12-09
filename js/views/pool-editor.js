// #/editor/pool/<id> and #/editor/pool/<id>/topic/<id> — two levels, never one long page:
// the pool shows its topics, a topic shows its questions. Reordering is drag and drop on a
// handle, or the arrow keys while the handle has focus.
import { strings } from '../strings.js';
import { icon } from '../icons.js';
import {
  el, actionButton, iconButton, inlineConfirm, openSheet, closeSheet, savePools, saveGame,
  state, num, plural, resetTopicQuestions,
} from '../app.js';
import { newId, countPool, format } from '../store.js';
import { enableReorder, indexOfItem } from './reorder.js';

/**
 * Runs the callback once the DOM of the current paint exists.
 *
 * Deliberately a timeout and not requestAnimationFrame: inside a background tab rAF is
 * throttled to zero, so a focus call scheduled that way silently never ran — exactly the
 * case where a fresh topic or question appeared without its field focused.
 */
function afterPaint(fn) {
  setTimeout(fn, 0);
}

/** Repaints the current screen and optionally puts the cursor back on a control. */
function repaint(poolId, focusSelector = null) {
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  if (focusSelector) {
    afterPaint(() => {
      const node = document.querySelector(focusSelector);
      if (node) { node.focus(); if (node.select) node.select(); }
    });
  }
}

// ---------- pool: the list of topics ----------

export function renderPoolEditor(poolId) {
  const pool = state.pools.find((p) => p.id === poolId) || null;
  if (!pool) return missingScreen('#/editor');

  const { topics, questions } = countPool(pool);
  const body = el('div', { class: 'pooleditor' });

  body.append(nameBar({
    name: pool.name,
    meta: `${plural(strings.topicsOne, strings.topicsMany, topics)} · ${plural(strings.questionsOne, strings.questionsMany, questions)}`,
    fieldLabel: strings.poolNamePlaceholder,
    onSave: (next) => { pool.name = next; savePools(); repaint(pool.id); },
  }));

  if (pool.topics.length === 0) {
    body.append(el('div', { class: 'empty empty--editor' }, [
      el('p', { class: 'empty__text', text: strings.emptyPool }),
      el('p', { class: 'empty__hint', text: strings.editorPoolHint }),
    ]));
  } else {
    const list = el('div', { class: 'topics' });
    pool.topics.forEach((topic) => list.append(topicRow(pool, topic)));
    enableReorder(list, '.topic-row', {
      onDrop: (item) => {
        moveTo(pool.topics, item.dataset.topicId, indexOfItem(list, item, '.topic-row'));
        savePools();
        repaint(pool.id);
      },
      onKeyMove: (item, delta) => {
        moveBy(pool.topics, item.dataset.topicId, delta);
        savePools();
        repaint(pool.id, `[data-topic-id="${item.dataset.topicId}"] .drag`);
      },
    });
    body.append(list);
  }

  // The action sits under the list, where the topic it creates will appear.
  body.append(el('div', { class: 'editor__bar' }, [
    actionButton(strings.newTopic, {
      className: 'btn--primary', iconName: 'plusBox',
      onClick: () => addTopic(pool),
    }),
  ]));

  return {
    title: pool.name,
    subtitle: strings.editorTitle,
    backTo: '#/editor',
    layout: 'page',
    body,
  };
}

function topicRow(pool, topic) {
  const row = el('div', { class: 'topic-row', dataset: { topicId: topic.id } });

  const open = el('button', {
    type: 'button',
    class: 'topic-row__main',
    'aria-label': `${topic.name} — ${strings.openTopic}`,
  }, [
    el('span', { class: 'topic-row__name', text: topic.name }),
    el('span', { class: 'topic-row__meta' }, [
      plural(strings.questionsOne, strings.questionsMany, topic.questions.length),
      topic.shuffle ? el('span', { class: 'tag', text: strings.shuffleShort }) : null,
    ]),
  ]);
  open.addEventListener('click', () => {
    location.hash = `#/editor/pool/${pool.id}/topic/${topic.id}`;
  });

  row.append(
    dragHandle(`${topic.name} — ${strings.moveHandle}`),
    open,
    iconButton('more', `${topic.name} — ${strings.resetAllQuestions}`, {
      className: 'btn--ghost', onClick: () => openTopicMenu(pool, topic),
    }),
    iconButton('trash', `${topic.name} — ${strings.deleteTopic}`, {
      className: 'btn--ghost btn--danger-ghost',
      onClick: () => askDeleteTopic(row, pool, topic),
    }),
  );
  return row;
}

/** Resetting a topic's progress: all of it, or only the question just asked. */
function openTopicMenu(pool, topic) {
  const body = el('div', { class: 'menu' });
  const act = (label, iconName, onClick) => {
    body.append(actionButton(label, {
      className: 'btn--ghost btn--row',
      iconName,
      onClick: () => { closeSheet(); onClick(); repaint(pool.id); },
    }));
  };
  act(strings.resetLastQuestion, 'reset', () => resetTopicQuestions(topic, { last: true }));
  act(strings.resetAllQuestions, 'reset', () => resetTopicQuestions(topic));
  body.append(el('p', { class: 'menu__note', text: strings.resetNoteTopic }));
  openSheet({ title: topic.name, content: body });
}

function addTopic(pool) {
  const taken = new Set(pool.topics.map((t) => t.name));
  let name = strings.newTopicName;
  let n = 2;
  while (taken.has(name)) { name = `${strings.newTopicName} ${n}`; n += 1; }
  const topic = { id: newId(), name, shuffle: false, questions: [] };
  pool.topics.push(topic);
  savePools();
  // A fresh topic is empty: open it, that is where the questions are added.
  location.hash = `#/editor/pool/${pool.id}/topic/${topic.id}`;
}

function askDeleteTopic(row, pool, topic) {
  inlineConfirm(row, format(strings.confirmDeleteTopic, {
    name: topic.name, questions: num(topic.questions.length),
  }), {
    onConfirm: () => {
      pool.topics = pool.topics.filter((t) => t.id !== topic.id);
      delete state.game.orders[topic.id];
      delete state.game.used[topic.id];
      savePools();
      saveGame();
      repaint(pool.id);
    },
    onCancel: () => repaint(pool.id),
  });
}

// ---------- topic: its questions ----------

export function renderTopicEditor(poolId, topicId) {
  const pool = state.pools.find((p) => p.id === poolId) || null;
  const topic = pool ? pool.topics.find((t) => t.id === topicId) || null : null;
  if (!pool || !topic) return missingScreen('#/editor');

  const body = el('div', { class: 'pooleditor' });

  body.append(nameBar({
    name: topic.name,
    meta: plural(strings.questionsOne, strings.questionsMany, topic.questions.length),
    fieldLabel: strings.topicNamePlaceholder,
    onSave: (next) => { topic.name = next; savePools(); repaint(pool.id); },
  }));

  const shuffle = el('input', {
    type: 'checkbox',
    class: 'switch__input',
    id: 'topic-shuffle',
    checked: topic.shuffle === true,
  });
  shuffle.addEventListener('change', () => {
    topic.shuffle = shuffle.checked;
    // The order is rolled fresh the next time the topic is played.
    delete state.game.orders[topic.id];
    savePools();
    saveGame();
    // Repaint now: with shuffle on, the grips have to disappear with the same tap.
    repaint(pool.id, '#topic-shuffle');
  });
  body.append(el('div', { class: 'setting' }, [
    el('label', { class: 'switch', for: 'topic-shuffle' }, [
      shuffle,
      el('span', { class: 'switch__track', 'aria-hidden': 'true' }),
      el('span', { class: 'switch__label', text: strings.shuffle }),
    ]),
    el('p', { class: 'setting__hint', text: strings.shuffleHint }),
  ]));

  if (topic.questions.length === 0) {
    body.append(el('div', { class: 'empty empty--editor' }, [
      el('p', { class: 'empty__text', text: strings.emptyTopicQuestions }),
    ]));
  } else {
    const list = el('div', { class: 'questions' });
    topic.questions.forEach((question, index) => list.append(questionRow(pool, topic, question, index)));
    // With a shuffled topic the order on screen is only the template: there is nothing to
    // drag, so the grips stay out of the way.
    if (!topic.shuffle) enableReorder(list, '.qrow', {
      onDrop: (item) => {
        moveTo(topic.questions, item.dataset.questionId, indexOfItem(list, item, '.qrow'));
        renumber(list);
        savePools();
        repaint(pool.id);
      },
      onKeyMove: (item, delta) => {
        moveBy(topic.questions, item.dataset.questionId, delta);
        savePools();
        repaint(pool.id, `[data-question-id="${item.dataset.questionId}"] .drag`);
      },
    });
    body.append(list);
  }

  body.append(el('div', { class: 'editor__bar' }, [
    actionButton(strings.newQuestion, {
      className: 'btn--primary', iconName: 'plusBox',
      onClick: () => addQuestion(pool, topic),
    }),
  ]));

  afterPaint(() => {
    for (const field of document.querySelectorAll('.qrow .field')) {
      field.style.height = 'auto';
      field.style.height = `${field.scrollHeight + 2}px`;
    }
  });

  return {
    title: topic.name,
    subtitle: pool.name,
    backTo: `#/editor/pool/${pool.id}`,
    layout: 'page',
    body,
    // The question editor is where a reset is wanted: the bar menu carries it.
    menu: {
      iconName: 'more',
      label: strings.more,
      onClick: () => openTopicMenu(pool, topic),
    },
  };
}

function questionRow(pool, topic, question, index) {
  const row = el('div', {
    class: `qrow${topic.shuffle ? ' qrow--static' : ''}`,
    dataset: { questionId: question.id },
  });
  const n = num(index + 1);

  const qField = el('textarea', {
    class: 'field field--q', rows: '2', 'aria-label': `${strings.questionLabel} ${n}`,
    placeholder: strings.questionPlaceholder, spellcheck: 'false',
  });
  const aField = el('textarea', {
    class: 'field field--a', rows: '2', 'aria-label': `${strings.answerLabelShort} ${n}`,
    placeholder: strings.answerPlaceholder, spellcheck: 'false',
  });
  qField.textContent = question.question;
  aField.textContent = question.answer;

  // Typing writes straight through to storage; an empty question is simply not playable.
  const commit = () => {
    question.question = qField.value;
    question.answer = aField.value;
    savePools();
  };
  const grow = (field) => {
    field.style.height = 'auto';
    field.style.height = `${field.scrollHeight + 2}px`;
  };
  for (const field of [qField, aField]) {
    field.addEventListener('input', () => { commit(); grow(field); });
  }
  for (const field of [qField, aField]) {
    field.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); field.blur(); }
    });
  }

  const fields = el('div', { class: 'qrow__fields' }, [
    el('label', { class: 'qrow__label' }, [
      el('span', { class: 'qrow__tag', text: `${strings.questionLabel} ${n}` }),
      qField,
    ]),
    el('label', { class: 'qrow__label qrow__label--answer' }, [
      el('span', { class: 'qrow__tag qrow__tag--answer', text: strings.answerLabelShort }),
      aField,
    ]),
  ]);

  const trash = iconButton('trash', `${strings.questionLabel} ${n} — ${strings.deleteQuestion}`, {
    className: 'btn--ghost btn--danger-ghost',
    onClick: () => askDeleteQuestion(row, pool, topic, question),
  });

  if (topic.shuffle) row.append(fields, trash);
  else row.append(dragHandle(`${strings.questionLabel} ${n} — ${strings.moveHandle}`), fields, trash);
  return row;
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

// ---------- shared pieces ----------

/**
 * A title with its name, a meta line and one "Umbenennen" button. Editing opens a field with
 * "Speichern" and "Abbrechen", so there is always a visible way back out — an inline field
 * that only committed on blur never offered one.
 */
function nameBar({ name, meta, fieldLabel, onSave }) {
  const bar = el('div', { class: 'namebar' });

  const show = () => {
    // The name is the button: no separate "Umbenennen" hanging in the row, and the same
    // gesture as renaming a team in the dock.
    const title = el('button', {
      type: 'button',
      class: 'namebar__name',
      title: strings.renameAction,
      'aria-label': `${name} — ${strings.renameAction}`,
    }, name);
    title.addEventListener('click', edit);
    const pencil = el('span', { 'aria-hidden': 'true' });
    pencil.innerHTML = icon('edit');
    title.append(pencil);
    bar.replaceChildren(el('div', { class: 'namebar__text' }, [
      title,
      el('p', { class: 'namebar__meta', text: meta }),
    ]));
  };

  const edit = () => {
    const field = el('input', {
      type: 'text', class: 'field namebar__field', value: name,
      maxlength: '200', 'aria-label': fieldLabel, autocomplete: 'off', enterkeyhint: 'done',
    });
    const save = actionButton(strings.saveAction, { className: 'btn--primary btn--sm' });
    const cancel = actionButton(strings.cancel, { className: 'btn--ghost btn--sm' });
    const commit = (keep) => {
      const next = field.value.trim();
      if (keep && next && next !== name) { onSave(next); return; }
      show();
      bar.querySelector('button').focus();
    };
    save.addEventListener('click', () => commit(true));
    cancel.addEventListener('click', () => commit(false));
    field.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') { event.preventDefault(); commit(true); }
      else if (event.key === 'Escape') { event.preventDefault(); commit(false); }
    });
    bar.replaceChildren(field, el('div', { class: 'namebar__actions' }, [save, cancel]));
    field.focus();
    field.select();
  };

  show();
  return bar;
}

/** The grip. Markup comes from the icon set, never from user data. */
function dragHandle(label) {
  const handle = el('button', {
    type: 'button',
    class: 'btn btn--ghost drag',
    'aria-label': label,
    title: label,
  });
  handle.innerHTML = icon('drag');
  return handle;
}

function moveTo(list, id, index) {
  if (index < 0) return;
  const from = list.findIndex((item) => item.id === id);
  if (from < 0 || from === index) return;
  const [item] = list.splice(from, 1);
  list.splice(index, 0, item);
}

function moveBy(list, id, delta) {
  const from = list.findIndex((item) => item.id === id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= list.length) return;
  moveTo(list, id, to);
}

/** Keeps the visible numbers true after a drop. */
function renumber(list) {
  [...list.querySelectorAll('.qrow')].forEach((row, index) => {
    const tag = row.querySelector('.qrow__tag');
    if (tag) tag.textContent = num(index + 1);
  });
}

function missingScreen(backTo) {
  return {
    title: strings.editorTitle,
    backTo,
    layout: 'page',
    body: el('div', { class: 'centered' }, [
      el('p', { class: 'lead', text: strings.poolMissing }),
      actionButton(strings.editorBack, {
        className: 'btn--primary btn--lg', 'data-primary': 'true',
        onClick: () => { location.hash = backTo; },
      }),
    ]),
  };
}

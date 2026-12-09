// #/question and #/answer — one full-stage card. A question is used up when its answer is
// revealed, so backing out of an open question leaves it for the next round.
import { strings } from '../strings.js';
import {
  el, actionButton, iconButton, navigate, saveGame, state, findTopic, num, openResetMenu,
} from '../app.js';
import { playOrder, format as storeFormat } from '../store.js';

export function renderCard(showAnswer) {
  const found = state.game.poolId ? resolveCurrent(showAnswer) : null;

  if (!found) {
    return {
      title: strings.boardTitle,
      backTo: '#/pool',
      layout: 'center',
      body: el('div', { class: 'centered' }, [
        el('p', { class: 'lead', text: strings.questionEmpty }),
        backButton(),
      ]),
    };
  }

  const { pool, topic, question, number, total, used } = found;

  const text = el(showAnswer ? 'p' : 'div', { class: showAnswer ? 'card__answer' : 'card__question' });
  if (showAnswer) {
    text.textContent = question.answer;
  } else {
    text.textContent = question.question;
  }
  const block = showAnswer
    ? el('div', { class: 'card__answerblock' }, [
      el('p', { class: 'card__label', text: strings.answerLabel }),
      text,
    ])
    : text;

  const primary = showAnswer
    ? actionButton(strings.next, {
      className: 'btn--primary btn--action',
      onClick: () => navigate('#/pool'),
    })
    : actionButton(strings.showAnswer, {
      className: 'btn--primary btn--action',
      onClick: () => { state.game.questionId = question.id; saveGame(); navigate('#/answer'); },
    });
  primary.dataset.primary = 'true';

  const card = el('article', { class: `card card--${showAnswer ? 'answer' : 'question'}`, 'aria-live': 'polite' }, [
    // One figure, not two: "Frage 3 von 10" and "3 / 10 Fragen" said the same thing twice.
    el('div', { class: 'card__meta' }, [
      el('p', { class: 'card__step', text: storeFormat(strings.questionOf, { n: num(number), m: num(total) }) }),
    ]),
    el('div', { class: 'card__text' }, [block]),
    el('div', { class: 'card__foot' }, [primary]),
  ]);

  return {
    title: pool.name,
    subtitle: topic.name,
    backTo: '#/pool',
    layout: 'card',
    body: card,
    // The topic in front of you: put its last question back, or all of them.
    actions: [iconButton('more', strings.more, {
      className: 'btn--ghost', onClick: () => openResetMenu({ pool, topic }),
    })],
  };
}

/**
 * Finds the question this round is about. A question is used up when its answer is shown,
 * not when it is opened — backing out of a question leaves it for the next round.
 */
function resolveCurrent(showAnswer) {
  const { poolId, topicId } = state.game;
  const found = findTopic(poolId, topicId);
  if (!found) return null;
  const { topic } = found;
  const total = topic.questions.length;
  if (total === 0) return null;

  const order = playOrder(topic, state.game);
  const used = Math.min(state.game.used[topicId] || 0, total);
  const byId = new Map(topic.questions.map((q) => [q.id, q]));

  let index;
  if (showAnswer) {
    index = state.game.questionId ? order.indexOf(state.game.questionId) : -1;
    if (index < 0) index = Math.min(used, total - 1);
  } else {
    if (used >= total) return null;
    index = used;
  }

  const question = byId.get(order[index]) || topic.questions[index] || topic.questions[0];
  if (!question) return null;

  if (showAnswer) {
    if (index >= used) state.game.used[topicId] = index + 1;
    if (state.game.questionId !== question.id) state.game.questionId = question.id;
    saveGame();
  }

  return { pool: found.pool, topic, question, number: index + 1, total, used: index + 1 };
}

function backButton() {
  const button = actionButton(strings.back, { className: 'btn--primary btn--lg', 'data-primary': 'true' });
  button.addEventListener('click', () => navigate('#/pool'));
  return button;
}

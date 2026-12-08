// #/question and #/answer — one full-stage card. The question is marked as used the
// moment it appears, so leaving and returning can never repeat it.
import { strings } from '../strings.js';
import { el, actionButton, navigate, saveGame, state, findTopic, findQuestion, num } from '../app.js';
import { newId, format as storeFormat } from '../store.js';

export function renderCard(showAnswer) {
  const found = state.game.poolId ? resolveCurrent() : null;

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
    el('div', { class: 'card__meta' }, [
      el('p', { class: 'card__step', text: storeFormat(strings.questionOf, { n: num(number), m: num(total) }) }),
      el('p', { class: 'card__usage', text: storeFormat(strings.countOf, { used: num(used), total: num(total) }) }),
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
  };
}

/** Finds the question this round is about and marks it used when it is first shown. */
function resolveCurrent() {
  const poolId = state.game.poolId;
  const topicId = state.game.topicId;

  // On the answer screen the running question must still exist; otherwise fall back
  // to the first unused question of the topic.
  if (state.route.name === 'answer' && state.game.questionId) {
    const current = findQuestion(poolId, topicId, state.game.questionId);
    if (current) {
      const total = current.topic.questions.length;
      // The count reached before this question: it is already included in `used`.
      const used = Math.min(state.game.used[topicId] || 0, total);
      const number = Math.max(used, 1);
      return { ...current, number, total, used };
    }
  }

  const found = findTopic(poolId, topicId);
  if (!found) return null;
  const { topic } = found;
  if (topic.questions.length === 0) return null;
  const used = Math.min(state.game.used[topicId] || 0, topic.questions.length);
  if (used >= topic.questions.length) return null;
  const question = topic.questions[used];

  // Mark as used on the question screen at the moment the card is shown.
  if (state.route.name === 'question') {
    state.game.used[topicId] = used + 1;
    state.game.questionId = question.id;
    saveGame();
    // Persist the stored id if the question had none (defensive, generated data has ids).
    if (!question.id) question.id = newId();
  }

  return { pool: found.pool, topic, question, number: used + 1, total: topic.questions.length, used: used + 1 };
}

function backButton() {
  const button = actionButton(strings.back, { className: 'btn--primary btn--lg', 'data-primary': 'true' });
  button.addEventListener('click', () => navigate('#/pool'));
  return button;
}

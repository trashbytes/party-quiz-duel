// Thin wrapper over the generated source data. The data file declares its arrays
// unexported-ish (one global `var` plus a named export), so it is imported and read
// exactly once here; nothing else in the app touches data/builtin-pools.js.
import { builtinPools } from '../data/builtin-pools.js';

// Stable, generated ids: b1, b1t3, b1t3q7. They never change, so a running game
// keeps pointing at the same topic even when the source file is regenerated.
function buildPool(sourcePool, poolIndex) {
  const poolId = `b${poolIndex + 1}`;
  return {
    id: poolId,
    name: sourcePool.poolName || `Fragenpool ${poolIndex + 1}`,
    custom: false,
    topics: (sourcePool.topics || []).map((topic, topicIndex) => {
      const topicId = `${poolId}t${topicIndex + 1}`;
      return {
        id: topicId,
        name: String(topic.name || `Thema ${topicIndex + 1}`),
        questions: (topic.questions || []).map((q, qIndex) => ({
          id: `${topicId}q${qIndex + 1}`,
          question: String(q.question || ''),
          answer: String(q.answer || ''),
        })),
      };
    }),
  };
}

// The source file is shaped as [ [ { name, questions } ... ] per pool ].
const builtin = (Array.isArray(builtinPools) ? builtinPools : []).map((topics, index) => {
  // Accept both the array-of-topic-arrays form and a plain pool object form.
  if (Array.isArray(topics)) return buildPool({ topics }, index);
  return buildPool(topics || {}, index);
});

export function getBuiltinPools() {
  return builtin;
}

export function isBuiltinPoolId(id) {
  return builtin.some((pool) => pool.id === id);
}

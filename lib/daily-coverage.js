import { topics, topicIdFor } from '../data/topics.js';
import { diagramMap } from '../data/figure-puzzles.js';
import { isExamQuestion } from './bank-inventory.js';

const sections = new Map(topics.map((t) => [t.id, t.section]));
const required = ['言语理解', '图形推理', '数量关系', '资料分析', '常识判断', '政治理论'];
export function isRenderableFigure(q) {
  return Boolean(q && (diagramMap.has(q.id) ||
    (topicIdFor(q)?.startsWith('fig-') && q.originalMedia?.questionImages?.length)));
}
function category(q) {
  if (!q) return null;
  const id = topicIdFor(q);
  return isRenderableFigure(q) ? '图形推理' : sections.get(id);
}

// Break recency ties within a method or section without repeating a question
// when another suitable one has yet to appear.
export function dailyQuestionPriority(q) {
  if (q.originalMedia?.questionImages?.length) return 6;
  const advanced = q.difficulty === '进阶';
  if (isExamQuestion(q)) return advanced ? 5 : 4;
  return Number(advanced) * 2 + Number(Boolean(q.sourceTitle && q.sourceUrl));
}

export function dailyRank(day, itemId) {
  let hash = 2166136261;
  for (const ch of day + '/' + itemId) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  return hash >>> 0;
}

const cost = { review: 6, transfer: 5, weak: 4, priority: 3, breadth: 2, refresh: 1 };
export function coverDailyPlan(plan, state, questions, activeIds = new Set()) {
  if (!questions.length) return plan;
  const groups = new Map(required.map((section) => [section, []]));
  const byId = new Map();
  for (const q of questions) {
    byId.set(q.id, q);
    groups.get(category(q))?.push(q);
  }
  const hasRetired = plan.items.some(item => !byId.has(item.id));
  const canCover = required.every(key => groups.get(key).length);
  if (!hasRetired && (plan.coverageVersion === 1 || !canCover)) return plan;
  const done = new Set(
    state.attempts.filter((a) => (a.planDay ?? a.day) === plan.day).map((a) => a.questionId),
  );
  const last = new Map();
  for (const old of Object.values(state.plans)) {
    if (old.day >= plan.day) continue;
    for (const item of old.items) if ((last.get(item.id) || '') < old.day) last.set(item.id, old.day);
  }
  for (const a of state.attempts)
    if (a.day <= plan.day && (last.get(a.questionId) || '') < a.day) last.set(a.questionId, a.day);
  function byPriority(a, b) {
    return Number(done.has(a.id)) - Number(done.has(b.id)) ||
      Number(activeIds.has(a.id)) - Number(activeIds.has(b.id)) ||
      (last.get(a.id) || '').localeCompare(last.get(b.id) || '') ||
      dailyQuestionPriority(b) - dailyQuestionPriority(a) ||
      dailyRank(plan.day, a.id) - dailyRank(plan.day, b.id) ||
      a.id.localeCompare(b.id);
  }
  const counts = new Map();
  for (const it of plan.items) {
    const k = category(byId.get(it.id));
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  if (hasRetired) {
    const selected = new Set(plan.items.map(item => item.id));
    plan.items = plan.items.flatMap(item => {
      if (byId.has(item.id)) return [item];
      const missing = required.find(key => !counts.get(key) && groups.get(key).length);
      const pool = missing ? groups.get(missing) : questions;
      const next = pool.filter(q => !selected.has(q.id)).sort(byPriority)[0];
      if (!next) return [];
      selected.add(next.id);
      const key = category(next);
      counts.set(key, (counts.get(key) || 0) + 1);
      return [{ id: next.id, kind: 'breadth', reason: '原题已下架，补入一道' + (key || '轮换') + '练习。' }];
    });
  }
  if (plan.coverageVersion === 1 || !canCover) return plan;
  for (const key of required) {
    if (counts.get(key)) continue;
    const candidates = groups.get(key);
    candidates.sort(byPriority);
    const next = { id: candidates[0].id, kind: 'breadth', reason: '每日综合练习 · ' + key };
    const replaceable = plan.items
      .map((item, i) => ({ item, i, k: category(byId.get(item.id)) }))
      .filter(({ item, k }) => !done.has(item.id) && (!required.includes(k) || counts.get(k) > 1))
      .sort((a, b) => (cost[a.item.kind] || 0) - (cost[b.item.kind] || 0) || b.i - a.i);
    if (plan.items.length >= 8 && replaceable.length) {
      const { i, k } = replaceable[0];
      plan.items[i] = next;
      counts.set(k, counts.get(k) - 1);
    } else plan.items.push(next);
    counts.set(key, 1);
  }
  plan.coverageVersion = 1;
  return plan;
}

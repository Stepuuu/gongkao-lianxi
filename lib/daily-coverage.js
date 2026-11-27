import { topics, topicIdFor } from '../data/topics.js';

const sections = new Map(topics.map((t) => [t.id, t.section]));
const required = ['言语理解', '图形推理', '数量关系', '资料分析', '常识判断', '政治理论'];
function category(q) {
  if (!q) return null;
  const id = topicIdFor(q);
  return id?.startsWith('fig-') ? '图形推理' : sections.get(id);
}
const cost = { review: 6, transfer: 5, weak: 4, priority: 3, breadth: 2, refresh: 1 };
export function coverDailyPlan(plan, state, questions) {
  if (plan.coverageVersion === 1) return plan;
  const groups = new Map(required.map((section) => [section, []]));
  const byId = new Map();
  for (const q of questions) {
    byId.set(q.id, q);
    groups.get(category(q))?.push(q);
  }
  if (required.some((k) => !groups.get(k).length)) return plan;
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
  const counts = new Map();
  for (const it of plan.items) {
    const k = category(byId.get(it.id));
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  for (const key of required) {
    if (counts.get(key)) continue;
    const pool = groups.get(key);
    const index = Number(plan.day.replaceAll('-', '')) % pool.length;
    const candidates = [...pool.slice(index), ...pool.slice(0, index)];
    candidates.sort(
      (a, b) =>
        (last.get(a.id) || '').localeCompare(last.get(b.id) || '') ||
        Number(b.id.startsWith('diagram-')) - Number(a.id.startsWith('diagram-')),
    );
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

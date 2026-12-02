import { topics, topicIdFor } from '../data/topics.js';
import { questions, main, state, heading, link, uri, esc } from './core.js';

const sections = new Map(topics.map((t) => [t.id, t.section]));
const sets = new Map();
for (const q of questions) {
  if (!q.materialId || !q.materialTitle) continue;
  if (!sets.has(q.materialId)) sets.set(q.materialId, {
    title: q.materialTitle, section: sections.get(topicIdFor(q)), items: [],
  });
  sets.get(q.materialId).items.push(q);
}
export function materialSet(id) { return sets.get(id); }

export function materialList(selected) {
  const modules = [...new Set([...sets.values()].map((set) => set.section))];
  const current = modules.includes(selected) ? selected : '资料分析';
  const answered = new Set(state.attempts.map((attempt) => attempt.questionId));
  const rows = [...sets].filter(([, set]) => set.section === current).map(([id, { title, items }]) => {
    const done = items.filter((q) => answered.has(q.id)).length;
    return '<a class="row" href="#drill/material/' + uri(id) + '"><div><strong>' +
      esc(title) + '</strong><small>已练 ' + done + ' / ' + items.length +
      ' 题 · ' + (items[0].originalMedia ? '历年原卷' : '原创模拟') + '</small></div><span>整组练习 →</span></a>';
  });
  main.innerHTML = heading(current + '材料组', '围绕同一份材料，按原顺序连续作答。作答每一问时都能回看完整材料。') +
    '<nav class="actions" aria-label="按模块选择材料组">' + modules.map((name) =>
      link('#materials/' + uri(name), name, name === current ? 'btn' : 'outline')).join('') +
    '</nav><section class="panel">' + rows.join('') + '</section><div class="actions">' +
    link('#xingce/' + uri(current), '返回' + current, 'textlink') + '</div>';
}

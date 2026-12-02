import { sections } from './papers.js';

export const directOrigins = ['past', 'official-sample', 'licensed', 'original'];

export function isExamQuestion(q) {
  return q.origin === 'past' || q.origin === 'official-sample' || q.practiceLevel === 'exam';
}

// One primary section and one source per bank item. External PDF references
// are tracked by the archive, never counted as directly answerable items.
export function countDirectBank(questions, sectionOf) {
  const rows = new Map(
    sections.map((section) => [
      section,
      { section, total: 0, past: 0, 'official-sample': 0, licensed: 0, original: 0 },
    ]),
  );
  for (const q of questions) {
    const row = rows.get(sectionOf(q)),
      source = q.origin ?? 'original';
    if (!row || !directOrigins.includes(source)) throw Error('题库分类或来源无效：' + q.id);
    row.total++;
    row[source]++;
  }
  return [...rows.values()];
}

// Keep the result inside the user's active filters. Within each available module,
// unseen questions come first, followed by the least recently practised.
export function mixedDirectSession(pool, attempts, sectionOf, limit = 10) {
  const last = new Map(attempts.map((attempt, index) => [attempt.questionId, index]));
  const groups = new Map();
  for (const q of pool) {
    const key = sectionOf(q);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(q);
  }
  for (const group of groups.values())
    group.sort((a, b) => (last.get(a.id) ?? -1) - (last.get(b.id) ?? -1));
  const selected = [];
  for (let i = 0; selected.length < Math.min(limit, pool.length); i++) {
    for (const group of groups.values()) {
      if (i < group.length) selected.push(group[i]);
      if (selected.length === limit) break;
    }
  }
  return selected;
}

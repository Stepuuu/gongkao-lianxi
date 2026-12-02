import { topicIdFor } from '../data/topics.js';
import { isExamQuestion, mixedDirectSession } from './bank-inventory.js';

export const specialtySources = {
  exam: '考场专项',
  basic: '基础与拓展原创',
  licensed: 'LogiQA 开放题库',
};

export function specialtySource(question) {
  if (question.origin === 'licensed') return 'licensed';
  if (isExamQuestion(question)) return 'exam';
  return 'basic';
}

export function specialtyRound(questions, attempts, key) {
  const [topicId, source = 'exam'] = String(key || '').split('~');
  const pool = questions.filter((q) => topicIdFor(q) === topicId && specialtySource(q) === source);
  const attempted = new Set(attempts.map((a) => a.questionId));
  const unseen = pool.filter((q) => !attempted.has(q.id));
  // Mix the available sources on a first pass. On later passes the least
  // recently attempted questions come first, even for a scarce source.
  const items = unseen.length
    ? mixedDirectSession(unseen, [], (q) => q.origin || 'original')
    : mixedDirectSession(pool, attempts, () => source);
  return { topicId, source, total: pool.length, unseen: unseen.length, items };
}

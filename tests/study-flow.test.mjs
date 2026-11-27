import assert from 'node:assert/strict';
import test from 'node:test';
import { questions, essays } from '../data/catalog.js';
import { methods } from '../data/methods.js';
import { teacherNotes } from '../data/teachers.js';
import { idiomPairs } from '../data/idiom-lab.js';
import { orderPatterns } from '../data/order-lab.js';
import { gradeEssay } from '../lib/grader.js';
import {
  createState,
  ensurePlan,
  recordAttempt,
  recordEssay,
  getMistakes,
  exportBackup,
  parseBackup,
} from '../lib/planner.js';

test('the published catalog connects each specialist lesson to a real exercise', () => {
  const bank = new Map(questions.map((q) => [q.id, q]));
  const methodIds = new Set(methods.map((m) => m.id));
  assert.equal(bank.size, questions.length);
  for (const pair of idiomPairs) assert.equal(bank.get(pair.questionId)?.methodId, 'idiom');
  for (const pattern of orderPatterns)
    assert.equal(bank.get(pattern.questionId)?.methodId, 'sentence-order');
  for (const note of teacherNotes) {
    assert.ok(note.approach && note.exercise && note.source.url.startsWith('https://'));
    assert.ok(note.methodIds.every((id) => methodIds.has(id)));
  }
});

test('a completed day survives transfer and schedules a missed exercise with a new related one', () => {
  const state = createState();
  const day = '2026-11-12';
  const plan = ensurePlan(state, day, questions, essays);
  const bank = new Map(questions.map((q) => [q.id, q]));
  const missed = bank.get(plan.items[0].id);
  for (const item of plan.items) {
    const q = bank.get(item.id);
    const correct = q.id !== missed.id;
    recordAttempt(state, {
      day,
      questionId: q.id,
      methodId: q.methodId,
      correct,
      choice: correct ? q.answer : (q.answer + 1) % 4,
    });
  }
  const task = essays.find((e) => e.id === plan.essayId);
  const grade = gradeEssay(task, task.reference);
  recordEssay(state, {
    day,
    essayId: task.id,
    text: task.reference,
    score: grade.score,
    maxScore: grade.maxScore,
  });
  const restored = parseBackup(exportBackup(state));
  assert.deepEqual(ensurePlan(restored, day, questions, essays), plan);
  assert.equal(restored.essayAttempts[0].text, task.reference);
  assert.equal(getMistakes(restored)[0].questionId, missed.id);
  const tomorrow = ensurePlan(restored, '2026-11-13', questions, essays);
  const doneIds = new Set(plan.items.map((i) => i.id));
  assert.ok(tomorrow.items.some((i) => i.kind === 'review' && i.id === missed.id));
  assert.ok(
    tomorrow.items.some(
      (i) => i.kind === 'transfer' && !doneIds.has(i.id) && bank.get(i.id).methodId === missed.methodId,
    ),
  );
});

test('daily essays rotate through the available catalog before repeating', () => {
  const state = createState();
  const assigned = new Set();
  for (let i = 0; i < essays.length; i++) {
    const day = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
    const plan = ensurePlan(state, day, questions, essays);
    assert.equal(plan.items.length, 8, day);
    assert.ok(!assigned.has(plan.essayId), day);
    assigned.add(plan.essayId);
  }
  assert.equal(assigned.size, essays.length);
});

test('an overnight confirmation retains its plan date and its actual submission date in backups', () => {
  const state = createState();
  const plan = ensurePlan(state, '2027-02-10', questions, essays);
  const q = questions.find((item) => item.id === plan.items[0].id);
  const attempt = {
    questionId: q.id,
    methodId: q.methodId,
    choice: (q.answer + 1) % 4,
    correct: false,
    planDay: plan.day,
    day: '2027-02-11',
  };
  recordAttempt(state, attempt);
  const saved = parseBackup(exportBackup(state));
  assert.deepEqual(saved.attempts, [attempt]);
  assert.equal(getMistakes(saved)[0].nextDue, '2027-02-12');
  assert.throws(() => recordAttempt(saved, { ...attempt, planDay: '2027-02-31' }));
});

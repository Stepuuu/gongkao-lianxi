import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, ensurePlan, exportBackup, parseBackup } from '../lib/planner.js';
import { questions, essays } from '../data/catalog.js';
import { topics, topicIdFor } from '../data/topics.js';
const bank = new Map(questions.map((q) => [q.id, q]));
const labels = new Map(topics.map((t) => [t.id, t.section]));
function verify(plan) {
  const sub = plan.items.map((it) => topicIdFor(bank.get(it.id)));
  assert.equal(new Set(sub.map((s) => labels.get(s))).size, 6);
  assert.ok(sub.some((s) => s.startsWith('fig-')));
  assert.equal(new Set(plan.items.map((it) => it.id)).size, plan.items.length);
}
test('every new daily plan covers six sections and includes a figure exercise over a calendar month', () => {
  const state = createState();
  for (let n = 1; n <= 30; n++) {
    const day = '2026-11-' + String(n).padStart(2, '0');
    const plan = ensurePlan(state, day, questions, essays);
    verify(plan);
    assert.equal(plan.items.length, 8);
  }
});
test('an older already completed daily plan gains missing modules without losing its submitted items', () => {
  const state = createState(),
    day = '2026-11-27',
    old = questions.filter((q) => q.methodId === 'idiom').slice(0, 8);
  state.plans[day] = {
    day,
    essayId: essays[0].id,
    items: old.map((q) => ({ id: q.id, kind: 'breadth', reason: '旧计划' })),
  };
  state.attempts = old.map((q) => ({
    day,
    questionId: q.id,
    methodId: q.methodId,
    choice: q.answer,
    correct: true,
  }));
  const plan = ensurePlan(state, day, questions, essays);
  verify(plan);
  assert.deepEqual(
    plan.items.slice(0, 8).map((i) => i.id),
    old.map((q) => q.id),
  );
  const copy = parseBackup(exportBackup(state));
  assert.deepEqual(ensurePlan(copy, day, questions, essays), plan);
});

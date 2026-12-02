import { isRenderableFigure } from '../lib/daily-coverage.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, ensurePlan, exportBackup, parseBackup } from '../lib/planner.js';
import { questions, essays } from '../data/catalog.js';
import { diagramMap } from '../data/figure-puzzles.js';
import { isExamQuestion } from '../lib/bank-inventory.js';
import { topics, topicIdFor } from '../data/topics.js';
const bank = new Map(questions.map((q) => [q.id, q]));
const labels = new Map(topics.map((t) => [t.id, t.section]));
function verify(plan) {
  const sub = plan.items.map((it) => topicIdFor(bank.get(it.id)));
  assert.equal(new Set(sub.map((s) => labels.get(s))).size, 6);
  assert.ok(plan.items.some((item) => isRenderableFigure(bank.get(item.id))));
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
test('missing modules prefer fresh exam questions and a renderable diagram', () => {
  const state = createState();
  const examQuestions = questions.filter(isExamQuestion);
  const sections = ['数量关系', '资料分析', '常识判断', '政治理论'];
  const fixture = questions.filter(q => q.methodId === 'idiom' && !isExamQuestion(q)).slice(0, 8);
  const diagrams = questions.filter(q => diagramMap.has(q.id)).slice(0, 2);
  fixture.push(...diagrams);
  fixture.push({ ...diagrams[0], id: 'diagram-only-a-label', practiceLevel: 'exam' });
  for (const section of sections) {
    const question = examQuestions.find(q => labels.get(topicIdFor(q)) === section);
    fixture.push(question, { ...question, id: 'fallback-' + section, topicId: topicIdFor(question), origin: 'original',
      practiceLevel: undefined, difficulty: '基础' });
  }
  const used = new Set();
  for (const day of ['2026-11-27', '2026-11-28']) {
    const plan = ensurePlan(state, day, fixture, []);
    const items = plan.items.map(item => fixture.find(q => q.id === item.id));
    const figure = items.find(q => diagramMap.has(q.id));
    assert.ok(figure && !used.has(figure.id));
    used.add(figure.id);
    for (const section of sections) {
      const chosen = items.filter(q => labels.get(topicIdFor(q)) === section);
      assert.ok(chosen.length, section);
      if (day === '2026-11-27') assert.ok(chosen.some(isExamQuestion), section);
      else assert.ok(chosen.some(q => q.id === 'fallback-' + section), section);
    }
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

test('retired daily slots are replaced in place and completed work survives the repair', () => {
  const state = createState();
  const day = '2026-12-02';
  const plan = ensurePlan(state, day, questions, essays);
  const original = structuredClone(plan);
  const retired = new Set([
    plan.items.find(item => isRenderableFigure(bank.get(item.id))).id,
    plan.items.find(item => !isRenderableFigure(bank.get(item.id))).id,
  ]);
  state.attempts = plan.items.slice(0, 4).map(({ id }) => ({
    questionId: id, methodId: bank.get(id).methodId, day, choice: 0, correct: true,
  }));
  const history = structuredClone(state.attempts);
  const available = questions.filter(q => !retired.has(q.id));
  ensurePlan(state, day, available, essays);
  verify(plan);
  assert.equal(plan.items.length, original.items.length);
  assert.equal(plan.essayId, original.essayId);
  assert.deepEqual(state.attempts, history);
  original.items.forEach((item, index) => {
    if (!retired.has(item.id)) assert.deepEqual(plan.items[index], item);
  });
  assert.ok(plan.items.every(item => !retired.has(item.id)));
  const restored = parseBackup(exportBackup(state));
  assert.deepEqual(ensurePlan(restored, day, available, essays), plan);
});

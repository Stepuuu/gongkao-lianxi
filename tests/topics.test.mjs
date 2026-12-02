import test from 'node:test';
import assert from 'node:assert/strict';
import { topics, topicIdFor, topicQuestions } from '../data/topics.js';
import { questions as baseQuestions } from '../data/xingce.js';
import { idiomLabQuestions } from '../data/idiom-lab.js';
import { orderLabQuestions } from '../data/order-lab.js';
import { extraQuestions } from '../data/extension/index.js';
import { questions } from '../data/catalog.js';

const oldQuestions = [...baseQuestions, ...idiomLabQuestions, ...orderLabQuestions, ...extraQuestions];
const byTopic = new Map(topics.map(topic => [topic.id, topic]));
const sections = ['言语理解','判断推理','数量关系','资料分析','常识判断','政治理论'];

test('topics cover the six sections with teachable examples and resource provenance', () => {
  assert.deepEqual(new Set(topics.map(t => t.section)), new Set(sections));
  assert.equal(byTopic.size, topics.length);
  assert.ok(topics.length >= 30);
  for (const t of topics) {
    assert.ok(t.steps.length >= 2 && t.steps.every(s => s.trim()) && t.pitfall && t.example, t.id);
    assert.ok(t.resources.length, t.id);
    for (const r of t.resources) {
      assert.ok(r.title && r.note, t.id);
      assert.equal(new URL(r.url).protocol, 'https:', t.id);
    }
  }
});

test('all legacy and current questions resolve and every topic has a practice set', () => {
  assert.ok(oldQuestions.length >= 254);
  for (const q of [...oldQuestions, ...questions]) {
    assert.ok(byTopic.has(topicIdFor(q)), q.id);
  }
  for (const t of topics) {
    assert.ok(questions.filter(q => topicIdFor(q) === t.id).length >= 2, t.id);
  }
  assert.equal(topicIdFor({ id: 'x-civics-05', methodId: 'politics' }), 'law');
  assert.equal(topicIdFor({ id: 'x-order-09' }), 'sentence-link');
  assert.equal(topicIdFor({ id: 'x-analogy-08' }), 'definition');
  assert.equal(topicIdFor({ id: 'x-analogy-08', topicId: 'analogy' }), 'analogy');
  assert.equal(topicIdFor({ id: 'new', methodId: 'fig-space' }), 'fig-space');
  assert.equal(topicIdFor({ id: 'new', methodId: 'quantity' }), undefined);
});

test('new exercises have stable unique keys, distinct answer choices, including actual shape items', () => {
  const used = new Set(oldQuestions.map(q => q.id));
  for (const q of topicQuestions) {
    assert.ok(!used.has(q.id), q.id);
    used.add(q.id);
    assert.equal(q.options.length, 4, q.id);
    assert.equal(new Set(q.options).size, 4, q.id);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, q.id);
    assert.ok(q.stem && q.explanation && q.topicId && q.methodId, q.id);
    assert.ok(['基础', '进阶'].includes(q.difficulty), q.id);
  }
  const figures = topicQuestions.filter(q => q.topicId.startsWith('fig-'));
  assert.equal(new Set(figures.map(q => q.topicId)).size, 4);
  assert.ok(figures.filter(q => /[▲●◆↑→]/u.test(q.stem)).length >= 6);
});

test('added numerical exercise answers independently satisfy the conditions', () => {
  function answer(id) {
    const q = topicQuestions.find(q => q.id === 'topic-' + id);
    assert.ok(q);
    return Number(q.options[q.answer]);
  }
  assert.equal(answer('profit-01') * .8, 24 * 1.25);
  assert.equal(answer('profit-02'), 60 * 8 + 20 * 4 - 80 * 5);
  assert.equal(answer('number-series-01'), 28 + (28 - 21) + 1);
  const teamA = answer('math-equation-01');
  const teamB = teamA - 20;
  assert.equal(teamA + 5, 2 * (teamB - 5));
  const dilute = answer('mixture-01');
  assert.equal(dilute * 12 + (600 - dilute) * 30, 600 * 24);
});

test('reviewed items use the tested skill for both the drill and its study hint', () => {
  const byId = new Map(questions.map(q => [q.id, q]));
  const cases = [
    [5281, 'main-idea', 'reading', '贯穿整段'],
    [5795, 'author-intent', 'reading', '作者自己的判断'],
    [7599, 'truth', 'judgment', '真假数量'],
    [7862, 'formal-logic', 'judgment', '条件方向'],
    [8524, 'ordering-logic', 'judgment', '位置'],
    [7452, 'weaken', 'judgment', '隐含前提'],
    [2938, 'strengthen', 'judgment', '必要前提'],
  ];
  for (const [id, topic, method, hint] of cases) {
    const q = byId.get('logiqa2-zh-train-' + id);
    assert.equal(topicIdFor(q), topic);
    assert.equal(q.methodId, method);
    assert.ok(q.explanation.includes(hint));
  }
  for (const id of [4479,7458,5985,4844]) {
    assert.ok(!byId.has('logiqa2-zh-train-' + id), 'Unanswerable source record ' + id);
  }
});

test('the law drill covers constitutional, civil, administrative and patent questions', () => {
  const topic = byTopic.get('law');
  assert.equal(topic.title, '法律常识');
  const laws = questions.filter(q => topicIdFor(q) === topic.id);
  for (const id of ['x-civics-05','topic-law-01','topic-law-02','topic-law-03','original-regional-cn-2024-city-12']) {
    assert.ok(laws.some(q => q.id === id), id);
  }
  for (const q of laws.filter(q => q.id.startsWith('topic-law-'))) {
    assert.ok(topic.resources.some(r => r.url === q.sourceUrl && r.title === q.sourceTitle), q.id);
  }
});

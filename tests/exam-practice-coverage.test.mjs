import test from 'node:test';
import assert from 'node:assert/strict';
import { questions, essays } from '../data/catalog.js';
import { topics, topicIdFor } from '../data/topics.js';
import { isExamQuestion } from '../lib/bank-inventory.js';
import { specialtyRound } from '../lib/specialty-practice.js';

test('every topic can start a complete ten-question exam round', () => {
  for (const topic of topics) {
    const { items } = specialtyRound(questions, [], topic.id);
    assert.equal(items.length, 10, topic.title);
    assert.equal(new Set(items.map((q) => q.id)).size, 10);
    assert.ok(items.every((q) => topicIdFor(q) === topic.id && isExamQuestion(q)));
  }
});

test('shared-material sets have distinct questions in one module; original practice sets have five', () => {
  const bySection = new Map(topics.map((t) => [t.id, t.section]));
  const sets = new Map();
  for (const q of questions.filter((q) => q.materialId)) {
    if (!sets.has(q.materialId)) sets.set(q.materialId, []);
    sets.get(q.materialId).push(q);
  }
  const counts = new Map();
  for (const [id, items] of sets) {
    if (items[0].originalMedia) assert.ok(items.every(q => q.originalMedia?.materialImages.length), id);
    else assert.equal(items.length, 5, id);
    assert.equal(new Set(items.map((q) => q.stem)).size, items.length, id);
    assert.equal(new Set(items.map((q) => q.materialTitle)).size, 1, id);
    const section = bySection.get(topicIdFor(items[0]));
    assert.ok(items.every((q) => bySection.get(topicIdFor(q)) === section && isExamQuestion(q)));
    counts.set(section, (counts.get(section) || 0) + 1);
  }
  for (const module of ['言语理解', '判断推理', '资料分析']) assert.ok(counts.get(module) >= 2, module);
});

test('each of the five essay types has at least eight separately graded tasks', () => {
  for (const type of ['归纳概括','综合分析','提出对策','应用文写作','文章写作']) {
    assert.ok(essays.filter((task) => task.type === type).length >= 8, type);
  }
});

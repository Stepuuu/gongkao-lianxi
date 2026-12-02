import assert from 'node:assert/strict';
import test from 'node:test';
import { topicIdFor } from '../data/topics.js';
import { methods } from '../data/methods.js';
import { questions } from '../data/catalog.js';

test('every exercise has a stable ID, a usable method card and a valid answer', () => {
  const ids = new Set(methods.map(method => method.id));
  assert.equal(ids.size, methods.length);
  assert.equal(new Set(questions.map(question => question.id)).size, questions.length);
  assert.equal(new Set(questions.map(question => question.stem)).size, questions.length);
  for (const method of methods) {
    assert.ok(method.steps.length > 0 && method.pitfall && method.sources.length);
    for (const { title, url, note } of method.sources) {
      assert.ok(title && note && new URL(url).protocol === 'https:');
    }
    assert.ok(questions.some(question => question.methodId === method.id));
  }
  for (const question of questions) {
    assert.ok(ids.has(question.methodId), question.id);
    assert.equal(question.options.length, 4, question.id);
    assert.equal(new Set(question.options).size, 4, question.id);
    assert.ok(Number.isInteger(question.answer) && question.answer >= 0 && question.answer < 4, question.id);
    assert.ok(question.explanation.trim() && ['基础', '进阶'].includes(question.difficulty), question.id);
  }
});

test('each ordering option includes exactly the sentences given', () => {
  for (const question of questions.filter(item => topicIdFor(item) === 'sentence-ordering' && !item.originalMedia)) {
    const labels = [...question.stem.matchAll(/^([①-⑩])/gmu)].map(match => match[1]).sort();
    assert.ok(labels.length >= 4, question.id);
    for (const option of question.options) {
      assert.deepEqual([...option].sort(), labels, question.id);
    }
  }
});

function answer(id) {
  const q = questions.find(q => q.id === id);
  assert.ok(q, id);
  return q.options[q.answer];
}

test('arithmetic answer keys independently recompute from the inputs', () => {
  assert.equal(parseFloat(answer('quantity-01')), (36 - 2 * 3) / (3 + 2));
  assert.equal(parseFloat(answer('quantity-02')), 24 / (12/4 + 12/6));
  assert.equal(answer('quantity-03'), (2 * 3 * 2 / 4) + '/' + (5 * 4 / 4));
  let minBoxes = Infinity;
  for (let large = 1; large * 11 < 85; large++) {
    const small = (85 - large * 11) / 8;
    if (Number.isInteger(small)) minBoxes = Math.min(minBoxes, large + small);
  }
  assert.equal(parseFloat(answer('quantity-04')), minBoxes);
  assert.equal(parseFloat(answer('quantity-05')), (18 - 2) * (12 - 2));
  assert.equal(parseFloat(answer('quantity-06')), 26 + 23 - (42 - 5));
  const minute = Array.from({ length: 144 }, (_, i) => i + 1).find(i => i % 18 === 0 && i % 24 === 0);
  assert.equal(answer('quantity-07'), (8 + Math.floor(minute / 60)) + ':' + minute % 60);
  assert.equal(parseFloat(answer('quantity-08')), 5 * 4 / 2 * 3);
  assert.ok(Math.abs(parseFloat(answer('data-01')) - 13.8 / 1.15) < 1e-10);
  assert.equal(parseFloat(answer('data-02')), (200 * .20 + 800 * .05) / (200 + 800) * 100);
  assert.equal(parseFloat(answer('data-03')), 3 / 10 * 100 - 2 / 8 * 100);
  assert.ok(Math.abs(parseFloat(answer('data-04')) - ((10.2 - 7.5) / 2.25 - 1) * 100) < 1e-10);
  assert.equal(parseFloat(answer('data-05')), (18 * 8 + 12 * 13) / 30);
  assert.equal(parseFloat(answer('data-06')), .8 * 10 + 6 + 9500 / 1000);
  assert.equal(80 * 1.25 * .8, 80);
  assert.equal(answer('data-07'), '持平');
  const [a,b] = answer('data-08').split('/').map(Number);
  assert.equal(a * ((1440 - 1200) + (780 - 600) + (990 - 900)), b * (780 - 600));
});

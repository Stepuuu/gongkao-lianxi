import assert from 'node:assert/strict';
import test from 'node:test';
import { quantRealPlus } from '../data/quant-real-plus.js';
import { statsRealPlus } from '../data/stats-real-plus.js';
import { statsOfficialPlus } from '../data/stats-official-plus.js';

function correctChoice(questions, id) {
  const question = questions.find(q => q.id === id);
  assert.ok(question, id);
  return question.options[question.answer];
}

test('minimum number of third prizes includes distributions with no first prize', () => {
  const thirdPrizeCounts = [];
  for (let first = 0; first <= 100; first++) {
    for (let second = 0; second <= 100 - first; second++) {
      const third = 100 - first - second;
      if (888 * first + 88 * second + 8 * third === 2480) thirdPrizeCounts.push(third);
    }
  }
  assert.equal(correctChoice(quantRealPlus, 'quant-plus-js-2024-a-55'), String(Math.min(...thirdPrizeCounts)));
});

test('unreachable masses use finite stocks and both inclusive endpoints', () => {
  const possible = new Set();
  for (let twos = 0; twos <= 30; twos++) {
    for (let fives = 0; fives <= 8; fives++) possible.add(2 * twos + 5 * fives);
  }
  const missing = Array.from({ length: 99 }, (_, i) => i + 2).filter(mass => !possible.has(mass));
  assert.deepEqual(missing, [3, 97, 99]);
  assert.equal(correctChoice(quantRealPlus, 'quant-plus-zj-2023-a-69'), String(missing.length));
});

test('regional grain increment and national total share the same unit', () => {
  const gains = [5422.5, 7469.1, 4320.2, 5039.3, 10885.0, 3785.6];
  const regionalKg = gains.reduce((sum, gain) => sum + gain, 0) * 10_000;
  const nationalKg = 368 * 10_000 * 1000;
  const percent = (regionalKg / nationalKg * 100).toFixed(1);
  assert.equal(correctChoice(statsRealPlus, 'stats-real-cn-2024-prov-119'), '约' + percent + '%');
});

test('revenue per hundred parcels rounds after the final conversion', () => {
  const yuanPerParcel = 14033.54 / 1750.84;
  assert.equal(correctChoice(statsOfficialPlus, 'stats-official-express-1'), Math.round(100 * yuanPerParcel) + '元');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { countDirectBank, directOrigins } from '../lib/bank-inventory.js';
import { questions } from '../data/catalog.js';
import { topics, topicIdFor } from '../data/topics.js';
test('the clickable module totals reconcile to every directly answerable item exactly once', () => {
  const sections = new Map(topics.map((t) => [t.id, t.section]));
  const rows = countDirectBank(questions, (q) => sections.get(topicIdFor(q)));
  assert.equal(rows.length, 6);
  assert.equal(
    rows.reduce((sum, row) => sum + row.total, 0),
    questions.length,
  );
  for (const row of rows)
    assert.equal(
      row.total,
      directOrigins.reduce((sum, k) => sum + row[k], 0),
    );
  assert.throws(() => countDirectBank([{ id: 'missing' }], () => undefined), /missing/);
});

import { mixedDirectSession } from '../lib/bank-inventory.js';
test('mixed practice includes thin modules and honours filtered pools and learning history', () => {
  const group = (q) => q.section;
  const bank = ['a', 'a', 'b', 'c', 'a', 'b', 'c'].map((section, i) => ({ id: String(i), section }));
  const first = mixedDirectSession(bank, [], group, 3);
  assert.deepEqual(first.map(group), ['a', 'b', 'c']);
  const attempts = first.map((q) => ({ questionId: q.id }));
  const next = mixedDirectSession(bank, attempts, group, 3);
  assert.ok(next.every((q) => !first.includes(q)));
  assert.deepEqual(
    mixedDirectSession(
      bank.filter((q) => q.section === 'b'),
      attempts,
      group,
    ).map((q) => q.id),
    ['5', '2'],
  );
  assert.deepEqual(mixedDirectSession([], [], group), []);
});

test('a paper question with a known source ID is counted once in the inline bank', () => {
  const seen = new Map();
  for (const q of questions) {
    if (q.origin !== 'past') continue;
    // Earlier Jiangsu maths cards encode their paper and number in the local ID.
    const ref =
      q.originalId ??
      (/^js-\d{4}-[abc]-math-\d+$/.test(q.id) ? 'regional-' + q.id.replace('-math-', '-') : null);
    if (!ref) continue;
    assert.ok(!seen.has(ref), q.id + ' repeats ' + seen.get(ref) + ' (' + ref + ')');
    seen.set(ref, q.id);
  }
});

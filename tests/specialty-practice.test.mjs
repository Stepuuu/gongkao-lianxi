import test from 'node:test';
import assert from 'node:assert/strict';
import { specialtyRound } from '../lib/specialty-practice.js';

const topicId = 'work';
const q = (id, extra = {}) => ({ id, topicId, ...extra });
const past = Array.from({ length: 14 }, (_, n) => q('p' + n, { origin: 'past' }));
const sample = q('s', { origin: 'official-sample' });
const exam = q('e', { origin: 'original', practiceLevel: 'exam' });
const basic = q('b');
const licensed = q('l', { origin: 'licensed' });
const bank = [...past, sample, exam, basic, licensed, q('other', { topicId: 'travel', origin: 'past' })];
const attempts = (items) => items.map(({ id }) => ({ questionId: id }));

test('a topic defaults to exam practice, mixes available exam sources and caps the round', () => {
  const round = specialtyRound(bank, [], topicId);
  assert.equal(round.total, 16);
  assert.equal(round.unseen, 16);
  assert.equal(round.items.length, 10);
  assert.ok(round.items.includes(sample));
  assert.ok(round.items.includes(exam));
  assert.equal(new Set(round.items.map((q) => q.id)).size, 10);
  assert.ok(round.items.every((q) => q.topicId === topicId && q !== basic && q !== licensed));
});

test('a partial final round only contains the remaining questions, then reviews oldest first', () => {
  const first = specialtyRound(bank, [], topicId);
  const second = specialtyRound(bank, attempts(first.items), topicId);
  assert.equal(second.items.length, 6);
  assert.ok(second.items.every((q) => !first.items.includes(q)));
  const review = specialtyRound(bank, attempts([...first.items, ...second.items]), topicId);
  assert.equal(review.unseen, 0);
  assert.deepEqual(review.items, first.items);
});

test('a scarce topic never duplicates or falls back to another source', () => {
  assert.deepEqual(specialtyRound([sample, basic], [], topicId).items, [sample]);
  assert.deepEqual(specialtyRound([basic, licensed], [], topicId).items, []);
  assert.deepEqual(specialtyRound(bank, [], topicId + '~basic').items, [basic]);
  assert.deepEqual(specialtyRound(bank, [], topicId + '~licensed').items, [licensed]);
});

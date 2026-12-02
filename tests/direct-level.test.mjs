import test from 'node:test';
import assert from 'node:assert/strict';
import { questions } from '../data/catalog.js';
import { isExamQuestion } from '../lib/bank-inventory.js';
import { topics, topicIdFor } from '../data/topics.js';

const elements = new Map();
function element(selector) {
  if (!elements.has(selector)) elements.set(selector, { querySelector: element });
  return elements.get(selector);
}
globalThis.document = { getElementById: element };
globalThis.localStorage = { getItem: () => null };
const { directSet, directSession, directPage } = await import('../ui/direct-bank.js');

test('the default direct bank and drill use the exam scope and distinguish evidence from source titles', () => {
  assert.ok(isExamQuestion({ origin: 'past' }));
  assert.ok(isExamQuestion({ origin: 'official-sample' }));
  assert.ok(isExamQuestion({ origin: 'original', practiceLevel: 'exam' }));
  assert.ok(!isExamQuestion({ origin: 'original', sourceTitle: '官方统计公报', difficulty: '进阶' }));
  assert.ok(!isExamQuestion({ origin: 'licensed' }));
  const exam = directSet();
  assert.deepEqual(new Set(exam), new Set(questions.filter(isExamQuestion)));
  const group = directSession('', []);
  assert.equal(group.length, 10);
  assert.ok(group.every(isExamQuestion));
  assert.ok(new Set(group.map((q) => q.origin)).size > 1);
  assert.ok(directSession('', group.map((q) => ({ questionId: q.id }))).every((q) => !group.includes(q)));
  directPage('');
  assert.match(element('main').innerHTML, /value="exam" selected/);
  assert.match(element('main').innerHTML, /href="#drill\/direct\/all~~~exam"/);
});

test('old source, section, topic and all links retain their question sets', () => {
  assert.deepEqual(new Set(directSet('all')), new Set(questions));
  const topic = topics.find((t) => questions.some((q) => q.origin === 'past' && topicIdFor(q) === t.id));
  for (const origin of ['all', 'past']) {
    const key = [origin, topic.section, topic.id].join('~');
    const expected = questions.filter(
      (q) => topicIdFor(q) === topic.id && (origin === 'all' || q.origin === origin),
    );
    assert.deepEqual(new Set(directSet(key)), new Set(expected));
    assert.deepEqual(new Set(directSet(key + '~exam')), new Set(expected.filter(isExamQuestion)));
  }
  directPage('all');
  assert.match(element('main').innerHTML, /value="all" selected>全部题目/);
  assert.match(element('main').innerHTML, /href="#drill\/direct\/all"/);
});

test('the three scopes partition the bank and inventory links preserve the selected scope', () => {
  const exam = directSet('all~~~exam');
  const basic = directSet('all~~~basic');
  const licensed = directSet('all~~~licensed');
  assert.equal(exam.length + basic.length + licensed.length, questions.length);
  assert.equal(new Set([...exam, ...basic, ...licensed]).size, questions.length);
  assert.ok(basic.every((q) => !isExamQuestion(q) && q.origin !== 'licensed'));
  assert.ok(licensed.every((q) => !isExamQuestion(q) && q.origin === 'licensed'));
  directPage('all~~~basic');
  const links = [...element('main').innerHTML.matchAll(/href="#direct\/([^"]+)">(\d+)<\/a>/gu)];
  assert.ok(links.length);
  for (const [, encoded, count] of links) {
    const key = decodeURIComponent(encoded);
    assert.equal(key.split('~')[3], 'basic');
    assert.equal(directSet(key).length, Number(count));
  }
});

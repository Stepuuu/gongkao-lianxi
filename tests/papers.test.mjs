import assert from 'node:assert/strict';
import test from 'node:test';
import { createState, dayKey, exportBackup, getMistakes, parseBackup } from '../lib/planner.js';
import {
  sections,
  originOf,
  poolsFor,
  startPaper,
  validatePapers,
  setChoice,
  finishPaper,
  paperScore,
  duration,
} from '../lib/papers.js';

const start = new Date(2026, 10, 26, 23, 58).getTime();
const ended = start + 186_500;
const day = dayKey(new Date(ended));
const bank = sections.flatMap((section, i) =>
  Array.from({ length: 5 }, (_, k) => ({
    id: `s${i}q${k}`,
    methodId: `m${i}`,
    section,
    stem: '问题 ' + k,
    options: ['一', '二', '三', '四'],
    answer: k % 4,
    explanation: '解释 ' + k,
    origin: ['past', 'official-sample', undefined, 'original', 'past'][k],
  })),
);
const classify = (q) => q.section;
const pools = poolsFor(bank, classify);
const counts = Object.fromEntries(sections.map((s) => [s, 3]));
const open = (state, id = 'paper-1') =>
  startPaper(state, pools, counts, { id, now: start, random: () => 0.8 });

test('six independent section pools respect current catalog, source type, and stable unique IDs', () => {
  for (const [origin, size] of [
    ['all', 5],
    ['original', 2],
    ['past', 2],
    ['official-sample', 1],
  ]) {
    const grouped = poolsFor([...bank, ...bank], classify, origin);
    assert.equal(grouped.size, 6);
    assert.ok([...grouped.values()].every((items) => items.length === size));
    if (origin !== 'all') assert.ok([...grouped.values()].flat().every((q) => originOf(q) === origin));
  }
  const state = createState();
  const plan = Object.fromEntries(sections.map((s, i) => [s, i]));
  const p = startPaper(state, pools, plan, { id: 'a', now: start, random: () => 0.95 });
  assert.equal(p.items.length, 15);
  assert.equal(new Set(p.items).size, 15);
  for (const [s, n] of Object.entries(plan))
    assert.equal(p.items.filter((i) => state.papers.questions[i].section === s).length, n);
  assert.notEqual(state.papers.questions[p.items[0]].id, pools.get(sections[1])[0].id);
  assert.equal(bank[0].id, 's0q0');
});

test('invalid quantities and an already-open paper cannot partially change the saved history', () => {
  for (const n of [-1, 1.1, '2', 6, NaN, Infinity, 0]) {
    const s = createState();
    assert.throws(() => startPaper(s, pools, { [sections[5]]: n }, { id: 'a', now: start }));
    assert.equal(s.papers, undefined);
  }
  const s = createState();
  open(s);
  const before = exportBackup(s);
  assert.throws(() => open(s, 'concurrent'));
  assert.equal(exportBackup(s), before);
});

test('refresh restores choices, cursor and elapsed wall time; marking once records revisions, wrong and blank answers', () => {
  const s = createState();
  const p = open(s);
  const q = s.papers.questions[p.items[0]],
    q1 = s.papers.questions[p.items[1]];
  setChoice(s.papers, p, 0, (q.answer + 1) % 4);
  setChoice(s.papers, p, 0, q.answer);
  setChoice(s.papers, p, 1, (q1.answer + 1) % 4);
  setChoice(s.papers, p, 2, 1);
  setChoice(s.papers, p, 2, null);
  p.cursor = 2;
  const restored = parseBackup(exportBackup(s));
  validatePapers(restored.papers);
  const p2 = restored.papers.exams[0];
  assert.equal(p2.cursor, 2);
  assert.equal(duration(p2, ended), '00:03:06');
  assert.equal(duration(p2, start - 1), '00:00:00');
  assert.equal(dayKey(new Date(start)) === day, false);
  assert.throws(() => finishPaper(restored, p2.id, ended, '2026-02-30'));
  assert.equal(restored.attempts.length, 0);
  assert.equal(finishPaper(restored, p2.id, ended, day), true);
  assert.deepEqual(paperScore(restored.papers, p2), { correct: 1, total: 18, wrong: 1, blank: 16 });
  assert.equal(duration(p2, ended + 65_000), '00:03:06');
  const submitted = exportBackup(restored);
  assert.equal(finishPaper(restored, p2.id, ended + 20_000, day), false);
  setChoice(restored.papers, p2, 0, 3);
  assert.equal(exportBackup(restored), submitted);
  assert.equal(restored.attempts.length, 18);
  assert.equal(getMistakes(restored).length, 17);
  assert.equal(restored.attempts[2].choice, '未作答');
  assert.ok(restored.attempts.every((a) => a.day === day && a.paperId === p2.id));
  assert.deepEqual(parseBackup(submitted), restored);
});

test('saved snapshots are shared across papers and preserve earlier versions after a bank correction', () => {
  const s = createState();
  const p = open(s);
  finishPaper(s, p.id, ended, day);
  const p2 = open(s, 'paper-2');
  assert.deepEqual(p.items, p2.items);
  assert.equal(s.papers.questions.length, 18);
  finishPaper(s, p2.id, ended, day);
  const q = s.papers.questions[p.items[0]];
  const revised = bank.map((item) =>
    item.id === q.id ? { ...item, explanation: '更新的解析' } : item,
  );
  const p3 = startPaper(s, poolsFor(revised, classify), counts, {
    id: 'paper-3',
    now: ended,
    random: () => 0.8,
  });
  assert.equal(s.papers.questions.length, 19);
  assert.notEqual(p.items[0], p3.items[0]);
  assert.equal(s.papers.questions[p3.items[0]].explanation, '更新的解析');
  assert.notEqual(q.explanation, '更新的解析');
});

test('missing optional extension is compatible; corrupt backup references, choices, times and snapshots are rejected', () => {
  validatePapers(undefined);
  const state = createState();
  open(state);
  for (const breakPaper of [
    (s) => s.exams.push({ ...s.exams[0], id: 'another-active' }),
    (s) => (s.exams[0].items[0] = s.exams[0].items[1]),
    (s) => (s.exams[0].items[0] = 9000),
    (s) => (s.exams[0].choices[0] = -1),
    (s) => (s.exams[0].cursor = s.exams[0].items.length),
    (s) => (s.exams[0].finishedAt = start - 1),
    (s) => (s.questions[0].answer = s.questions[0].options.length),
    (s) => (s.questions[0].origin = '__proto__'),
  ]) {
    const broken = structuredClone(state.papers);
    breakPaper(broken);
    assert.throws(() => validatePapers(broken));
    assert.throws(() => parseBackup(JSON.stringify({ ...state, papers: broken })));
  }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { extraEssays, extraQuestions } from '../data/extension/index.js';
import { methods } from '../data/methods.js';
import { questions as baseQuestions } from '../data/xingce.js';
import { essays as baseEssays } from '../data/shenlun.js';
import { countWords, gradeEssay } from '../lib/grader.js';

const objectivePacks = ['single', 'multi', 'idiom', 'order', 'reading', 'logic', 'analogy', 'math', 'stats', 'civics'];
const essayPacks = ['summary', 'analysis', 'measures', 'document', 'argument'];

function expectedIds(packs, count) {
  return packs.flatMap(pack => Array.from({ length: count }, (_, index) =>
    `x-${pack}-${String(index + 1).padStart(2, '0')}`));
}

function assertUnique(values) {
  const seen = new Set();
  for (const value of values) {
    assert.ok(!seen.has(value), `Duplicate: ${value}`);
    seen.add(value);
  }
}

test('all 15 packs preserve their published IDs and have distinct content', () => {
  assert.deepEqual(extraQuestions.map(q => q.id).sort(), expectedIds(objectivePacks, 14).sort());
  assert.deepEqual(extraEssays.map(q => q.id).sort(), expectedIds(essayPacks, 4).sort());
  const questions = [...baseQuestions, ...extraQuestions];
  const essays = [...baseEssays, ...extraEssays];
  assertUnique([...questions, ...essays].map(item => item.id));
  assertUnique(questions.map(q => q.stem.replace(/\s+/gu, '')));
  assertUnique(essays.map(q => q.title));
  assertUnique(essays.flatMap(q => q.materials.map(text => text.replace(/\s+/gu, ''))));
});

test('every objective exercise fits a method card and has four distinct options', () => {
  const methodIds = methods.map(method => method.id).sort();
  assert.deepEqual([...new Set(extraQuestions.map(q => q.methodId))].sort(), methodIds);
  for (const q of extraQuestions) {
    assert.ok(['基础', '进阶'].includes(q.difficulty), q.id);
    assert.ok(q.stem.trim() && q.explanation.trim(), q.id);
    assert.equal(q.options.length, 4, q.id);
    assert.ok(q.options.every(option => option.trim()), q.id);
    assertUnique(q.options.map(option => option.trim()));
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, q.id);
  }
});

test('every ordering option uses each supplied sentence label exactly once', () => {
  for (const q of extraQuestions.filter(q => q.methodId === 'sentence-order')) {
    const labels = [...q.stem.matchAll(/^([①-⑩])/gmu)].map(match => match[1]).sort();
    assert.ok(labels.length >= 4, q.id);
    assertUnique(labels);
    for (const option of q.options) assert.deepEqual([...option].sort(), labels, q.id);
  }
});

test('the reviewed quantitative answers remain attached to the correct options', () => {
  const keys = {
    math: ['16小时', '40分钟', '15千克', '9种', '14根', '73元', '4/15', '11间', '10.4米', '10分钟', '19时', '11枚', '80分钟', '3次'],
    stats: ['1050万吨', '15.0%', '5个百分点', '20.0%', '增加2%', '10%', '丙片区', '5%', '24%', '0.5千瓦时', '20%', '满3天不足5天', '9.5%', '6人次']
  };
  for (const [pack, answers] of Object.entries(keys)) {
    const ids = expectedIds([pack], answers.length);
    for (const [index, id] of ids.entries()) {
      const q = extraQuestions.find(item => item.id === id);
      assert.equal(q.options[q.answer], answers[index], id);
    }
  }
});

test('all five essay types have complete rubrics, solvable references, and a zero-scoring blank', () => {
  const types = [...new Set(baseEssays.map(e => e.type))];
  for (const type of types) assert.equal(extraEssays.filter(e => e.type === type).length, 4, type);
  for (const e of extraEssays) {
    assert.ok(e.title.trim() && e.prompt.trim() && e.materials.every(text => text.trim()), e.id);
    assert.equal(e.rubric.length, 4, e.id);
    const reference = gradeEssay(e, e.reference);
    const blank = gradeEssay(e, '');
    assert.equal(reference.score, e.maxScore, e.id);
    assert.equal(blank.score, 0, e.id);
    assert.equal(reference.copied, false, e.id);
    assert.ok(countWords(e.reference) >= e.minWords && countWords(e.reference) <= e.maxWords, e.id);
    for (const [index, rule] of e.rubric.entries()) {
      assert.ok(Number.isInteger(rule.material) && e.materials[rule.material - 1]?.trim(), e.id);
      assert.ok(rule.label.trim() && rule.anchor.trim() && rule.rewrite.trim(), e.id);
      assert.equal(rule.groups.length, 3, e.id);
      assert.ok(rule.groups.every(group => group.length && group.every(word => word.trim())), e.id);
      const point = reference.points[index];
      assert.equal(point.earned, point.max, e.id);
      assert.ok(point.evidence && e.reference.includes(point.evidence), e.id);
      assert.equal(point.source, `材料${rule.material}：${rule.anchor}`, e.id);
      assert.ok(blank.points[index].feedback.includes(rule.rewrite), e.id);
    }
  }
});

test('copying the supplied materials triggers the local grader on each essay', () => {
  for (const e of extraEssays) {
    const copied = gradeEssay(e, e.materials.join('\n'));
    assert.ok(copied.copied && copied.score < e.maxScore, e.id);
  }
});

test('describing a completed follow-up does not earn credit for a lack of follow-up', () => {
  const task = extraEssays.find(e => e.id === 'x-summary-02');
  const completedWork = '值班员群发后逐户确认收悉，向漏接户电话补告。';
  assert.equal(gradeEssay(task, completedWork).points[3].earned, 0);
});

test('the reply about market unloading distinguishes a time limit from a minimum stay', () => {
  const task = extraEssays.find(e => e.id === 'x-document-02');
  const loadingPoint = duration =>
    gradeEssay(task, '请报摊位号，' + duration + '，随后离场。').points[2];
  const maximum = loadingPoint('最多停留15分钟');
  const minimum = loadingPoint('至少停留15分钟');
  assert.equal(maximum.earned, maximum.max);
  assert.ok(minimum.earned < minimum.max);
});

test('reversing the two weeks fails the corresponding rate comparison', () => {
  const task = extraEssays.find(e => e.id === 'x-analysis-02');
  const attendance = gradeEssay(task, '已登记队伍的到场率由90%降至70%。');
  const utilization = gradeEssay(task, '全部开放时段的场地利用率由45%升至70%。');
  assert.equal(attendance.points[0].earned, 0);
  assert.equal(utilization.points[1].earned, 0);
});

test('every civics and general knowledge exercise names its source and links to it', () => {
  const civics = extraQuestions.filter(q => q.id.startsWith('x-civics-'));
  for (const q of civics) {
    assert.ok(q.sourceTitle.trim(), q.id);
    assert.equal(new URL(q.sourceUrl).protocol, 'https:', q.id);
  }
});

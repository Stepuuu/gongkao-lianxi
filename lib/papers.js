import { copyOriginalMedia, validOriginalMedia } from './original-media.js';
export const sections = ['言语理解', '判断推理', '数量关系', '资料分析', '常识判断', '政治理论'];
export const origins = {
  all: '全部题源',
  past: '历年真题',
  'official-sample': '官方例题',
  original: '原创练习',
  licensed: '开放数据集（含练习题）',
};
const assert = (value, message) => {
  if (!value) throw new Error(message);
};
const validTime = (value) => Number.isSafeInteger(value) && value >= 0 && value <= 8.64e15;
const nonempty = (value) => typeof value === 'string' && value.trim().length > 0;
const safeId = (value) =>
  nonempty(value) &&
  value === value.trim() &&
  !['__proto__', 'prototype', 'constructor'].includes(value);
const inRange = (value, length) => Number.isSafeInteger(value) && value >= 0 && value < length;
export const originOf = (question) =>
  question.origin === 'past' || question.origin === 'official-sample' || question.origin === 'licensed'
    ? question.origin
    : 'original';

export function poolsFor(questions, sectionOf, origin = 'all') {
  assert(Object.hasOwn(origins, origin), '未知的题源');
  const groups = new Map(sections.map((section) => [section, []]));
  const seen = new Set();
  for (const q of questions) {
    if (seen.has(q.id) || (origin !== 'all' && originOf(q) !== origin)) continue;
    const label = sectionOf(q);
    const pool = groups.get(label === '言语理解与表达' ? '言语理解' : label);
    if (!pool) continue;
    pool.push(q);
    seen.add(q.id);
  }
  return groups;
}

function questionSnapshot(q, section) {
  return {
    id: q.id,
    methodId: q.methodId,
    section,
    origin: originOf(q),
    adapted: q.adapted === true,
    ...(q.practiceLevel === 'exam' ? { practiceLevel: 'exam' } : {}),
    ...(q.originalMedia ? { originalMedia: copyOriginalMedia(q.originalMedia) } : {}),
    ...(q.questionNo ? { questionNo: q.questionNo } : {}),
    ...(q.topicId ? { topicId: q.topicId } : {}),
    stem: q.stem,
    options: [...q.options],
    answer: q.answer,
    explanation: q.explanation,
    sourceUrl: q.sourceUrl || '',
    sourceTitle: q.sourceTitle || '',
    ...(q.optionNote ? { optionNote: q.optionNote } : {}),
    ...(q.keyUrl ? { keyUrl: q.keyUrl, keyTitle: q.keyTitle || '' } : {}),
  };
}

function checkQuestion(q) {
  assert(
    q &&
      safeId(q.id) &&
      safeId(q.methodId) &&
      sections.includes(q.section) &&
      Object.hasOwn(origins, q.origin) &&
      q.origin !== 'all' &&
      (q.adapted === undefined || typeof q.adapted === 'boolean') &&
      nonempty(q.stem) &&
      Array.isArray(q.options) &&
      q.options.length >= 2 &&
      q.options.every(nonempty) &&
      inRange(q.answer, q.options.length) &&
      nonempty(q.explanation) &&
      (q.originalMedia === undefined || validOriginalMedia(q.originalMedia)) &&
      (q.optionNote === undefined || typeof q.optionNote === 'string') &&
      (q.keyUrl === undefined || typeof q.keyUrl === 'string') &&
      (q.keyTitle === undefined || typeof q.keyTitle === 'string') &&
      typeof q.sourceUrl === 'string' &&
      typeof q.sourceTitle === 'string',
    '套卷试题数据有误',
  );
}

// Save each question version once, so past papers remain readable if the catalog changes.
export function validatePapers(store) {
  if (store === undefined) return;
  assert(store && Array.isArray(store.questions) && Array.isArray(store.exams), '套卷记录格式有误');
  store.questions.forEach(checkQuestion);
  const ids = new Set();
  let active = 0;
  for (const p of store.exams) {
    assert(
      p &&
        safeId(p.id) &&
        !ids.has(p.id) &&
        validTime(p.startedAt) &&
        (p.finishedAt === null || (validTime(p.finishedAt) && p.finishedAt >= p.startedAt)) &&
        Array.isArray(p.items) &&
        p.items.length > 0 &&
        inRange(p.cursor, p.items.length) &&
        Array.isArray(p.choices) &&
        p.choices.length === p.items.length,
      '套卷作答记录有误',
    );
    const seen = new Set();
    p.items.forEach((key, index) => {
      assert(inRange(key, store.questions.length), '套卷包含无效的试题');
      const q = store.questions[key];
      assert(
        !seen.has(q.id) && (p.choices[index] === null || inRange(p.choices[index], q.options.length)),
        '套卷试题重复或选项有误',
      );
      seen.add(q.id);
    });
    ids.add(p.id);
    if (p.finishedAt === null) active++;
  }
  assert(active <= 1, '备份包含多份未交的试卷');
}

export function startPaper(state, pools, counts, { id, now = Date.now(), random = Math.random }) {
  const store = state.papers ?? { questions: [], exams: [] };
  assert(
    store.exams.every((p) => p.finishedAt !== null),
    '请先完成当前试卷',
  );
  assert(validTime(now) && safeId(id) && !store.exams.some((p) => p.id === id), '套卷编号或时间有误');
  const picked = [];
  for (const section of sections) {
    const pool = [...pools.get(section)];
    const count = counts[section] ?? 0;
    assert(
      Number.isSafeInteger(count) && count >= 0 && count <= pool.length,
      section + '题量须为 0 至 ' + pool.length + ' 的整数',
    );
    for (let i = 0; i < count; i++) {
      const pos = i + Math.floor(random() * (pool.length - i));
      [pool[i], pool[pos]] = [pool[pos], pool[i]];
      picked.push(questionSnapshot(pool[i], section));
    }
  }
  assert(picked.length, '请至少选择一道题');
  picked.forEach(checkQuestion);
  assert(new Set(picked.map((q) => q.id)).size === picked.length, '组卷题库包含重复试题');
  const index = new Map(store.questions.map((q, i) => [JSON.stringify(q), i]));
  const items = picked.map((q) => {
    const key = JSON.stringify(q);
    if (!index.has(key)) {
      index.set(key, store.questions.length);
      store.questions.push(q);
    }
    return index.get(key);
  });
  const paper = {
    id,
    startedAt: now,
    finishedAt: null,
    cursor: 0,
    items,
    choices: items.map(() => null),
  };
  store.exams.push(paper);
  state.papers = store;
  return paper;
}

export function setChoice(store, paper, position, choice) {
  if (paper.finishedAt !== null) return;
  assert(inRange(position, paper.items.length), '题号有误');
  const q = store.questions[paper.items[position]];
  assert(choice === null || inRange(choice, q.options.length), '选项有误');
  paper.choices[position] = choice;
}

export function paperScore(store, paper) {
  const total = paper.items.length;
  let correct = 0,
    blank = 0;
  paper.items.forEach((key, i) => {
    if (paper.choices[i] === null) blank++;
    else if (paper.choices[i] === store.questions[key].answer) correct++;
  });
  return { correct, total, blank, wrong: total - correct - blank };
}

export function finishPaper(state, id, now, day) {
  const store = state.papers;
  const paper = store?.exams.find((p) => p.id === id);
  assert(paper, '没有找到这份试卷');
  if (paper.finishedAt !== null) return false;
  const parsedDay =
    typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) ? Date.parse(day + 'T00:00:00Z') : NaN;
  assert(
    validTime(now) &&
      Number.isFinite(parsedDay) &&
      new Date(parsedDay).toISOString().slice(0, 10) === day,
    '交卷日期有误',
  );
  const entries = paper.items.map((key, i) => {
    const q = store.questions[key];
    return {
      day,
      questionId: q.id,
      methodId: q.methodId,
      choice: paper.choices[i] ?? '未作答',
      correct: paper.choices[i] === q.answer,
      paperId: paper.id,
    };
  });
  state.attempts.push(...entries);
  paper.finishedAt = Math.max(now, paper.startedAt);
  return true;
}

export function duration(paper, now = Date.now()) {
  const seconds = Math.floor(Math.max(0, (paper.finishedAt ?? now) - paper.startedAt) / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((v) => String(v).padStart(2, '0'))
    .join(':');
}

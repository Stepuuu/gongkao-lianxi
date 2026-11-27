import { coverDailyPlan } from './daily-coverage.js';
import { validatePapers } from './papers.js';
import { methods as methodCatalog } from '../data/methods.js';

export const STORAGE_KEY = 'gongkao-lianxi.v1';
const priorities = ['logic-fill', 'idiom', 'sentence-order'];
const supportedMethods = new Set(methodCatalog.map((method) => method.id));
const dayMs = 86_400_000;
const snapshots = new WeakMap();
const reserved = new Set(['__proto__', 'constructor', 'prototype']);
const kinds = new Set(['review', 'transfer', 'weak', 'priority', 'breadth', 'refresh']);

export function createState() {
  return { version: 1, plans: {}, attempts: [], essayAttempts: [], drafts: {} };
}

export function getFocus(state) {
  if (!Array.isArray(state.focusMethods)) return [...priorities];
  return [...new Set(state.focusMethods.filter((methodId) => supportedMethods.has(methodId)))].slice(
    0,
    3,
  );
}

export function dayKey(date = new Date()) {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) throw new Error('日期无效');
  return [String(date.getFullYear()).padStart(4, '0'), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
}

function validDay(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const time = Date.parse(day + 'T00:00:00Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === day;
}

function addDays(day, count) {
  return new Date(Date.parse(day + 'T00:00:00Z') + count * dayMs).toISOString().slice(0, 10);
}

function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function id(value) {
  return typeof value === 'string' && value.length > 0 && value === value.trim() && !reserved.has(value);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function checkAttempt(entry) {
  if (object(entry) && entry.planDay !== undefined) assert(validDay(entry.planDay), '练习计划日期有误');
  assert(
    object(entry) &&
      id(entry.questionId) &&
      id(entry.methodId) &&
      validDay(entry.day) &&
      typeof entry.correct === 'boolean' &&
      ((Number.isSafeInteger(entry.choice) && entry.choice >= 0) || id(entry.choice)),
    '答题记录格式有误',
  );
}

function checkEssay(entry) {
  assert(
    object(entry) &&
      id(entry.essayId) &&
      validDay(entry.day) &&
      typeof entry.text === 'string' &&
      entry.text.trim().length > 0,
    '申论记录格式有误',
  );
  const { score, maxScore } = entry;
  if (score == null && maxScore == null) return;
  assert(
    Number.isFinite(score) &&
      Number.isFinite(maxScore) &&
      maxScore > 0 &&
      score >= 0 &&
      score <= maxScore,
    '申论评分范围有误',
  );
}

export function recordAttempt(state, entry) {
  checkAttempt(entry);
  const record = { ...entry };
  state.attempts.push(record);
  return record;
}

export function recordEssay(state, entry) {
  checkEssay(entry);
  const record = { ...entry };
  state.essayAttempts.push(record);
  return record;
}

// Count one outcome per question on a calendar day. A correction after seeing
// the explanation cannot erase the original miss or count as a spaced review.
function outcomes(attempts) {
  const days = new Map();
  for (const attempt of attempts) {
    if (!days.has(attempt.day)) days.set(attempt.day, new Map());
    const entries = days.get(attempt.day);
    const previous = entries.get(attempt.questionId);
    if (!previous || !attempt.correct) entries.set(attempt.questionId, attempt);
  }
  return [...days.keys()].sort().flatMap((day) => [...days.get(day).values()]);
}

function mistakesFrom(history) {
  const active = new Map();
  for (const { day, questionId, methodId, correct } of history) {
    const miss = active.get(questionId);
    if (!correct) {
      active.set(questionId, {
        questionId,
        methodId,
        stage: 0,
        wrong: (miss?.wrong || 0) + 1,
        lastWrongDay: day,
        lastDay: day,
        nextDue: addDays(day, 1),
      });
    } else if (miss && day >= miss.nextDue) {
      miss.stage++;
      miss.lastDay = day;
      if (miss.stage === 3) active.delete(questionId);
      else miss.nextDue = addDays(day, miss.stage === 1 ? 3 : 7);
    }
  }
  return [...active.values()].sort(
    (a, b) =>
      a.nextDue.localeCompare(b.nextDue) ||
      b.wrong - a.wrong ||
      a.questionId.localeCompare(b.questionId),
  );
}

export function getMistakes(state) {
  return mistakesFrom(outcomes(state.attempts));
}

function weaknessesFrom(history, methods, focus) {
  const priority = new Map(focus.map((methodId, index) => [methodId, index]));
  const groups = new Map(methods.map((method) => [typeof method === 'string' ? method : method.id, []]));
  for (const entry of history) {
    if (!groups.has(entry.methodId)) groups.set(entry.methodId, []);
    groups.get(entry.methodId).push(entry);
  }
  const result = [];
  for (const [methodId, entries] of groups) {
    const attempts = entries.length;
    const wrong = entries.filter((entry) => !entry.correct).length;
    const recent = entries.slice(-12);
    const recentWrong = recent.filter((entry) => !entry.correct).length;
    result.push({
      methodId,
      attempts,
      wrong,
      accuracy: attempts ? (attempts - wrong) / attempts : null,
      recentAttempts: recent.length,
      recentWrong,
      lastDay: entries.at(-1)?.day || null,
      // A small prior stops a single miss from dominating a repeated pattern.
      weakness: (recentWrong + 1) / (recent.length + 3),
    });
  }
  return result.sort(
    (a, b) =>
      Number(b.recentWrong > 0) - Number(a.recentWrong > 0) ||
      b.weakness - a.weakness ||
      (priority.get(a.methodId) ?? focus.length) - (priority.get(b.methodId) ?? focus.length) ||
      a.methodId.localeCompare(b.methodId),
  );
}

export function getWeaknesses(state, methods = []) {
  return weaknessesFrom(outcomes(state.attempts), methods, getFocus(state));
}

function rank(day, itemId) {
  let hash = 2166136261;
  for (const ch of day + '/' + itemId) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  return hash >>> 0;
}

function latest(map, key, day) {
  if ((map.get(key) || '') < day) map.set(key, day);
}

function scheduleEssay(state, day, essays) {
  const seen = new Map();
  for (const plan of Object.values(state.plans)) {
    if (plan.day < day && plan.essayId) latest(seen, plan.essayId, plan.day);
  }
  for (const entry of state.essayAttempts) {
    if (entry.day <= day) latest(seen, entry.essayId, entry.day);
  }
  return (
    [...essays].sort(
      (a, b) =>
        (seen.get(a.id) || '').localeCompare(seen.get(b.id) || '') ||
        rank(day, a.id) - rank(day, b.id) ||
        a.id.localeCompare(b.id),
    )[0]?.id || null
  );
}

export function ensurePlan(state, day, questions, essays) {
  assert(validDay(day), '计划日期无效');
  if (Object.hasOwn(state.plans, day)) return coverDailyPlan(state.plans[day], state, questions);
  const bank = new Map(questions.map((q) => [q.id, q]));
  const methods = [...new Set(questions.map((q) => q.methodId))];
  const focus = getFocus(state);
  const history = outcomes(state.attempts.filter((entry) => entry.day <= day));
  const mistakes = mistakesFrom(history);
  const activeIds = new Set(mistakes.map((miss) => miss.questionId));
  const attempted = new Set(history.map((entry) => entry.questionId));
  const seen = new Map();
  const recentMethods = new Map();
  const lastWeek = addDays(day, -7);
  const previousPlans = Object.values(state.plans).filter((plan) => plan.day < day);
  for (const plan of previousPlans) {
    for (const item of plan.items) {
      latest(seen, item.id, plan.day);
      if (plan.day >= lastWeek && bank.has(item.id)) {
        const methodId = bank.get(item.id).methodId;
        recentMethods.set(methodId, (recentMethods.get(methodId) || 0) + 1);
      }
    }
  }
  for (const entry of history) latest(seen, entry.questionId, entry.day);

  const items = [];
  const selected = new Set();
  const methodCounts = new Map();
  function add(question, kind, reason) {
    if (!question || items.length >= 8 || selected.has(question.id)) return false;
    items.push({ id: question.id, kind, reason });
    selected.add(question.id);
    methodCounts.set(question.methodId, (methodCounts.get(question.methodId) || 0) + 1);
    return true;
  }

  function pick(methodId, onlyNew = false) {
    const eligible = questions.filter(
      (q) =>
        !selected.has(q.id) &&
        !activeIds.has(q.id) &&
        (!methodId || q.methodId === methodId) &&
        (!onlyNew || !attempted.has(q.id)),
    );
    return eligible.sort(
      (a, b) =>
        Number(attempted.has(a.id)) - Number(attempted.has(b.id)) ||
        Number(seen.has(a.id)) - Number(seen.has(b.id)) ||
        (methodCounts.get(a.methodId) || 0) - (methodCounts.get(b.methodId) || 0) ||
        (seen.get(a.id) || '').localeCompare(seen.get(b.id) || '') ||
        (recentMethods.get(a.methodId) || 0) - (recentMethods.get(b.methodId) || 0) ||
        rank(day, a.id) - rank(day, b.id) ||
        a.id.localeCompare(b.id),
    )[0];
  }

  const due = mistakes.filter((miss) => miss.nextDue <= day && bank.has(miss.questionId));
  function review(miss) {
    add(
      bank.get(miss.questionId),
      'review',
      '到期复习，上次做错在 ' + miss.lastWrongDay + '，已完成 ' + miss.stage + '/3 次间隔巩固。',
    );
  }
  for (const miss of due.slice(0, 3)) review(miss);

  const recentMisses = [...mistakes].sort((a, b) => b.lastWrongDay.localeCompare(a.lastWrongDay));
  const transferMethods = [...new Set(recentMisses.map((miss) => miss.methodId))];
  function transfer(method) {
    return add(pick(method, true), 'transfer', '同法迁移，用一道未作答的题检验上次错题的方法。');
  }
  const firstTransfer = transferMethods.find(transfer);
  const reason = Object.hasOwn(state, 'focusMethods')
    ? '自选重点，练习你指定的方法。'
    : '默认重点，巩固言语理解与表达。';
  for (const method of focus) {
    if (!methodCounts.has(method)) add(pick(method), 'priority', reason);
  }
  // Leave a place for ordinary rotation even when reviews and focus compete.
  if (firstTransfer && items.length < 7) {
    transferMethods.some((method) => method !== firstTransfer && transfer(method));
  }
  const weak = weaknessesFrom(history, methods, focus).filter((row) => row.recentWrong > 0);
  let weakSlots = 0;
  for (const row of weak) {
    if (items.length >= 7) break;
    if ((methodCounts.get(row.methodId) || 0) >= 2) continue;
    const reason =
      '薄弱方法，最近 ' + row.recentAttempts + ' 次独立作答中有 ' + row.recentWrong + ' 次做错。';
    if (add(pick(row.methodId), 'weak', reason)) weakSlots++;
    if (weakSlots === 2) break;
  }

  while (items.length < 8) {
    const next = pick();
    if (!next) break;
    if (attempted.has(next.id)) add(next, 'refresh', '轮换巩固，重温此前练过的方法。');
    else add(next, 'breadth', '题型轮换，补充不同方法的练习。');
  }
  // A small bank can run out of fresh questions before the review quota.
  for (const miss of due.slice(3)) review(miss);

  const plan = { day, items, essayId: scheduleEssay(state, day, essays) };
  coverDailyPlan(plan, state, questions);
  state.plans[day] = plan;
  return plan;
}

function checkState(state) {
  assert(object(state) && state.version === 1, '不支持此备份版本，当前支持版本 1');
  assert(
    object(state.plans) &&
      object(state.drafts) &&
      Array.isArray(state.attempts) &&
      Array.isArray(state.essayAttempts),
    '备份缺少计划、作答记录或草稿',
  );
  if (state.sourceDrills !== undefined)
    assert(
      Array.isArray(state.sourceDrills) &&
        state.sourceDrills.every(
          (x) =>
            object(x) &&
            id(x.id) &&
            validDay(x.day) &&
            Number.isInteger(x.choice) &&
            x.choice >= 0 &&
            x.choice < 4 &&
            Number.isSafeInteger(x.ms) &&
            x.ms >= 0,
        ),
      '对卷练习记录格式有误',
    );
  if (state.papers !== undefined) validatePapers(state.papers);
  for (const [day, plan] of Object.entries(state.plans)) {
    assert(
      validDay(day) &&
        object(plan) &&
        plan.day === day &&
        Array.isArray(plan.items) &&
        plan.items.length <= (plan.coverageVersion === 1 ? 14 : 8) &&
        (plan.essayId === null || id(plan.essayId)),
      '每日计划格式有误',
    );
    const ids = new Set();
    for (const item of plan.items) {
      assert(
        object(item) &&
          id(item.id) &&
          !ids.has(item.id) &&
          typeof item.reason === 'string' &&
          (item.kind === undefined || kinds.has(item.kind)),
        '每日计划题目格式有误',
      );
      ids.add(item.id);
    }
  }
  state.attempts.forEach(checkAttempt);
  state.essayAttempts.forEach(checkEssay);
  for (const [essayId, text] of Object.entries(state.drafts)) {
    assert(id(essayId) && typeof text === 'string', '申论草稿格式有误');
  }
  if (Object.hasOwn(state, 'focusMethods')) state.focusMethods = getFocus(state);
  return state;
}

export function parseBackup(text) {
  assert(typeof text === 'string' && text.trim(), '备份内容为空');
  let decoded;
  try {
    decoded = JSON.parse(text, (key, value) => {
      assert(!reserved.has(key), '备份含无效字段名');
      return value;
    });
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error('备份不是有效的 JSON 文件');
    throw error;
  }
  return checkState(decoded);
}

export function exportBackup(state) {
  checkState(state);
  return JSON.stringify(state, null, 2);
}

export function loadState(storage) {
  const raw = storage.getItem(STORAGE_KEY);
  const state = raw === null ? createState() : parseBackup(raw);
  snapshots.set(state, raw);
  return state;
}

export function saveState(storage, state, { replace = false } = {}) {
  const serialized = JSON.stringify(checkState(state));
  const raw = storage.getItem(STORAGE_KEY);
  if (!replace && raw !== serialized) {
    if (snapshots.has(state)) {
      assert(snapshots.get(state) === raw, '练习记录已在其他页面更新，请重新载入后再保存');
    } else if (raw !== null) {
      parseBackup(raw);
      throw new Error('本地已有练习记录，请确认后再覆盖');
    }
  }
  storage.setItem(STORAGE_KEY, serialized);
  snapshots.set(state, serialized);
}

import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createState, dayKey, ensurePlan, getMistakes, getWeaknesses, recordAttempt, recordEssay,
  STORAGE_KEY, exportBackup, parseBackup, loadState, saveState,
} from '../lib/planner.js'

const methods = ['logic-fill', 'idiom', 'sentence-order', 'ratio', 'deduction',
  'statistics', 'sets', 'sequence', 'analogy', 'reading']
const bank = methods.flatMap(methodId => Array.from({ length: 6 }, (_, i) =>
  ({ methodId, id: methodId + '-' + (i + 1) })))
const essays = [{ id: 'e1' }, { id: 'e2' }, { id: 'e3' }]
const start = '2026-11-27'
const following = '2026-11-28'
const target = bank[0]

function answer(state, day, correct, question = target) {
  return recordAttempt(state, { questionId: question.id, methodId: question.methodId,
    choice: correct ? 1 : 0, correct, day })
}

function storage() {
  const values = new Map()
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
  }
}

test('dayKey follows the local calendar and checks invalid dates', () => {
  assert.equal(dayKey(new Date(2026, 10, 27, 0, 3)), start)
  assert.equal(dayKey(new Date(2026, 10, 27, 23, 59)), start)
  assert.throws(() => dayKey(new Date(NaN)))
})

test('first plan is deterministic, distinct, broad, with three requested starting methods', () => {
  const state = createState()
  const plan = ensurePlan(state, start, bank, essays)
  assert.equal(plan.items.length, 8)
  assert.equal(new Set(plan.items.map(i => i.id)).size, 8)
  assert.equal(new Set(plan.items.map(i => bank.find(q => q.id === i.id).methodId)).size, 8)
  assert.deepEqual(plan.items.slice(0, 3).map(i => bank.find(q => q.id === i.id).methodId), methods.slice(0, 3))
  assert(plan.items.every(i => i.reason && i.kind))
  assert(essays.some(e => e.id === plan.essayId))
  assert.deepEqual(ensurePlan(createState(), start, [...bank].reverse(), [...essays].reverse()), plan)

  answer(state, start, false)
  assert.strictEqual(ensurePlan(state, start, [], []), plan)
  assert.deepEqual(ensurePlan(parseBackup(exportBackup(state)), start, [], []), plan)
})

test('new days rotate unattempted daily plans and essays before repeating', () => {
  const s = createState()
  const seen = new Set()
  const essayIds = new Set()
  for (const day of [start, following, '2026-11-29']) {
    const plan = ensurePlan(s, day, bank, essays)
    for (const item of plan.items) {
      assert(!seen.has(item.id))
      seen.add(item.id)
    }
    essayIds.add(plan.essayId)
  }
  assert.equal(essayIds.size, 3)
  assert.equal(ensurePlan(s, '2026-11-30', bank, essays).essayId, s.plans[start].essayId)
})

test('focus and transfer practice prefer new exam-level items within the requested method', () => {
  const examByMethod = new Map(methods.slice(0, 3).map((methodId, index) => {
    const source = [
      { origin: 'past', sourceTitle: '历年试卷', sourceUrl: 'https://example.org/past' },
      { origin: 'official-sample', sourceTitle: '大纲例题', sourceUrl: 'https://example.org/sample' },
      { practiceLevel: 'exam' },
    ][index]
    return [methodId, { methodId, id: methodId + '-exam', ...source }]
  }))
  const pool = [...bank, ...examByMethod.values()]
  const first = ensurePlan(createState(), start, pool, [])
  assert.deepEqual(first.items.slice(0, 3).map(item => item.id),
    [...examByMethod.values()].map(q => q.id))

  const state = createState()
  answer(state, start, false, target)
  const plan = ensurePlan(state, following, pool, [])
  assert.ok(plan.items.some(item => item.id === target.id && item.kind === 'review'))
  assert.ok(plan.items.some(item => item.id === examByMethod.get(target.methodId).id && item.kind === 'transfer'))
})

test('wrong answers schedule due review plus a new question with the same method', () => {
  const s = createState()
  const original = ensurePlan(s, start, bank, essays)
  const missed = bank.find(q => q.id === original.items[0].id)
  const other = bank.find(q => q.id !== missed.id && q.methodId === missed.methodId)
  answer(s, start, false, missed)
  answer(s, start, true, other)
  const plan = ensurePlan(s, following, bank, essays)
  assert(plan.items.some(i => i.kind === 'review' && i.id === missed.id))
  const transfer = plan.items.find(i => i.kind === 'transfer')
  assert.equal(bank.find(q => q.id === transfer.id).methodId, missed.methodId)
  assert(![missed.id, other.id].includes(transfer.id))
  assert(plan.items.some(i => i.kind === 'breadth'))
  assert.equal(new Set(plan.items.map(i => i.id)).size, 8)
})

test('same-day retries stay in raw history and do not prematurely clear a mistake', () => {
  const s = createState()
  answer(s, start, false)
  for (let i = 0; i < 3; i++) answer(s, start, true)
  assert.equal(s.attempts.length, 4)
  assert.equal(getMistakes(s)[0].nextDue, following)
  assert.equal(getMistakes(s)[0].stage, 0)
  assert.equal(getWeaknesses(s, methods)[0].attempts, 1)
  assert.equal(getWeaknesses(s, methods)[0].accuracy, 0)
  for (let i = 0; i < 3; i++) answer(s, following, true)
  assert.equal(getMistakes(s)[0].nextDue, '2026-12-01')
  answer(s, '2026-11-30', true)
  assert.equal(getMistakes(s)[0].stage, 1)
  answer(s, '2026-12-01', true)
  assert.equal(getMistakes(s)[0].nextDue, '2026-12-08')
  answer(s, '2026-12-08', true)
  assert.deepEqual(getMistakes(s), [])
  answer(s, '2026-12-09', false)
  assert.equal(getMistakes(s)[0].nextDue, '2026-12-10')
})

test('repeated miss resets the interval, even if the correction was logged first', () => {
  const s = createState()
  answer(s, following, true)
  answer(s, start, false)
  answer(s, '2026-12-01', true)
  answer(s, '2026-12-01', false)
  assert.equal(getMistakes(s)[0].stage, 0)
  assert.equal(getMistakes(s)[0].nextDue, '2026-12-02')
  assert.equal(getMistakes(s)[0].wrong, 2)
})

test('weak areas use recent errors and report independent outcomes, including unpracticed methods', () => {
  const s = createState()
  for (const q of bank.slice(0, 4)) answer(s, start, false, q)
  for (const q of bank.slice(6, 9)) answer(s, start, true, q)
  const weak = getWeaknesses(s, methods.map(id => ({ id })))
  assert.equal(weak[0].methodId, methods[0])
  assert.equal(weak[0].wrong, 4)
  assert.equal(weak.find(m => m.methodId === 'idiom').accuracy, 1)
  assert.equal(weak.find(m => m.methodId === 'sets').accuracy, null)
  const plan = ensurePlan(s, following, bank, essays)
  assert.equal(plan.items.filter(i => i.kind === 'review').length, 3)
  assert(plan.items.some(i => i.kind === 'transfer'))
  assert(plan.items.some(i => i.kind === 'breadth'))
})

test('small banks cap daily work and respect intervals; unavailable content is omitted', () => {
  const s = createState()
  assert.deepEqual(ensurePlan(s, start, [], []), { day: start, items: [], essayId: null })
  answer(s, start, false)
  answer(s, following, true)
  assert.deepEqual(ensurePlan(s, '2026-11-29', [target], []).items, [])
  const due = ensurePlan(s, '2026-12-01', [target], [])
  assert.equal(due.items[0].kind, 'review')
  assert.throws(() => ensurePlan(s, '2026-02-30', [], []))
})

test('backup and storage preserve complete history, drafts, plans and extra metadata', () => {
  const db = storage()
  const s = loadState(db)
  ensurePlan(s, start, bank, essays)
  recordAttempt(s, { questionId: 'removed-id', methodId: 'obsolete-method', choice: 'A', correct: false, day: start })
  const entry = { essayId: 'e1', day: start, text: '  保留原文\n', score: 3, maxScore: 5, rubric: [1, 2] }
  assert.deepEqual(recordEssay(s, entry), entry)
  s.drafts.e2 = '未完成\n'
  saveState(db, s)
  assert.deepEqual(parseBackup(exportBackup(s)), s)
  assert.deepEqual(loadState(db), s)
  assert.equal(getMistakes(loadState(db))[0].methodId, 'obsolete-method')
})

test('invalid input is rejected atomically, damaged storage is preserved and replace is explicit', () => {
  const s = createState()
  const valid = () => JSON.parse(exportBackup(s))
  const cases = ['null', '{}', '{', '[]', '{"version":42}', '{"__proto__":{}}']
  for (const mutate of [
    x => { x.attempts = {} },
    x => { x.essayAttempts.push({ essayId: 'e', day: start, text: 'a', score: 10, maxScore: 5 }) },
    x => { x.plans[start] = { day: following, items: [], essayId: null } },
    x => { x.drafts.e = 3 },
    x => { x.attempts.push({ questionId: 'q', methodId: 'm', day: '2026-02-30', correct: true, choice: 1 }) },
    x => { const item = { id: 'q', reason: '轮换' }; x.plans[start] = { day: start, items: [item, item], essayId: null } },
  ]) {
    const sample = valid()
    mutate(sample)
    cases.push(JSON.stringify(sample))
  }
  for (const serialized of cases) assert.throws(() => parseBackup(serialized))
  assert.throws(() => recordAttempt(s, { ...target, choice: null }))
  assert.throws(() => recordEssay(s, { essayId: 'e1', day: start, text: ' ' }))
  assert.equal(s.attempts.length + s.essayAttempts.length, 0)
  const db = storage()
  db.setItem(STORAGE_KEY, 'damaged')
  assert.throws(() => loadState(db))
  assert.throws(() => saveState(db, s))
  assert.equal(db.getItem(STORAGE_KEY), 'damaged')
  saveState(db, s, { replace: true })
  assert.deepEqual(loadState(db), s)
})

test('failed persistence and stale tabs cannot silently overwrite prior progress', () => {
  const db = storage()
  const firstTab = loadState(db)
  const secondTab = loadState(db)
  answer(firstTab, start, false)
  saveState(db, firstTab)
  answer(secondTab, start, true)
  assert.throws(() => saveState(db, secondTab), /其他页面/)
  assert.deepEqual(loadState(db), firstTab)
  const before = db.getItem(STORAGE_KEY)
  db.setItem = () => { throw new Error('QuotaExceededError') }
  recordEssay(firstTab, { essayId: 'e1', day: start, text: 'draft' })
  assert.throws(() => saveState(db, firstTab), /Quota/)
  assert.equal(db.getItem(STORAGE_KEY), before)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { methods } from '../data/methods.js'
import { createState, ensurePlan, exportBackup, getFocus, parseBackup, recordAttempt } from '../lib/planner.js'

const defaults = ['logic-fill', 'idiom', 'sentence-order']
const custom = ['knowledge', 'data', 'politics']
const bank = methods.flatMap(({ id: methodId }) =>
  Array.from({ length: 8 }, (_, i) => ({ id: methodId + '/' + i, methodId })))
const byId = new Map(bank.map(question => [question.id, question.methodId]))
const planOn = (state, day) => ensurePlan(state, day, bank, [])
const methodsIn = plan => plan.items.map(item => byId.get(item.id))

test('older v1 backups use the default focus and an empty choice survives export', () => {
  const legacy = parseBackup(JSON.stringify(createState()))
  assert(!Object.hasOwn(legacy, 'focusMethods'))
  assert.deepEqual(getFocus(legacy), defaults)
  getFocus(legacy).pop()
  assert.deepEqual(getFocus(legacy), defaults)
  legacy.focusMethods = []
  const restored = parseBackup(exportBackup(legacy))
  assert.deepEqual(getFocus(restored), [])
  assert(planOn(restored, '2026-11-28').items.every(item => item.kind === 'breadth'))
})

test('focus IDs are restricted to three distinct currently supported methods', () => {
  const state = createState()
  state.focusMethods = ['unknown', 'data', null, 'data', 'logic-fill', 'constructor', 'politics', 'quantity']
  const restored = parseBackup(JSON.stringify(state))
  assert.deepEqual(restored.focusMethods, ['data', 'logic-fill', 'politics'])
  assert.deepEqual(getFocus(restored), restored.focusMethods)
  state.focusMethods = null
  assert.deepEqual(getFocus(parseBackup(JSON.stringify(state))), defaults)
})

test('changing focus preserves the saved day and reserves new items on later days', () => {
  const state = createState()
  const first = planOn(state, '2026-11-27')
  const snapshot = structuredClone(first)
  state.focusMethods = custom
  assert.strictEqual(planOn(state, first.day), first)
  assert.deepEqual(first, snapshot)
  const observed = new Set()
  for (const day of ['2026-11-28', '2026-11-29']) {
    const plan = planOn(state, day)
    const focusItems = plan.items.filter(item => item.kind === 'priority')
    assert.deepEqual(focusItems.map(item => byId.get(item.id)), custom)
    for (const item of focusItems) {
      assert(!observed.has(item.id))
      observed.add(item.id)
    }
    assert(plan.items.some(item => item.kind === 'breadth'))
  }
  assert.deepEqual(getFocus(parseBackup(exportBackup(state))), custom)
})

test('with three overdue questions, retain review priority, transfer practice, focus and breadth', () => {
  const state = createState()
  state.focusMethods = custom
  for (const methodId of defaults) {
    recordAttempt(state, { questionId: methodId + '/0', methodId, day: '2026-11-26', correct: false, choice: 1 })
  }
  const plan = planOn(state, '2026-11-28')
  assert.deepEqual(plan.items.slice(0, 3).map(item => item.kind), ['review', 'review', 'review'])
  assert(plan.items.some(item => item.kind === 'transfer'))
  assert(custom.every(methodId => methodsIn(plan).includes(methodId)))
  assert(plan.items.some(item => item.kind === 'breadth'))
  assert.equal(new Set(plan.items.map(item => item.id)).size, 8)
})

test('a due focus question covers that method while other focus methods retain a place', () => {
  const state = createState()
  state.focusMethods = custom
  recordAttempt(state, { questionId: 'data/1', methodId: 'data', day: '2026-11-27', correct: false, choice: 0 })
  const plan = planOn(state, '2026-11-28')
  assert.equal(plan.items[0].id, 'data/1')
  assert.equal(plan.items[0].kind, 'review')
  assert.deepEqual(plan.items.filter(item => item.kind === 'priority').map(item => byId.get(item.id)), ['knowledge', 'politics'])
})

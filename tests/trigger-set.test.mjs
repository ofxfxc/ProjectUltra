/** @file 用物件、战斗和自定义时钟都能提供的普通数据检查触发器。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { TriggerSet, EventScope, EventBus } from '../src/engine/index.ts'
const scope = () => new EventScope(new EventBus(), 'scene')
const track = (rules, owner = scope()) => new TriggerSet(owner, { id: 'yard', rules })

test('同一帧先读取所有条件，随后按顺序改动。短路和覆盖不会令另一条提早触发', () => {
  const s = { sun: true, key: false }
  const record = []
  const a = track([
    {
      id: 'one',
      test: (c) => c.sun,
      run: (e, c) => {
        c.key = true
        record.push(e.id)
      },
    },
    { id: 'two', test: (c) => c.key, run: (e) => record.push(e.id) },
  ])
  assert.deepEqual(
    a.step(s, 0).map((x) => x.id),
    ['one'],
  )
  assert.deepEqual(record, ['one'])
  assert.equal(a.state('two').active, false)
  a.step(s, 0)
  a.step(s, 0)
  assert.deepEqual(record, ['one', 'two'])
  assert.equal(a.state('two').visits, 1)
  a.scope.dispose()
  assert.deepEqual(a.step({ sun: false, key: false }, 1), [])
})
test('时间门限与进出分离。半程恢复和不同步长得到相同的脉冲编号和状态', () => {
  const alarm = { id: 'chime', rise: 0.25, fall: 0.125, period: 0.125, test: (v) => v }
  const a = track([alarm])
  assert.deepEqual(a.step(true, 0.15), [])
  assert.deepEqual(a.step(false, 0.05), [])
  assert.deepEqual(a.step(true, 0.125), [])
  assert.equal(a.state('chime').pending, 0.125)
  const b = track([alarm])
  assert.ok(b.restore(JSON.parse(JSON.stringify(a.save()))))
  const done = a.step(true, 0.875)
  assert.deepEqual(
    done.map((x) => [x.phase, x.age, x.index, x.count]),
    [
      ['enter', 0, 0, 1],
      ['pulse', 0.75, 1, 6],
    ],
  )
  const hits = Array.from({ length: 7 }, () => b.step(true, 0.125)).flat()
  assert.deepEqual(
    hits.map((x) => x.index),
    [0, 1, 2, 3, 4, 5, 6],
  )
  assert.deepEqual(a.save(), b.save())
  b.step(false, 0.0625)
  assert.equal(b.state('chime').pending, 0.0625)
  b.step(true, 0.0625)
  assert.equal(b.state('chime').pending, 0)
  const leave = b.step(false, 1)
  assert.deepEqual(
    leave.map((e) => [e.phase, e.age]),
    [
      ['pulse', 1],
      ['leave', 1],
    ],
  )
  assert.deepEqual(b.state('chime'), { active: false, pending: 0, age: 0, visits: 1 })
  assert.equal(b.step(true, 0.25)[0].visits, 2)
})
test('触发前拦截不会导致下一帧重播，触发后能查到原因；动作中离场阻止后面的回调', () => {
  const life = scope(),
    seen = []
  const set = track(
    ['a', 'b', 'c', 'd'].map((id) => ({
      id,
      test: () => true,
      run: (e) => {
        seen.push('run' + e.id)
        if (id === 'c') life.dispose()
      },
    })),
    life,
  )
  life.on('trigger:before', (e) => {
    assert.equal(e.data.group, 'yard')
    assert.ok(Object.isFrozen(e.data))
    if (e.data.id === 'a') e.cancel()
  })
  life.on('trigger:after', (e) => seen.push('after' + e.data.id))
  set.step({}, 0)
  assert.deepEqual(seen, ['runb', 'afterb', 'runc'])
  const life2 = scope()
  const one = track([{ id: 'a', test: () => true, run: () => seen.push('again') }], life2)
  life2.on('trigger:before', (e) => e.cancel(), { target: 'a' })
  one.step({}, 0)
  assert.deepEqual(one.step({}, 1), [])
  assert.ok(!seen.includes('again'))
})
test('递归、异步和条件异常隔离到单条，恢复后从上次有效的计时点继续', () => {
  let ok = false
  const records = []
  const a = track([
    {
      id: 'd',
      rise: 2,
      test: (x) => {
        if (x) throw Error('dark')
        return true
      },
    },
    { id: 'e', test: () => Promise.resolve(true) },
    {
      id: 'f',
      test: () => true,
      run: () => {
        a.step(false, 4)
        throw Error('gone')
      },
    },
    {
      id: 'g',
      test: () => true,
      run: (e) => {
        ok = true
        records.push(e)
      },
    },
  ])
  a.step(false, 1)
  a.step(true, 2)
  assert.ok(ok)
  assert.equal(a.state('d').pending, 1)
  assert.equal(a.state('e').active, false)
  assert.equal(a.state('g').age, 3)
  assert.equal(records.length, 1)
  assert.ok(a.step(false, 1).some((e) => e.id === 'd' && e.phase === 'enter'))
  assert.deepEqual([...new Set(a.scope.diagnostics.issues.map((f) => f.code))].sort(), [
    'reentry',
    'trigger-run',
    'trigger-test',
  ])
})
test('受损和错配的进度不影响当前实例，巨大的时间跨步不产生无界循环', () => {
  const row = { id: 'a', test: () => true, period: 0.125 }
  const a = track([row, { ...row, id: 'b' }])
  assert.equal(a.step(0, 1000000).length, 4)
  const saved = a.save()
  assert.ok(a.restore({ ...saved, states: [...saved.states].reverse() }))
  for (const value of [
    null,
    {},
    [],
    { active: false },
    { visits: -1 },
    { pending: 1 },
    { age: Infinity },
    { age: -1 },
    { id: 'b' },
    { id: 'missing' },
  ]) {
    const other = structuredClone(saved)
    other.states[0] = value && Object.keys(value).length ? { ...other.states[0], ...value } : value
    const before = a.save()
    assert.equal(a.restore(other), false)
    assert.deepEqual(a.save(), before)
  }
  assert.throws(() => a.step(0, -1))
  assert.throws(() => track([row, row]))
  for (const v of [-1, NaN, Infinity, null, '5']) assert.throws(() => track([{ ...row, period: v }]))
})

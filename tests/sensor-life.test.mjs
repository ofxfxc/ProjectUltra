/** @file 感知边沿、短暂经过、同名替换和两次相遇之间的资源清理。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, watch } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
const spawn = { x: 90, y: 90 }
const quiet = new Set()
const step = (w, dt = 0.02) => w.step(dt, quiet, quiet)
const location = { x: 132, y: 90, id: 'object' }
const make = () =>
  new Game({
    ...project,
    plugins: [],
    rooms: [
      { id: 'first', spawn },
      { id: 'other', spawn },
    ],
    prefabs: {
      a: { name: 'a', lines: [], passable: true },
      b: { name: 'b', lines: [], passable: true },
    },
  })
const eyes = { id: 'watch', from: '$hero', to: 'object', radius: 70 }
function log(w) {
  const result = []
  for (const kind of ['enter', 'stay', 'leave'])
    w.events.on('sense:' + kind, ({ data }) => result.push([kind, data.to.npc.name, data]))
  return result
}

test('同位置同名替换先离开旧目标再识别新目标，无关更新保留原计时', () => {
  const g = make(),
    w = g.world
  w.place({ ...location, prefab: 'a' })
  const events = log(w)
  watch(w, eyes)
  step(w)
  w.place({ ...location, prefab: 'b', id: 'other' })
  step(w)
  assert.equal(events.length, 1)
  w.place({ ...location, prefab: 'b' })
  step(w)
  assert.deepEqual(
    events.map((row) => row.slice(0, 2)),
    [
      ['enter', 'a'],
      ['leave', 'a'],
      ['enter', 'b'],
    ],
  )
  assert.equal(events[0][2].scope, events[1][2].scope)
  assert.ok(events[0][2].scope.disposed)
  assert.equal(events[2][2].duration, 0)
  assert.ok(!events[2][2].scope.disposed)
  g.dispose()
  assert.ok(events[2][2].scope.disposed)
})

test('用自定标识保留连续感知，例如同一演员换装或位置更新', () => {
  const g = make(),
    w = g.world
  w.place({ ...location, prefab: 'a' })
  const events = log(w)
  watch(w, { ...eyes, identity: (s) => s.id, repeat: 0.08 })
  step(w, 0.05)
  w.place({ ...location, prefab: 'b' })
  step(w, 0.05)
  assert.deepEqual(
    events.map((row) => row.slice(0, 2)),
    [
      ['enter', 'a'],
      ['stay', 'b'],
    ],
  )
  assert.equal(events[0][2].scope, events[1][2].scope)
  g.dispose()
})

test('持续观察时间只累计连续满足条件的移动步，短暂经过不会触发进出与重复', () => {
  const g = make(),
    w = g.world
  w.place({ ...location, prefab: 'a' })
  const events = log(w)
  let lit = true
  watch(w, { ...eyes, delay: 0.15, repeat: 0.1, when: () => lit })
  step(w, 0.1)
  lit = false
  step(w, 0.04)
  lit = true
  step(w, 0.13)
  assert.equal(events.length, 0)
  step(w, 0.04)
  assert.equal(events.length, 1)
  assert.ok(events[0][2].duration >= 0.15 - 1e-9)
  step(w, 0.1)
  assert.equal(events.length, 2)
  assert.ok(events[1][2].duration >= 0.25 - 1e-9)
  lit = false
  step(w)
  assert.deepEqual(
    events.map((e) => e[0]),
    ['enter', 'stay', 'leave'],
  )
  assert.ok(events[0][2].scope.disposed)
  g.dispose()
})

test('离开、卸载观察者或切走房间均回收观察期间建立的效果', () => {
  const g = make(),
    w = g.world,
    live = g.scope.fork()
  let calls = 0,
    stopped = 0
  const close = watch(w, eyes, live)
  g.scope.on('sense:enter', ({ data }) => {
    const interest = g.scope.fork(data.scope)
    interest.on('user:ring', () => calls++)
    interest.own(() => {
      stopped++
    })
  })
  const put = () => {
    w.place({ ...location, prefab: 'a' })
    step(w)
    g.scope.emit('user:ring', null)
  }
  put()
  w.remove(location.id)
  step(w)
  g.scope.emit('user:ring', null)
  assert.deepEqual([calls, stopped], [1, 1])
  put()
  live.dispose()
  close()
  g.scope.emit('user:ring', null)
  assert.deepEqual([calls, stopped], [2, 2])
  watch(w, eyes)
  step(w)
  assert.ok(w.travel('other'))
  g.scope.emit('user:ring', null)
  assert.deepEqual([calls, stopped], [2, 3])
  assert.equal(w.events.listening('world:motion'), false)
  g.dispose()
})

test('非法延迟与异步谓词不会悄悄变成命中，单个目标异常不拖累其他目标', () => {
  const g = make(),
    w = g.world
  for (const delay of [NaN, -0.2, Infinity]) assert.throws(() => watch(w, { ...eyes, delay }))
  w.place({ ...location, prefab: 'a' })
  w.place({ ...location, prefab: 'b', id: 'second' })
  const events = log(w)
  watch(w, {
    ...eyes,
    to: (s) => s.kind === 'npc',
    when: (o) => (o.to.id === 'object' ? Promise.resolve(true) : true),
  })
  step(w)
  assert.deepEqual(
    events.map((a) => a[1]),
    ['b'],
  )
  assert.ok(g.diagnostics.issues.some((i) => i.site === 'watch' && i.code === 'sensor'))
  g.dispose()
})

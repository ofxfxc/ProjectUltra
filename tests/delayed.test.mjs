/** @file 保存剧情中的延时因果链。使用真实模拟步与还原后的现场。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, Timeline } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'

const none = new Set()
const step = (g, dt = 0) => g.step(dt, none, none)
const key = (g) => g.step(0, none, new Set(['ok']))
const game = () => new Game({ ...project, plugins: [] })
const later = { id: 'post', event: 'user:post', after: 1, target: 'beacon' }
const snap = (g) => JSON.parse(JSON.stringify(g.save()))

test('跨图并恢复剩下的拍数。原数据、每次触发的数据和存档互相隔离', () => {
  const g = game(),
    log = []
  g.scope.on('user:post', (e) => {
    log.push([e.target, e.data.city, g.world.room.id])
    e.data.city = 'bad'
  })
  const data = { city: '旧城' }
  g.timers.set({ ...later, data, interval: 0.25, count: 4 })
  data.city = 'changed'
  step(g, 1.15)
  assert.deepEqual(log, [['beacon', '旧城', 'pier']])
  assert.ok(g.world.travel('cape'))
  const save = snap(g)
  assert.equal(save.timers[0].count, 3)
  assert.ok(Math.abs(save.timers[0].after - 0.1) < 1e-8)
  step(g, 0.8)
  assert.equal(g.timers.size, 0)
  assert.ok(g.restore(save))
  assert.equal(g.timers.size, 1)
  save.timers[0].data.city = 'overwritten'
  step(g, 0.09)
  assert.equal(log.length, 4)
  step(g, 0.52)
  assert.deepEqual(
    log.slice(1),
    Array.from({ length: 6 }, () => ['beacon', '旧城', 'cape']),
  )
  assert.equal(g.timers.remaining('post'), undefined)
  assert.equal(g.events.clock.pending, 0)
})

test('回调内存档。相同拍位保留注册顺序，当前信号不会重播，重复信号按下一次入队顺序排列', () => {
  const g = game(),
    log = []
  let save
  g.scope.on('user:post', (e) => {
    log.push(e.target)
    if (e.target === 'repeating' && !save) {
      g.timers.set({ ...later, id: 'next', target: 'inside' })
      save = snap(g)
    }
  })
  g.timers.set({ ...later, target: 'repeating', interval: 1, count: 2 })
  g.timers.set({ ...later, id: 'prior', target: 'prior', after: 2 })
  step(g, 2.1)
  assert.deepEqual(log, ['repeating', 'prior', 'inside', 'repeating'])
  log.length = 0
  assert.ok(g.restore(save))
  step(g, 1.02)
  assert.deepEqual(log, ['prior', 'inside', 'repeating'])
  assert.equal(g.timers.size, 0)
})

test('新版本取消不误伤替换的同名任务。失败安装或加载损坏队列时不会污染当前场景', () => {
  const g = game()
  const old = g.timers.set(later)
  g.timers.set({ ...later, after: 4 })
  old()
  const save = snap(g)
  for (const timers of [
    null,
    {},
    [later, later],
    [{ ...later, event: 'game:dispose' }],
    [{ ...later, after: NaN }],
    [{ ...later, count: 3 }],
    new Array(2000).fill(later),
  ]) {
    assert.ok(!g.restore({ ...save, timers }))
    assert.equal(g.diagnostics.issues.at(-1).site, 'timers')
    assert.deepEqual(snap(g), save)
  }
  g.plugins.install({
    id: 'invalid',
    api: 1,
    setup(api) {
      api.game.timers.cancel('post')
      api.game.timers.set({ ...later, id: 'leak' })
      throw Error('rollback')
    },
  })
  assert.deepEqual(snap(g), save)
  assert.equal(g.timers.remaining('post'), 4)
  assert.equal(g.timers.cancel('missing'), false)
  g.dispose()
  assert.equal(g.timers.size, 0)
  assert.throws(() => g.timers.set(later), /结束/)
})

test('战前检查点不含尝试内的定时器。主动离场按 keepMemory 决定是否带出', () => {
  for (const keepMemory of [true, false]) {
    const g = game()
    g.timers.set(later)
    key(g)
    key(g)
    const before = snap(g)
    assert.equal(g.battle.id, 'moth')
    g.timers.set({ ...later, id: 'out', after: 5 })
    step(g, 0.25)
    assert.deepEqual(snap(g), before)
    assert.ok(g.restore(before))
    assert.equal(g.timers.remaining('post'), 1)
    assert.equal(g.timers.remaining('out'), undefined)
    step(g, 0.25)
    g.timers.set({ ...later, id: 'new', after: 4 })
    g.battle.leave({ id: 'exit', keepMemory })
    assert.equal(key(g), 'escaped')
    assert.equal(g.timers.remaining('new'), keepMemory ? 4 : undefined)
    assert.equal(g.timers.remaining('post'), keepMemory ? 0.75 : 1)
  }
})

test('计时清理在超限、主动取消和重置时只执行一次，异常不会阻断清理', () => {
  const clock = new Timeline()
  let cleaned = 0
  const cancel = clock.schedule(() => {}, { cleanup: () => cleaned++ })
  cancel()
  cancel()
  clock.schedule(() => {}, { interval: 0.00001, cleanup: () => cleaned++ })
  clock.advance(1)
  assert.equal(cleaned, 2)
  clock.schedule(() => {}, {
    cleanup: () => {
      cleaned++
      clock.schedule(() => {})
    },
  })
  clock.reset()
  assert.equal(cleaned, 3)
  assert.equal(clock.pending, 0)
  assert.deepEqual(
    clock.diagnostics.issues.map((i) => i.code),
    ['timer-limit', 'timer-cleanup'],
  )
})

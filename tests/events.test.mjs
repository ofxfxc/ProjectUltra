import test from 'node:test'
import assert from 'node:assert/strict'
import { EventBus, EventScope, Lifetime, Dice, Topic, Flow, Timeline } from '../src/engine/index.ts'

test('可取消默认命令，停止传播独立于取消，观察者能看到最终结果', () => {
  const bus = new EventBus(),
    log = [],
    target = {}
  bus.on(
    'open',
    (event) => {
      log.push(event.data.id)
      event.cancel('seal')
      event.data.id = 'locked'
    },
    { target, priority: 50, once: true },
  )
  bus.on('open', (event) => log.push(event.data.id), { priority: 0 })
  bus.on('open', (event) => event.stop(), { priority: 0 })
  bus.on('open', () => log.push('late'), { priority: -1 })
  bus.observe((event) => log.push('audit ' + (event.reason ?? 'ok')))
  assert.equal(bus.emit('open', { id: 'box' }, 'other').cancelled, false)
  assert.equal(bus.emit('open', { id: 'exit' }, target).reason, 'seal')
  assert.equal(bus.emit('open', { id: 'door' }, target).cancelled, false)
  assert.deepEqual(log, ['box', 'audit ok', 'exit', 'locked', 'audit seal', 'door', 'audit ok'])
})
test('监听注册使用当前事件的快照，注销即时生效。一次性监听不能在自身的递归里重入', () => {
  const bus = new EventBus(),
    log = []
  bus.on(
    'wake',
    () => {
      off()
      log.push(1)
      bus.on('wake', () => log.push(3))
      bus.emit('wake', null)
    },
    { once: true },
  )
  const off = bus.on('wake', () => log.push(2))
  bus.emit('wake', null)
  assert.deepEqual(log, [1, 3])
})
test('直接、延后和时间轴事件保留因果链。无关的同名通道互不干扰', () => {
  const bus = new EventBus(),
    scope = new EventScope(bus, 'door'),
    log = []
  const key = new Topic('open')
  bus.diagnostics.trace(8)
  bus.on(new Topic('open'), () => log.push('unreachable'))
  scope.on(key, () => {
    log.push('open')
    bus.post('post', true)
    scope.after(0.2, () => bus.emit('later', null))
    bus.emit('instant', true)
  })
  scope.on('post', () => bus.post('last', null))
  bus.observe(({ type }) => log.push('end-' + type))
  scope.emit(key, {})
  bus.clock.advance(1)
  assert.deepEqual(log, ['open', 'end-instant', 'end-open', 'end-post', 'end-last', 'end-later'])
  const rows = bus.diagnostics.history()
  assert.deepEqual(
    rows.map((x) => x.type),
    ['open', 'instant', 'post', 'last', 'later'],
  )
  assert.equal(rows[4].time, 0.2)
  assert.ok(rows.every((x) => x.origin === 'door'))
  assert.deepEqual(
    bus.diagnostics.causes(rows[3].id).map((x) => x.type),
    ['open', 'post', 'last'],
  )
  assert.equal(rows[4].parent, rows[0].id)
  assert.equal(bus.current, undefined)
})
test('条件、概率、冷却与种子不受重绘次数影响', () => {
  const pass = (seed) => {
    const bus = new EventBus(seed),
      hits = []
    bus.on('x', (e) => hits.push(e.data), { chance: 0.7, when: (e) => e.data % 2 !== 0, cooldown: 0.5 })
    for (let i = 0; i < 500; i++) {
      bus.emit('x', i)
      bus.clock.advance(0.1)
    }
    return hits
  }
  const hits = pass(5)
  assert.deepEqual(hits, pass(5))
  assert.notDeepEqual(hits, pass(0))
  assert.ok(hits.length > 10 && hits.every((n, i) => n % 2 && (!i || n - hits[i - 1] >= 5)))
  const d = new Dice(0)
  const state = d.state
  assert.equal(
    d.pick(['no', 'yes'], (_, i) => i),
    'yes',
  )
  const next = d.shuffle(['a', 'b', 'c', 'd'])
  d.state = state
  d.roll()
  assert.deepEqual(d.shuffle(['a', 'b', 'c', 'd']), next)
  assert.throws(() => d.pick(['a'], () => -1), RangeError)
  assert.throws(() => new EventBus().on('x', () => {}, { chance: 1.1 }), RangeError)
})
test('坏回调被隔离，递归与排队风暴有上限，错误可归因且不会清除健康监听', () => {
  const bus = new EventBus(),
    scope = new EventScope(bus, 'bad')
  bus.diagnostics.trace(12)
  const seen = []
  scope.on('bad', () => {
    throw new Error('wrong kind')
  })
  scope.on('async', async () => {
    throw new Error('async failure')
  })
  bus.on('bad', () => seen.push(1))
  bus.on('loop', () => bus.emit('loop', {}))
  bus.on('defer', () => bus.post('defer', null))
  for (const k of ['bad', 'bad', 'async', 'loop', 'defer', 'bad']) bus.emit(k, {})
  assert.deepEqual(seen, [1, 1, 1])
  assert.equal(scope.size, 0)
  assert.equal(bus.diagnostics.history().length, 12)
  assert.equal(bus.diagnostics.history().at(-1).type, 'bad')
  assert.deepEqual(
    bus.diagnostics.issues.map((x) => x.code),
    ['listener', 'listener', 'event-limit', 'event-limit'],
  )
  assert.equal(bus.diagnostics.issues[0].owner, 'bad')
  assert.match(bus.diagnostics.issues[1].message, /同步/)
})
test('父场景或插件任一结束都会移除监听、闹钟与子资源，清理按逆序进行', () => {
  const bus = new EventBus(),
    owner = new EventScope(bus, 'plugin'),
    scene = new Lifetime('scene'),
    screen = owner.fork(scene)
  const calls = []
  screen.own(() => calls.push(1))
  screen.own(() => {
    throw Error('discard')
  })
  screen.own(() => calls.push(2))
  screen.on('action', () => calls.push(3))
  screen.every(0.1, () => calls.push(4))
  bus.emit('action', null)
  bus.clock.advance(0.1)
  scene.dispose()
  screen.dispose()
  bus.emit('action', null)
  bus.clock.advance(1)
  assert.deepEqual(calls, [3, 4, 2, 1])
  assert.equal(owner.size, 0)
  assert.equal(bus.diagnostics.issues[0].code, 'dispose')
  assert.equal(bus.clock.pending, 0)
  assert.ok(!bus.wants('action'))
  const closed = owner.fork(scene)
  closed.on('never', () => {})
  closed.after(1, () => calls.push(5))
  assert.equal(owner.size, 0)
  assert.equal(bus.clock.pending, 0)
})
test('基于绝对拍位补齐丢帧，休止、细分和嵌套时序在不同步长下保持一致', () => {
  const run = (n) => {
    const clock = new Timeline(),
      notes = []
    clock.rhythm({ bpm: 120, division: 2, count: 8, mask: [true, false, true] }, ({ time, index }) =>
      notes.push(['beat', time, index]),
    )
    clock.schedule(
      ({ time }) => {
        notes.push(['first', time])
        clock.schedule((m) => notes.push(['second', m.time]), { after: 0.25 })
      },
      { after: 0.125 },
    )
    for (let i = 0; i < n; i++) clock.advance(2 / n)
    assert.equal(clock.pending, 0)
    return notes
  }
  assert.deepEqual(run(1), run(240))
  assert.deepEqual(
    run(1)
      .filter((n) => n[0] === 'beat')
      .map((n) => n[2]),
    [0, 2, 3, 5, 6],
  )
  const timeline = new Timeline()
  assert.throws(() => timeline.schedule(() => {}, { count: 2 }), RangeError)
  assert.throws(() => timeline.rhythm({ bpm: 0 }, () => {}), RangeError)
  const callback = () => {
    timeline.schedule(callback)
  }
  timeline.schedule(callback)
  timeline.advance(0)
  assert.equal(timeline.pending, 0)
  assert.equal(timeline.diagnostics.issues[0].code, 'timer-limit')
})
test('串联、并行、抢先、随机任务和等待自定义信号可以任意嵌套。结束无残留', () => {
  const bus = new EventBus(),
    scope = new EventScope(bus, 'narrator'),
    flow = new Flow(scope),
    log = []
  const say = (s) => flow.act(() => log.push(s))
  const wait = flow.series(
    flow.wait('key', ({ data }) => data === 'blue'),
    say('key'),
  )
  const timeout = flow.series(flow.delay(2), say('timeout'))
  flow.run(
    say('in'),
    flow.parallel(flow.race(wait, timeout), flow.delay(1)),
    flow.branch(() => say('out')),
  )
  bus.emit('key', 'yellow')
  bus.emit('key', 'blue')
  assert.deepEqual(log, ['in', 'key'])
  bus.clock.advance(2.5)
  assert.deepEqual(log, ['in', 'key', 'out'])
  assert.equal(scope.size, 0)
  assert.equal(bus.clock.pending, 0)
  assert.ok(!bus.wants('key'))
  flow.run(flow.shuffle(say(1), say(2), say(3)))
  assert.deepEqual(log.slice(-3).sort(), [1, 2, 3])
  const cancel = flow.run(wait, say(4))
  cancel()
  cancel()
  bus.emit('key', 'blue')
  assert.equal(log.length, 6)
  flow.run(
    flow.parallel(
      timeout,
      flow.act(() => {
        throw Error('broken')
      }),
    ),
    say(5),
  )
  assert.equal(scope.size, 0)
  assert.equal(bus.clock.pending, 0)
  assert.equal(bus.diagnostics.issues[0].code, 'flow')
})

test('检查器过滤掉高频记录时，直接监听仍生效，清空后沿用原有过滤范围', () => {
  const bus = new EventBus()
  bus.diagnostics.trace(4, ['frame'])
  assert.equal(bus.wants('frame'), false)
  let frame = 0
  bus.on('frame', () => frame++)
  for (let i = 0; i < 5; i++) bus.emit('frame', i)
  bus.emit('choice', true)
  assert.equal(frame, 5)
  assert.deepEqual(
    bus.diagnostics.history().map((e) => e.type),
    ['choice'],
  )
  bus.diagnostics.clear()
  bus.emit('frame', 8)
  assert.equal(frame, 6)
  assert.deepEqual(bus.diagnostics.history(), [])
})

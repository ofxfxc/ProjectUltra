/** @file 同一组通用查询可驱动关系、地点和玩家自定的物件。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { EventBus, EventScope, Topic, bindQuery, bindWhen } from '../src/engine/index.ts'

const fork = () => new EventScope(new EventBus(), 'fixture')

test('相同键换值与更改顺序时保留时钟，离开的键先回收，之后才安装新成员', () => {
  const s = fork(),
    changed = new Topic('update'),
    log = []
  let rows = [
    { id: 1, name: 'a' },
    { id: 2, name: 'b' },
  ]
  const q = bindQuery(
    s,
    { on: [changed, changed], select: () => rows, key: (r) => r.id },
    (row, live) => {
      log.push('+' + row.key)
      live.after(1, () => log.push(row.current.name))
      return () => log.push('-' + row.current.name)
    },
  )
  s.events.clock.advance(0.7)
  rows = [
    { id: 2, name: 'B' },
    { id: 1, name: 'A' },
  ]
  s.emit(changed, null)
  rows = [
    { id: 2, name: 'β' },
    { id: 3, name: 'c' },
  ]
  s.emit(changed, null)
  s.events.clock.advance(0.31)
  assert.deepEqual(log, ['+1', '+2', '-A', '+3', 'β'])
  assert.equal(q.size, 2)
  q.dispose()
  q.refresh()
  q.dispose()
  s.events.clock.advance(3)
  assert.deepEqual(log.slice(-2), ['-c', '-β'])
  assert.equal(q.size, 0)
  assert.equal(s.size, 0)
  assert.equal(s.events.listening(changed), false)
})

test('任意两人的关系可作为键，离开一人只解除涉及本人的组合', () => {
  const s = fork(),
    links = new Set(),
    teammates = new Set(['a', 'b', 'c'])
  const select = () =>
    [...teammates].flatMap((a) => [...teammates].filter((b) => a < b).map((b) => [a, b]))
  const q = bindQuery(s, { select, key: (pair) => pair.join('/') }, ({ key }, effect) => {
    links.add(key)
    effect.on('call', () => links.add('called ' + key))
    return () => {
      links.delete(key)
    }
  })
  assert.equal(q.size, 3)
  teammates.delete('b')
  q.refresh()
  s.emit('call', null)
  assert.deepEqual([...links], ['a/c', 'called a/c'])
  teammates.add('b')
  q.refresh()
  assert.equal(q.size, 3)
  s.dispose()
  assert.deepEqual([...links], ['called a/c'])
  assert.equal(q.disposed, true)
  assert.equal(s.events.listening('call'), false)
})

test('布尔条件重复为真不重装，退出回收监听与计时器，重新成立重新计时', () => {
  const s = fork()
  let ready = false,
    ticks = 0,
    start = 0,
    stop = 0
  const q = bindWhen(s, { on: ['switch'], when: () => ready }, (scope) => {
    start++
    scope.every(1, () => ticks++)
    return () => {
      stop++
    }
  })
  assert.equal(q.size, 0)
  ready = true
  s.emit('switch', true)
  s.events.clock.advance(0.8)
  s.emit('switch', true)
  s.events.clock.advance(0.21)
  assert.equal(ticks, 1)
  ready = false
  s.emit('switch', false)
  s.events.clock.advance(3)
  assert.deepEqual([start, ticks, stop], [1, 1, 1])
  ready = true
  q.refresh()
  s.events.clock.advance(0.9)
  assert.equal(ticks, 1)
  s.dispose()
  assert.deepEqual([start, ticks, stop], [2, 1, 2])
})

test('安装与清理期间触发的同步刷新会合并，不会递归重复装配同一个成员', () => {
  const s = fork(),
    log = []
  let active = 0
  const q = bindQuery(s, { select: () => [active], key: (x) => x, on: ['revise'] }, ({ key }) => {
    log.push('+' + key)
    if (active === 0) active = 1
    s.emit('revise', null)
    return () => {
      log.push('-' + key)
      s.emit('revise', null)
    }
  })
  assert.deepEqual(log, ['+0', '-0', '+1'])
  q.dispose()
  assert.deepEqual(log, ['+0', '-0', '+1', '-1'])
})

test('坏快照不释放既有效果，新成员安装异常只隔离该键且可在重入后恢复', () => {
  const s = fork(),
    log = []
  let rows = [1],
    fail = true
  const q = bindQuery(
    s,
    { name: 'cables', on: ['update'], select: () => rows, key: (x) => x },
    ({ key }, live) => {
      log.push(key)
      live.on('probe', () => log.push('hit' + key))
      if (key === 2 && fail) throw Error('bad cable')
    },
  )
  rows = [2, 2]
  s.emit('update', null)
  s.emit('probe', null)
  assert.deepEqual(log, [1, 'hit1'])
  const event = s.events.emit('update', null)
  assert.ok(s.diagnostics.issues.some((e) => e.event === event.id && e.site === 'cables'))
  rows = [1, 2, 3]
  s.emit('update', null)
  s.emit('update', null)
  s.emit('probe', null)
  assert.deepEqual(log, [1, 'hit1', 2, 3, 'hit1', 'hit3'])
  assert.equal(q.size, 2)
  assert.ok(s.diagnostics.issues.some((e) => e.code === 'query-install' && e.owner === 'fixture'))
  fail = false
  rows = []
  q.refresh()
  rows = [2]
  q.refresh()
  s.emit('probe', null)
  assert.deepEqual(log.slice(-2), [2, 'hit2'])
  s.dispose()
})

test('首次安装失败整体回退。异步条件、异步键和非法返回均有诊断', () => {
  const s = fork()
  let cleaned = false
  assert.throws(
    () =>
      bindQuery(s, { on: ['refresh'], select: () => [1, 2], key: (x) => x }, ({ key }, live) => {
        live.on('tick', () => {})
        if (key === 2) throw Error('second')
        return () => {
          cleaned = true
        }
      }),
    /second/,
  )
  assert.ok(cleaned)
  assert.equal(s.size, 0)
  assert.ok(!s.events.listening('tick') && !s.events.listening('refresh'))
  assert.throws(() => bindWhen(s, { when: async () => true }, () => {}), /同步/)
  assert.throws(() => bindQuery(s, { select: () => [1], key: async () => 1 }, () => {}), /同步/)
  assert.throws(() => bindWhen(s, { when: () => true }, () => ({})), /清理/)
  assert.throws(() => bindWhen(s, { when: () => 1 }, () => {}), /布尔/)
  assert.equal(s.size, 0)
})

test('条件循环能自行终止，其他查询和事件继续运行', () => {
  const s = fork()
  let enabled = false,
    n = 0
  const toggle = () => {
    enabled = !enabled
    s.emit('change', null)
  }
  const q = bindWhen(s, { name: 'unstable', on: ['change'], when: () => enabled }, () => {
    toggle()
    return toggle
  })
  s.on('probe', () => n++)
  toggle()
  assert.ok(q.disposed)
  assert.equal(q.size, 0)
  assert.ok(
    s.diagnostics.issues.some(
      (issue) => issue.site === 'unstable' && issue.message.includes('持续改变'),
    ),
  )
  s.emit('probe', null)
  assert.equal(n, 1)
})

test('安装中失去父作用域不再创建后续成员，返回的清理也会立即运行', () => {
  const s = fork(),
    log = []
  const b = bindQuery(s, { select: () => [1, 2], key: (x) => x }, ({ key }) => {
    log.push(key)
    s.dispose()
    return () => log.push('closed')
  })
  assert.deepEqual(log, [1, 'closed'])
  assert.equal(b.size, 0)
  assert.equal(b.disposed, true)
})

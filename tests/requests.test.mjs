/** @file 拦截、默认动作和后续事件共享同一条因果链。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { EventBus, EventScope, Topic } from '../src/engine/index.ts'

test('作者请求支持按实例修改与否决。效果、延迟事件保留来源，返回值允许为假值', () => {
  const bus = new EventBus(),
    door = {},
    locked = new Topic('door:unlock')
  const part = new EventScope(bus, 'keys')
  bus.diagnostics.trace()
  part.on(
    locked,
    (e) => {
      e.data.cost = 0
      e.stop()
    },
    { target: door },
  )
  part.on(locked, (e) => e.cancel('no key'))
  const apply = (draft, e) => {
    assert.equal(bus.current, e.id)
    bus.emit('opened', draft)
    part.after(1, () => part.emit('latch', {}))
    return draft.cost
  }
  assert.equal(part.request(locked, { cost: 3 }, apply, door), 0)
  assert.equal(part.request(locked, { cost: 4 }, apply, {}), undefined)
  bus.clock.advance(1)
  const rows = bus.diagnostics.history()
  assert.deepEqual(
    rows.map((r) => r.type),
    ['door:unlock', 'opened', 'door:unlock', 'latch'],
  )
  for (const i of [1, 3]) {
    assert.equal(rows[i].parent, rows[0].id)
    assert.equal(rows[i].origin, 'keys')
  }
  assert.equal(rows[2].cancelled, 'no key')
  assert.equal(bus.current, undefined)
})
test('请求不在失效插件中生效。同步拒绝异步返回，异常或无限嵌套不污染下一次请求', () => {
  const bus = new EventBus()
  const scope = new EventScope(bus, 'addon')
  const reject = () => assert.fail()
  bus.on('exit', () => scope.dispose())
  assert.equal(scope.request('exit', {}, reject), undefined)
  assert.equal(scope.request('other', {}, reject), undefined)
  const fail = () => {
    throw Error('expected')
  }
  assert.throws(() => bus.request('crash', {}, fail), /expected/)
  assert.throws(
    () =>
      bus.request('bad', {}, async () => {
        throw Error('test')
      }),
    /同步/,
  )
  const recur = () => bus.request('again', {}, recur)
  assert.equal(recur(), undefined)
  assert.equal(bus.diagnostics.issues.at(-1).code, 'event-limit')
  assert.equal(bus.current, undefined)
  assert.equal(
    bus.request('check', {}, () => false),
    false,
  )
  assert.throws(() => bus.request('reset', {}, () => bus.restart(6)), /读档/)
  bus.restart(6)
})

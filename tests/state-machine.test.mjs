import test from 'node:test'
import assert from 'node:assert/strict'
import { World, StateMachine, EventBus, EventScope } from '../src/engine/index.ts'

function host() {
  return new EventScope(new EventBus(), 'test')
}
function duty(scope = host(), history = [], extra = {}) {
  const hooks = {
    bind(f, restoring) {
      history.push((restoring ? 'restore ' : 'bind ') + f.state)
      f.scope.own(() => history.push('release ' + f.state))
      f.scope.on('user:call', () => history.push('heard ' + f.state))
    },
    enter(f) {
      history.push('enter ' + f.state)
    },
    exit(f) {
      history.push('exit ' + f.state)
    },
  }
  return new StateMachine(scope, {
    id: 'watch',
    initial: 'shift',
    states: {
      shift: {
        ...hooks,
        initial: 'walk',
        rules: [
          { on: 'bell', to: 'rest' },
          { after: 4, to: 'rest' },
        ],
      },
      walk: {
        ...hooks,
        parent: 'shift',
        rules: [
          { on: 'bell', to: 'look', when: (_, p) => p === 'near' },
          { after: 1, to: 'look' },
        ],
      },
      look: { ...hooks, parent: 'shift', rules: [{ after: 0.5, to: 'walk' }] },
      rest: { ...hooks, rules: [{ on: 'dawn', to: 'shift' }] },
    },
    ...extra,
  })
}
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' != ' + b)

test('叶节点优先消费信号，父行为跨兄弟节点保留，进入和释放的顺序对称', () => {
  const scope = host(),
    history = [],
    machine = duty(scope, history)
  assert.deepEqual(history, ['bind shift', 'enter shift', 'bind walk', 'enter walk'])
  const parent = machine.active('shift').scope
  machine.step(0.25)
  history.length = 0
  machine.send('bell', 'near')
  assert.deepEqual(history, ['exit walk', 'release walk', 'bind look', 'enter look'])
  assert.deepEqual(machine.path, ['shift', 'look'])
  assert.equal(machine.active('shift').elapsed, 0.25)
  assert.equal(machine.elapsed, 0)
  assert.equal(machine.active('shift').scope, parent)
  history.length = 0
  scope.emit('user:call', {})
  assert.deepEqual(history, ['heard shift', 'heard look'])
  machine.send('bell')
  assert.equal(machine.state, 'rest')
  assert.ok(parent.disposed)
  assert.deepEqual(history.slice(2), [
    'exit look',
    'release look',
    'exit shift',
    'release shift',
    'bind rest',
    'enter rest',
  ])
  machine.send('dawn')
  machine.step(0.2)
  machine.go('walk')
  assert.equal(machine.elapsed, 0.2)
  machine.go('shift', {}, true)
  assert.equal(machine.active('shift').elapsed, 0)
  scope.dispose()
  assert.ok(machine.scope.disposed)
  const before = history.slice()
  machine.go('rest')
  machine.step(10)
  assert.deepEqual(history, before)
})
test('跨越多个时间边界时积累余量，30、60、144Hz 和一整步的入场序列相同', () => {
  const histories = []
  for (const rate of [1, 30, 60, 144]) {
    const h = [],
      m = duty(host(), h)
    for (let n = 0; n < rate; n++) m.step(3.3 / rate)
    assert.equal(m.state, 'walk')
    close(m.elapsed, 0.3)
    close(m.active('shift').elapsed, 3.3)
    m.step(1.7)
    assert.equal(m.state, 'rest')
    close(m.elapsed, 1)
    histories.push(h)
  }
  for (const h of histories) assert.deepEqual(h, histories[0])
})
test('拦截器可以取消、重定向或发起后续转换。切换完成之前不递归执行下一个', () => {
  const owner = host(),
    changes = []
  owner.on('state:change', (e) => changes.push(e.data.to))
  const m = duty(owner)
  const off = owner.on('state:before', (e) => e.cancel())
  m.step(0.3)
  m.send('bell', 'near')
  assert.equal(m.elapsed, 0.3)
  off()
  owner.on('state:before', (e) => {
    if (e.data.to === 'look') {
      e.data.to = 'rest'
      m.send('dawn')
    }
  })
  m.send('bell', 'near')
  assert.deepEqual(changes, ['walk', 'rest', 'walk'])
  assert.deepEqual(owner.diagnostics.issues, [])
})
test('场景存档恢复每层时间与黑板，读档只重新绑定，不重放一次性进退场', () => {
  const room = { id: 'pier', spawn: { x: 30, y: 40 } }
  const w = new World([room])
  const h = []
  const create = () => duty(w.scene, h, { phases: ['world'], snapshots: w.snapshots })
  let m = create()
  m.memory.set('hint', { level: 2 })
  w.step(1.2, new Set(), new Set())
  const save = JSON.parse(JSON.stringify(w.save()))
  m.go('rest')
  m.memory.delete('hint')
  assert.ok(w.restore(save))
  h.length = 0
  m = create()
  assert.deepEqual(h, ['restore shift', 'restore look'])
  assert.deepEqual(m.memory.get('hint'), { level: 2 })
  close(m.elapsed, 0.2)
  close(m.active('shift').elapsed, 1.2)
  w.step(0.4, new Set(), new Set())
  assert.equal(m.state, 'walk')
  close(m.elapsed, 0.1)
  const clean = m.save()
  for (const bad of [
    { times: [-1, 0.1] },
    { times: [0, 0.1] },
    { states: ['walk', 'walk'] },
    { memory: { bad: NaN } },
    { version: 10 },
  ]) {
    assert.equal(m.restore({ ...clean, ...bad }), false)
    assert.deepEqual(m.save(), clean)
  }
})

test('无效父子关系、目标和等待时间在安装前报错，不留半个控制器', () => {
  const owner = host(),
    before = owner.size
  for (const states of [
    { a: { rules: [{ to: 'no' }] } },
    { a: { rules: [{ to: 'a', after: NaN }] } },
    { a: { parent: 'b' } },
    { a: { initial: 'b' }, b: {} },
    { a: { initial: 'b', parent: 'b' }, b: { initial: 'a', parent: 'a' } },
  ]) {
    assert.throws(() => new StateMachine(owner, { id: 'bad', initial: 'a', states }), RangeError)
    assert.equal(owner.size, before)
  }
})
test('失败的绑定撤销局部监听。坏条件、异步回调和重入不会让下一次有效转换失效', () => {
  const owner = host(),
    heard = []
  const m = new StateMachine(owner, {
    id: 'fault',
    initial: 'a',
    states: {
      a: {
        bind(f) {
          f.scope.on('user:test', () => heard.push('bad'))
          throw Error('binding')
        },
        enter(f) {
          f.scope.on('user:test', () => heard.push('ok'))
        },
        update(f) {
          f.machine.step(1)
        },
        rules: [
          { to: 'b', when: async () => true },
          {
            to: 'b',
            when() {
              throw Error('check')
            },
          },
          { to: 'b', on: 'ok' },
        ],
      },
      b: {},
    },
  })
  owner.emit('user:test', {})
  assert.deepEqual(heard, ['ok'])
  m.step(0.5)
  assert.equal(m.state, 'a')
  assert.ok(owner.diagnostics.issues.length >= 4)
  m.send('ok')
  assert.equal(m.state, 'b')
  const stop = owner.on('state:before', (e) => {
    e.data.to = 'no'
  })
  m.go('a')
  assert.equal(m.state, 'b')
  assert.throws(() => m.go('no'), /未知/)
  stop()
  m.go('a')
  assert.equal(m.state, 'a')
})
test('零时长互切被限制，回调里发送的信号不会无限递归，也不影响独立机器', () => {
  const o = host()
  const m = new StateMachine(o, {
    id: 'loop',
    initial: 'a',
    states: { a: { rules: [{ to: 'b' }] }, b: { rules: [{ to: 'a' }] } },
  })
  m.step(0.01)
  assert.match(o.diagnostics.issues.at(-1).message, /128/)
  const a = duty(o)
  a.step(1.3)
  assert.equal(a.state, 'look')
  close(a.elapsed, 0.3)
})
test('退出与清理函数可以派发下一个指令，源分支释放完成后才执行', () => {
  const o = host(),
    log = []
  const m = new StateMachine(o, {
    id: 'nested',
    initial: 'a',
    states: {
      a: {
        bind(f) {
          f.scope.own(() => f.machine.send('after'))
        },
        exit() {
          log.push('exit')
        },
      },
      b: {
        enter() {
          log.push('second')
        },
        rules: [{ to: 'c', on: 'after' }],
      },
      c: {
        enter() {
          log.push('third')
        },
      },
    },
  })
  m.go('b')
  assert.equal(m.state, 'c')
  assert.deepEqual(log, ['exit', 'second', 'third'])
})

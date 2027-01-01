import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Input, Lifetime, defaultButtons, defaultKeys } from '../src/engine/index.ts'

function pad(ids = [], x = 0, y = 0, mapping = 'standard') {
  return {
    mapping,
    connected: true,
    axes: [x, y],
    buttons: Array.from({ length: 20 }, (_, n) => ({ pressed: ids.includes(n) })),
  }
}
function host(t) {
  const view = new EventTarget()
  const doc = Object.assign(new EventTarget(), { hasFocus: () => true, hidden: false })
  let players = []
  const controller = { getGamepads: () => players }
  class Element {
    matches() {
      return false
    }
  }
  for (const [k, v] of Object.entries({
    window: view,
    document: doc,
    HTMLElement: Element,
    navigator: controller,
  })) {
    const prev = Object.getOwnPropertyDescriptor(globalThis, k)
    Object.defineProperty(globalThis, k, { configurable: true, value: v })
    t.after(() =>
      prev ? Object.defineProperty(globalThis, k, prev) : Reflect.deleteProperty(globalThis, k),
    )
  }
  const input = new Input(() => {})
  const scope = new Lifetime('scene')
  t.after(() => {
    scope.dispose()
    input.dispose()
  })
  function send(type, code, props = {}) {
    const { target, ...rest } = props
    const e = Object.assign(new Event(type, { cancelable: true }), { code, ...rest })
    if (target) Object.defineProperty(e, 'target', { value: target })
    view.dispatchEvent(e)
    return e.defaultPrevented
  }
  return {
    input,
    scope,
    doc,
    controller,
    down: (code, p) => send('keydown', code, p),
    up: (code) => send('keyup', code),
    poll: (...p) => {
      players = p
      input.poll(1 / 60)
      return input.pressed
    },
  }
}
const set = (...args) => new Set(args)

test('键盘与标准手柄使用同一优先级，撤销顺序不影响被遮蔽的映射', (t) => {
  const { input, down, up, poll } = host(t)
  assert.ok(Object.isFrozen(defaultButtons) && Object.isFrozen(defaultKeys))
  assert.equal(input.keyFor('ok'), 'KeyZ')
  assert.equal(input.buttonFor('ok'), 0)
  assert.equal(input.device, 'keyboard')
  const equipped = { keys: { KeyJ: 'ok', KeyZ: null }, buttons: { 6: 'ok', 0: null } }
  const trigger = input.bindControls({ keys: { KeyJ: 'throw' }, buttons: { 6: 'throw' } }, 5)
  const prefs = input.bindControls(equipped, -100)
  equipped.buttons[6] = 'leak'
  equipped.keys.KeyZ = 'leak'
  assert.equal(input.keyFor('ok'), 'Enter')
  assert.equal(input.buttonFor('ok'), undefined)
  assert.ok(!down('KeyZ'))
  assert.ok(down('KeyJ'))
  assert.deepEqual(poll(pad([6])), set('throw'))
  assert.equal(input.device, 'gamepad')
  input.endStep()
  up('KeyJ')
  assert.deepEqual(input.held, set('throw'))
  trigger()
  trigger()
  assert.deepEqual(input.held, set())
  assert.equal(input.buttonFor('ok'), 6)
  assert.equal(input.keyFor('ok'), 'KeyJ')
  assert.deepEqual(poll(pad([6])), set())
  poll(pad())
  assert.deepEqual(poll(pad([6])), set('ok'))
  input.endStep()
  const cover = input.bindControls({ buttons: { 6: 'dash' }, keys: { KeyJ: 'dash' } })
  prefs()
  assert.equal(input.keyFor('dash'), 'KeyJ')
  assert.equal(input.buttonFor('dash'), 6)
  assert.equal(input.keyFor('ok'), 'KeyZ')
  cover()
  assert.equal(input.keyFor('dash'), undefined)
  assert.equal(input.buttonFor('dash'), undefined)
  assert.deepEqual(poll(pad([6])), set())
})

test('同一动作在多个按钮、十字键与摇杆之间交接时没有虚假确认，独立摇杆不共享回差', (t) => {
  const { input, poll, controller } = host(t)
  assert.deepEqual(poll(pad([2, 12]), pad([], 0.48)), set('menu', 'up'))
  input.endStep()
  assert.deepEqual(poll(pad([3], 0, -0.7), pad([], 0.48)), set())
  assert.deepEqual(input.held, set('menu', 'up'))
  assert.deepEqual(poll(pad([], 0, -0.37), pad([], 0.9)), set('right'))
  assert.deepEqual(input.held, set('right', 'up'))
  input.endStep()
  // 第二个手柄断开。第一个手柄从未向右超过按下阈值。
  assert.deepEqual(poll(pad([], 0.43), null), set())
  assert.deepEqual(input.held, set())
  poll(pad([0]))
  input.endStep()
  poll(null, pad([0]))
  assert.deepEqual(input.held, set('ok'))
  assert.deepEqual(input.pressed, set())
  controller.getGamepads = () => {
    throw new Error('no access')
  }
  assert.doesNotThrow(() => input.poll(0))
  assert.deepEqual(input.held, set())
})

test('拒绝无效按键、下标和优先级，已按下键不受部分失败影响', (t) => {
  const { input, down, poll } = host(t)
  down('KeyZ')
  for (const bad of [-1, 1.1, '01', 'no', 64, Infinity, NaN]) {
    assert.throws(() => input.bindControls({ keys: { KeyZ: null }, buttons: { [bad]: 'dash' } }))
  }
  for (const bad of ['', 'pad:1', ' ']) assert.throws(() => input.bindKey(bad, 'action'))
  for (const a of [0, '', true, {}, undefined])
    assert.throws(() => input.bindControls({ buttons: { 1: a } }))
  assert.throws(() => input.bindControls({ keys: { KeyZ: 'move' } }, NaN))
  assert.equal(input.keyFor('ok'), 'KeyZ')
  assert.deepEqual(input.held, set('ok'))
  assert.deepEqual(poll(pad([0])), set('ok'))
  input.dispose()
  assert.throws(() => input.bindControls({}), /卸载/)
})

test('实体按下沿优先交给活动窗口，忽略编辑框、输入法、快捷键、脚本与长按重复', (t) => {
  const { input, scope, down, up, poll } = host(t)
  const events = []
  const old = input.interceptStroke(scope, (s) => {
    events.push('old')
    return true
  })
  const dialog = new Lifetime('capture')
  const release = input.interceptStroke(dialog, (s) => {
    events.push(s)
    return true
  })
  down('KeyT', { isComposing: true })
  down('KeyQ', { ctrlKey: true })
  down('KeyX', { altKey: true })
  down('KeyA', { metaKey: true })
  down('KeyJ', { repeat: true })
  down('KeyH', { target: Object.assign(new HTMLElement(), { isContentEditable: true }) })
  down('KeyM', { target: Object.assign(new HTMLElement(), { matches: () => true }) })
  input.set('external', 'step')
  input.set('external')
  input.tap('custom')
  assert.deepEqual(events, [])
  input.endStep()
  assert.ok(down('KeyK'))
  up('KeyK')
  assert.deepEqual(poll(pad([0])), set())
  assert.deepEqual(poll(pad([0])), set())
  assert.deepEqual(events, [
    { device: 'keyboard', code: 'KeyK', action: undefined },
    { device: 'gamepad', button: 0, action: 'ok' },
  ])
  dialog.dispose()
  release()
  down('KeyZ')
  assert.equal(events.at(-1), 'old')
  old()
  down('KeyX')
  assert.deepEqual(input.pressed, set('back'))
  input.endStep()
  assert.deepEqual(poll(pad([0])), set())
  poll()
  assert.deepEqual(poll(pad([0])), set('ok'))
})

test('脚本和解除输入锁不会改变设备提示，来自不同来源的按键独立释放', (t) => {
  const { input, down, poll, scope } = host(t)
  const key = new EventTarget()
  key.setPointerCapture = () => {}
  input.bindButton(key, 'ok')
  poll(pad([0]))
  input.endStep()
  input.set('bot', 'auto')
  input.tap('macro')
  assert.equal(input.device, 'gamepad')
  const pause = input.lock()
  down('KeyJ')
  poll(pad([1]))
  pause()
  assert.deepEqual(poll(pad([1])), set())
  assert.equal(input.device, 'gamepad')
  key.dispatchEvent(Object.assign(new Event('pointerdown'), { button: 0, pointerId: 7 }))
  assert.equal(input.device, 'touch')
  down('KeyZ')
  assert.equal(input.device, 'keyboard')
  key.dispatchEvent(Object.assign(new Event('pointerup'), { button: 0, pointerId: 7 }))
  assert.deepEqual(input.held, set('ok'))
  assert.ok(!scope.diagnostics.issues.length)
})

test('失效接管层不会泄漏。发生异常时只消费当次操作并报告来源', (t) => {
  const { input, scope, down, poll } = host(t)
  const count = scope.size
  input.interceptStroke(scope, () => {
    throw Error('oops')
  })
  down('KeyZ')
  assert.deepEqual(input.held, set())
  assert.equal(scope.size, count)
  assert.equal(scope.diagnostics.issues[0].owner, 'scene')
  const stop = input.interceptStroke(scope, () => false)
  poll(pad([0]))
  assert.deepEqual(input.held, set('ok'))
  input.dispose()
  assert.equal(scope.size, count)
  stop()
})

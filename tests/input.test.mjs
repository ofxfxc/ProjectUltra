import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gamepadActions, padDirection, MenuRepeat, Game } from '../src/engine/index.ts'
import { Input } from '../src/engine/input.ts'
import { Practice } from '../src/player/practice.ts'
import { project } from '../src/example/project.ts'
const none = new Set()
const keys = (...ks) => new Set(ks)

test('标准手柄左右摇杆死区有回差，按键与另一只手柄合并且断开时释放', () => {
  const pad = (x, y, ...buttons) => ({
    mapping: 'standard',
    axes: [x, y],
    connected: true,
    buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: buttons.includes(i) })),
  })
  const read = (p, prev = none) => gamepadActions(p, prev)
  assert.deepEqual(read([pad(0, 0, 4, 5)]), keys('next', 'previous'))
  assert.deepEqual(read([pad(0.43, 0)]), none)
  const held = read([null, pad(0.93, -0.85, 0, 1), pad(0, 0, 9)])
  assert.deepEqual(held, keys('right', 'up', 'ok', 'back', 'pause'))
  assert.deepEqual(read([pad(0.42, 0, 12)], held), keys('up', 'right'))
  assert.deepEqual(read([pad(0.22, 0)], held), none)
  assert.deepEqual(read([{ ...pad(1, 0), connected: false }]), none)
  assert.deepEqual(read([{ ...pad(1, 0), mapping: '' }]), none)
})
test('方向盘中央停步、八向滑动和越界容错', () => {
  assert.deepEqual(padDirection(0.1, -0.06), { x: undefined, y: undefined })
  assert.deepEqual(padDirection(-0.8, -0.6), { x: 'left', y: 'up' })
  assert.deepEqual(padDirection(0.7, 0.25), { x: 'right', y: undefined })
  assert.deepEqual(padDirection(0.95, 3.1), { x: undefined, y: 'down' })
})
test('仅重复方向键。松开、重新按下或退出菜单会清空计时', () => {
  const repeat = new MenuRepeat()
  const held = keys('right', 'ok')
  const sample = (dt, keys, press = new Set()) => {
    repeat.step(dt, keys, press)
    return press
  }
  assert.deepEqual(sample(0.25, held), none)
  assert.deepEqual(sample(0.1, held), keys('right'))
  assert.deepEqual(sample(0.12, held), keys('right'))
  sample(0.016, none)
  assert.deepEqual(sample(0.2, held), none)
  repeat.clear()
  assert.deepEqual(sample(0.22, held), none)
})
test('练习长按 X 慢移，短按切换，暂停取消尚未松开的短按', () => {
  const p = new Practice(() => new Game(project).encounter('maestro'))
  const x = keys('back')
  p.step(0.19, x, x)
  p.step(0.15, x, none)
  p.step(0.01, none, none)
  assert.equal(p.index, 0)
  p.step(0.06, x, x)
  p.step(0.01, none, none)
  assert.equal(p.index, 1)
  p.step(0.06, x, x)
  p.cancelInput()
  p.step(0.02, none, none)
  assert.equal(p.index, 1)
  p.step(0.01, none, keys('previous'))
  assert.equal(p.index, 0)
  p.step(0.01, none, keys('previous'))
  assert.equal(p.index, project.encounters.maestro.waves.length - 1)
})

test('连续重开联合练习时从新战斗准备，不把上一轮选令、生命与回合写回剧情', () => {
  const world = new Game(project)
  const before = world.save()
  const practice = new Practice(() => world.encounter('warden'))
  const sent = []
  for (let i = 0; i < 3; i++) {
    practice.cycle(i === 0 ? -1 : 0)
    assert.equal(practice.index, 4)
    const arena = practice.arena
    while (arena.remaining) practice.step(1 / 60, none, none)
    sent.push(arena.emitted)
  }
  assert.deepEqual(sent, [115, 115, 115])
  assert.deepEqual(world.save(), before)
  practice.cycle(1)
  assert.equal(practice.index, 0)
})

function inputHost(t) {
  const view = new EventTarget()
  for (const [key, value] of Object.entries({
    window: view,
    document: new EventTarget(),
    HTMLElement: class {},
    Element: class {},
  })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    t.after(() =>
      old ? Object.defineProperty(globalThis, key, old) : Reflect.deleteProperty(globalThis, key),
    )
    Object.defineProperty(globalThis, key, { value, configurable: true })
  }
  return view
}

test('按钮同时支持持续按住、浏览器单独点击和键盘激活，兼容点击不重复发射', (t) => {
  inputHost(t)
  let taps = 0
  const input = new Input(() => taps++)
  const node = new EventTarget()
  node.setPointerCapture = () => {}
  input.bindButton(node, 'ok')
  const fire = (name, detail = 1) =>
    node.dispatchEvent(
      Object.assign(new Event(name, { cancelable: true }), { button: 0, pointerId: 2, detail }),
    )
  fire('pointerdown')
  assert.deepEqual(input.held, keys('ok'))
  input.endStep()
  fire('pointerup')
  fire('lostpointercapture')
  fire('click')
  assert.deepEqual(input.held, none)
  assert.deepEqual(input.pressed, none)
  assert.equal(taps, 1)
  fire('click')
  assert.deepEqual(input.pressed, keys('ok'))
  input.endStep()
  fire('click', 0)
  assert.deepEqual(input.pressed, keys('ok'))
  assert.equal(taps, 3)
  input.suspend(true)
  fire('click')
  assert.deepEqual(input.pressed, none)
  input.suspend(false)
  input.dispose()
  fire('click')
  assert.equal(taps, 3)
})

test('触屏兼容点击只消耗一次，拖出后未到的点击不会长期吞掉后续操作', (t) => {
  inputHost(t)
  const input = new Input(() => {})
  const button = new EventTarget()
  button.setPointerCapture = () => {}
  input.bindButton(button, 'back')
  const send = (type, timeStamp, pointerId, detail = 1) => {
    const event = Object.assign(new Event(type), { button: 0, pointerId, detail })
    Object.defineProperty(event, 'timeStamp', { value: timeStamp })
    button.dispatchEvent(event)
  }
  send('pointerdown', 10, 2)
  input.endStep()
  send('pointerup', 30, 2)
  // WebKit 可把触摸后的点击报为另一个鼠标指针。
  send('click', 335, 1)
  assert.deepEqual(input.pressed, none)
  send('click', 336, 1)
  assert.deepEqual(input.pressed, keys('back'))
  send('pointerdown', 410, 3)
  send('pointerup', 450, 3)
  input.endStep()
  send('click', 455, -1, 0)
  assert.deepEqual(input.pressed, keys('back'))
  input.endStep()
  send('click', 1200, 1)
  assert.deepEqual(input.pressed, keys('back'))
  assert.deepEqual(input.held, none)
  input.dispose()
})

test('脚本动作保留设备提示，指定来源的无指针点击会更新提示，但不越过输入锁', (t) => {
  inputHost(t)
  const input = new Input(() => {})
  input.tap('menu', 'gamepad')
  input.tap('up')
  assert.equal(input.device, 'gamepad')
  const unlock = input.lock()
  input.tap('left', 'touch')
  assert.equal(input.device, 'gamepad')
  assert.deepEqual(input.pressed, none)
  unlock()
  input.tap('left', 'touch')
  assert.equal(input.device, 'touch')
  assert.deepEqual(input.pressed, keys('left'))
  assert.deepEqual(input.held, none)
  input.dispose()
})

test('房间、插件可乱序解绑键位，切换时不会卡键或影响同时按下的其他来源', (t) => {
  const view = inputHost(t)
  const input = new Input(() => {})
  const down = (code, props = {}) =>
    view.dispatchEvent(Object.assign(new Event('keydown', { cancelable: true }), { code, ...props }))
  const stop = input.bindKey('KeyZ', 'jump')
  down('KeyZ')
  assert.deepEqual(input.held, keys('jump'))
  input.set('stick', 'jump')
  const last = input.bindKey('KeyZ', null)
  input.set('stick')
  assert.deepEqual(input.held, none)
  assert.equal(down('KeyZ'), true)
  const reset = input.bindKey('KeyZ', 'spell')
  assert.equal(down('KeyZ', { altKey: true }), true)
  down('KeyZ')
  stop()
  last()
  last()
  assert.deepEqual(input.held, keys('spell'))
  reset()
  assert.deepEqual(input.held, none)
  down('KeyZ')
  assert.deepEqual(input.held, keys('ok'))
  input.dispose()
  down('KeyZ')
  assert.deepEqual(input.held, none)
})

function surfaceTarget() {
  const captured = new Set()
  const pad = Object.assign(new EventTarget(), {
    getBoundingClientRect: () => ({ left: 40, top: 5, width: 80, height: 40 }),
    setPointerCapture: (n) => captured.add(n),
    releasePointerCapture: (n) => captured.delete(n),
    hasPointerCapture: (n) => captured.has(n),
  })
  function point(type, pointerId, dx = 0, dy = 0, button = 0) {
    const event = new Event(type, { cancelable: true })
    pad.dispatchEvent(Object.assign(event, { pointerId, button, clientX: 80 + dx, clientY: 25 + dy }))
    return event.defaultPrevented
  }
  return { pad, point, captured }
}

test('滑动连续换向、双指和键盘可并用，解除或取消只松开相应来源', (t) => {
  const view = inputHost(t)
  const input = new Input(() => {})
  const a = surfaceTarget(),
    b = surfaceTarget()
  const drop = input.bindPad(a.pad)
  const stop = input.bindPad(b.pad, (x, y, box, event) => {
    assert.equal(box.width, 80)
    assert.equal(event.pointerId, 4)
    return { x: x > 0 ? 'dash' : 'left', y: y < 0 ? 'block' : undefined }
  })
  assert.equal(a.point('pointerdown', 1, -30, 0, 2), false)
  assert.equal(a.point('pointerdown', 1, -30, 0), true)
  a.point('pointermove', 1, -30, -15)
  assert.deepEqual(input.held, keys('up', 'left'))
  a.point('pointerdown', 2, 30)
  a.point('pointermove', 1)
  assert.deepEqual(input.held, keys('right'))
  view.dispatchEvent(Object.assign(new Event('keydown'), { code: 'ArrowRight' }))
  b.point('pointerdown', 4, 22, -2)
  drop()
  drop()
  assert.deepEqual(input.held, keys('right', 'dash', 'block'))
  assert.equal(a.captured.size, 0)
  assert.equal(b.captured.size, 1)
  view.dispatchEvent(Object.assign(new Event('keyup'), { code: 'ArrowRight' }))
  b.point('pointermove', 4, -30)
  assert.deepEqual(input.held, keys('left'))
  b.point('pointercancel', 4)
  assert.deepEqual(input.held, none)
  stop()
  assert.equal(b.point('pointerdown', 4, 15), false)
  input.dispose()
})

test('锁定、失焦、替换和释放后旧拖动不能重新开启，空画面会放开捕获', (t) => {
  const view = inputHost(t)
  const input = new Input(() => {})
  const { pad, point, captured } = surfaceTarget()
  const first = input.bindPad(pad)
  point('pointerdown', 8, 33)
  const next = input.bindPad(pad, () => ({ x: 'hop' }))
  first()
  assert.deepEqual(input.held, none)
  for (const cancel of [
    () => input.clear(),
    () => input.lock()(),
    () => view.dispatchEvent(new Event('blur')),
  ]) {
    point('pointerdown', 8, 30, 0)
    assert.ok(input.held.has('hop'))
    cancel()
    point('pointermove', 8, 36, 10)
    assert.deepEqual(input.held, none)
    assert.equal(captured.size, 0)
  }
  point('pointerdown', 8, 35)
  point('lostpointercapture', 8)
  assert.deepEqual(input.held, none)
  point('pointerdown', 8, 35)
  pad.getBoundingClientRect = () => ({ width: 0, height: 0 })
  point('pointermove', 8)
  assert.equal(captured.size, 0)
  assert.deepEqual(input.held, none)
  next()
  input.dispose()
  assert.throws(() => input.bindPad(pad), /卸载/)
})

test('旋转设备时只释放发生位移或形变的面板，键盘仍可用', (t) => {
  const view = inputHost(t)
  const input = new Input(() => {})
  const left = surfaceTarget()
  const right = surfaceTarget()
  input.bindPad(left.pad)
  input.bindPad(right.pad)
  view.dispatchEvent(Object.assign(new Event('keydown'), { code: 'ArrowUp' }))
  left.point('pointerdown', 6, -30)
  right.point('pointerdown', 7, 30)
  view.dispatchEvent(new Event('resize'))
  assert.deepEqual(input.held, keys('up', 'left', 'right'))
  left.pad.getBoundingClientRect = () => ({ left: 42, top: 5, width: 80, height: 40 })
  view.dispatchEvent(new Event('resize'))
  left.point('pointermove', 6, -30)
  assert.deepEqual(input.held, keys('up', 'right'))
  assert.equal(left.captured.size, 0)
  right.pad.getBoundingClientRect = () => ({ left: 40, top: 5, width: 40, height: 80 })
  view.dispatchEvent(new Event('resize'))
  assert.deepEqual(input.held, keys('up'))
  input.dispose()
})

test('每根指针只结束一次，主动清空、失焦、丢失捕获和卸载都会回正', (t) => {
  const view = inputHost(t)
  const input = new Input(() => {})
  const { pad, point, captured } = surfaceTarget()
  const ends = []
  const bind = () => input.bindPad(pad, undefined, (id) => ends.push(id))
  const off = bind()
  point('pointerdown', 1, -35)
  point('pointerup', 1)
  point('lostpointercapture', 1)
  point('pointerdown', 2, -34)
  point('pointercancel', 2)
  point('pointerdown', 3, -33)
  point('lostpointercapture', 3)
  point('pointerdown', 4, -32)
  view.dispatchEvent(new Event('blur'))
  point('pointerdown', 5, -31)
  input.clear()
  point('pointerdown', 6, -30)
  bind()
  off()
  point('pointerdown', 7, -29)
  point('pointerdown', 8, 29)
  input.dispose()
  assert.deepEqual(ends, [1, 2, 3, 4, 5, 6, 7, 8])
  assert.equal(captured.size, 0)
  assert.equal(input.held.size, 0)
})

test('作者回中代码抛错时仍释放同一方向盘的其他手指与键盘', (t) => {
  const view = inputHost(t)
  const input = new Input(() => {})
  const { pad, point, captured } = surfaceTarget()
  const faults = []
  view.reportError = (err) => faults.push(err.message)
  input.bindPad(pad, undefined, (id) => {
    if (id === 1) throw Error('knob')
  })
  point('pointerdown', 1, 32)
  point('pointerdown', 2, 0, -19)
  view.dispatchEvent(Object.assign(new Event('keydown'), { code: 'KeyZ' }))
  input.clear()
  assert.deepEqual(input.held, none)
  assert.equal(captured.size, 0)
  assert.deepEqual(faults, ['knob'])
  input.dispose()
})

/** @file 宿主窗口、玩家操作和平台状态叠加时，只有相应来源才能撤销暂停。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Player } from '../src/player/index.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { fresh } from '../src/maker/defaults.ts'
import { modal } from '../starter/src/dialog.ts'

function create(t) {
  let raf
  const clicks = []
  const pad = {
    buttons: [{ value: 0, pressed: false }],
    axes: [0, 0],
    connected: true,
    mapping: 'standard',
  }
  const fake = {
    window: new EventTarget(),
    document: Object.assign(new EventTarget(), { hidden: false, hasFocus: () => true }),
    navigator: { getGamepads: () => [pad] },
    HTMLElement: class {},
    requestAnimationFrame(cb) {
      raf = cb
      return 0
    },
    cancelAnimationFrame() {
      raf = undefined
    },
  }
  let p
  t.after(() => p?.dispose())
  for (const [k, value] of Object.entries(fake)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, k)
    Object.defineProperty(globalThis, k, { value, configurable: true })
    t.after(() =>
      old ? Object.defineProperty(globalThis, k, old) : Reflect.deleteProperty(globalThis, k),
    )
  }
  const ink = {
    save() {},
    restore() {},
    fillRect() {},
    fillText(s) {
      clicks.push(s)
    },
    measureText(s) {
      return { width: s.length * 8 }
    },
  }
  const canvas = Object.assign(new EventTarget(), { getContext: () => ink })
  p = new Player(canvas, makeGame(fresh()), { drawMap() {} })
  const event = (target, type, data = {}) =>
    target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), data))
  return { p, frame: (time) => raf?.(time), canvas, clicks, event, pad }
}

test('同名占用、手动暂停和对话框互不覆盖。取消和归还均能重复，迟到的通知不影响新场景', (t) => {
  const { p, clicks } = create(t)
  assert.throws(() => p.suspend('    '), /来源/)
  const cancel = new AbortController()
  const off = p.suspend('host', cancel.signal)
  const again = p.suspend('host')
  const another = p.suspend('log')
  assert.deepEqual(p.suspensions, ['host', 'host', 'log'])
  p.draw()
  assert.ok(clicks.includes(p.i18n.t('pause.held')))
  p.pause(false)
  assert.equal(p.paused, true)
  cancel.abort()
  off()
  p.suspend('ended', cancel.signal)()
  another()
  assert.deepEqual(p.suspensions, ['host'])
  p.pause(true)
  again()
  again()
  assert.equal(p.suspended, false)
  assert.equal(p.paused, true)
  p.paused = false
  assert.equal(p.paused, false)
  const last = new AbortController()
  const release = p.suspend('channel', last.signal)
  p.dispose()
  last.abort()
  release()
  p.suspend('late')()
  assert.deepEqual(p.suspensions, [])
})

test('逻辑帧内发起请求后不追赶积压，触屏、键盘和手动单步都不能误推进或泄漏到下一帧', (t) => {
  const { p, canvas, event, frame } = create(t)
  p.pauseOverlay = false
  let release
  let last = 0
  p.game.events.on(
    'world:step',
    () => {
      release = p.suspend('remote')
    },
    { once: true, priority: 50 },
  )
  p.game.events.on(
    'world:step',
    () => {
      last = p.frames
    },
    { priority: -20 },
  )
  p.start()
  frame(20)
  frame(121)
  assert.equal(last, 1)
  assert.equal(p.frames, 1)
  assert.equal(p.paused, true)
  p.input.suspend(false)
  p.input.tap('pause')
  p.input.set('pad', 'up')
  event(window, 'keydown', { code: 'KeyZ' })
  event(canvas, 'pointerdown', { button: 0, pointerId: 1 })
  event(canvas, 'pointermove', { pointerType: 'mouse', pointerId: 1 })
  p.stepFrame(['ok'])
  frame(500)
  assert.equal(p.frames, 1)
  assert.equal(p.input.held.size + p.input.pressed.size, 0)
  release()
  frame(25530)
  assert.equal(p.frames, 1)
  frame(25547)
  assert.equal(p.frames, 2)
  assert.equal(p.paused, false)
  assert.deepEqual(p.game.diagnostics.issues, [])
})

test('手柄在临界处按下后要先松手，旧的输入暂停和独立占用可乱序恢复', (t) => {
  const { p, pad } = create(t)
  const a = p.input.lock(),
    b = p.suspend('opening')
  p.input.suspend(true)
  a()
  a()
  p.input.suspend(false)
  p.input.tap('ok')
  assert.equal(p.input.pressed.size, 0)
  pad.buttons[0] = { value: 1, pressed: true }
  b()
  p.input.poll(1 / 60)
  assert.equal(p.input.pressed.size, 0)
  pad.buttons[0] = { value: 0, pressed: false }
  p.input.poll(1 / 60)
  pad.buttons[0] = { value: 1, pressed: true }
  p.input.poll(1 / 60)
  assert.equal(p.input.pressed.has('ok'), true)
  p.input.suspend(true)
  const next = p.suspend('open')
  next()
  p.input.tap('ok')
  assert.equal(p.input.pressed.size, 0)
  p.input.suspend(false)
  p.input.tap('ok')
  assert.equal(p.input.pressed.has('ok'), true)
})

test('窗口快速重开、切到后台、原有断点和其它窗口各自保留。浏览器拒绝显示不留下占用', (t) => {
  const { p, event } = create(t)
  const dialog = (id) => {
    const d = Object.assign(new EventTarget(), {
      id,
      open: false,
      showModal() {
        this.open = true
      },
    })
    const open = modal(p, d, { blur() {} })
    return {
      d,
      open,
      close() {
        d.open = false
        event(d, 'close')
      },
    }
  }
  const credits = dialog('credits'),
    files = dialog('files')
  credits.open()
  files.open()
  credits.d.open = false
  credits.open()
  event(credits.d, 'close')
  assert.deepEqual(p.suspensions, ['dialog/credits', 'dialog/files'])
  files.close()
  assert.equal(p.paused, true)
  credits.close()
  assert.equal(p.paused, false)
  p.pause(true)
  files.open()
  files.close()
  assert.equal(p.paused, true)
  p.pause(false)
  files.open()
  document.hidden = true
  event(document, 'visibilitychange')
  document.hidden = false
  files.close()
  assert.equal(p.paused, true)
  credits.d.showModal = () => {
    throw Error('not attached')
  }
  assert.throws(credits.open, /attached/)
  assert.equal(p.suspended, false)
})

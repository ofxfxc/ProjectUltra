import { test } from 'node:test'
import assert from 'node:assert/strict'
import { I18n, defaultButtons, defaultKeys } from '../src/engine/index.ts'
import {
  controlEvents,
  crossDirection,
  stickDirection,
  pluginKit,
  paintFaceButtons,
  faceLabels,
  PlayerControls,
  playerMessages,
  keyLabel,
  buttonLabel,
  assignKey,
  assignButton,
  controlScheme,
  controlBindings,
  keyActions,
  buttonActions,
} from '../src/player/index.ts'
import { host, pad } from './support/input.mjs'

test('改键快照独立、冲突交换，键盘和手柄预留备用键', () => {
  const first = controlScheme()
  const user = assignKey(assignKey(assignButton(first, 'ok', 1), 'back', 'KeyZ'), 'menu', 'KeyJ')
  assert.equal(first.keys.menu, 'KeyC')
  assert.equal(user.keys.ok, 'KeyX')
  assert.equal(user.buttons.back, 0)
  assert.deepEqual(controlBindings(user), {
    keys: { KeyX: 'ok', KeyZ: 'back', KeyC: null, KeyJ: 'menu' },
    buttons: { 0: 'back', 1: 'ok' },
  })
  const dup = structuredClone(user)
  dup.keys.left = 'KeyJ'
  assert.throws(() => controlScheme(dup))
  assert.throws(() => controlScheme({ ...first, buttons: { ok: 9 } }))
  for (const k of [
    'Tab',
    'ArrowLeft',
    'Escape',
    'AltLeft',
    'Backspace',
    'Enter',
    'Space',
    'ShiftLeft',
    'Bracket',
    'Key10',
    null,
    '__proto__',
  ])
    assert.throws(() => assignKey(first, 'left', k))
  for (const n of [-1, 0.5, '1', 8, 9, 10, 15, NaN, null])
    assert.throws(() => assignButton(user, 'ok', n))
  assert.throws(() => assignButton(user, 'up', 4))
  assert.throws(() => assignKey(first, 'toString', 'KeyB'))
  first.keys.menu = 'KeyL'
  assert.equal(controlScheme().keys.menu, 'KeyC')
})

test('遍历全部可分配位置，连续交换仍可用默认备用键', () => {
  let user = controlScheme()
  const letters = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ', (l) => 'Key' + l)
  const digits = Array.from('0123456789', (l) => 'Digit' + l)
  function check() {
    const changes = controlBindings(user)
    const keyboard = { ...defaultKeys, ...changes.keys }
    const buttons = { ...defaultButtons, ...changes.buttons }
    for (const action of keyActions) assert.equal(keyboard[user.keys[action]], action)
    for (const action of buttonActions) assert.equal(buttons[user.buttons[action]], action)
    assert.equal(keyboard.Enter, 'ok')
    assert.equal(keyboard.Backspace, 'back')
    assert.equal(buttons[9], 'pause')
  }
  for (const a of keyActions)
    for (const k of [...letters, ...digits, 'BracketLeft', 'BracketRight']) {
      user = assignKey(user, a, k)
      check()
    }
  for (const a of buttonActions)
    for (let n = 0; n < 8; n++) {
      user = assignButton(user, a, n)
      check()
    }
})

test('有效键位提示反映剧情覆盖、手柄字形和触控；脚本输入不切换设备', (t) => {
  const { input, scope, down, up, poll } = host(t)
  const tr = new I18n()
  const controls = new PlayerControls(input, tr)
  const show = () => {
    controls.refresh()
    return tr.resolve('{bind:key.ok=默认}/{bind:key.back=返回}/{bind:key.menu=菜单}')
  }
  assert.equal(show(), 'Z/X/C')
  controls.configure(assignKey(controlScheme(), 'ok', 'KeyJ'))
  down('KeyJ')
  assert.equal(show(), 'J/X/C')
  const v = tr.version
  controls.configure(assignButton(controls.scheme, 'menu', 6))
  assert.equal(show(), 'J/X/C')
  assert.equal(tr.version, v)
  assert.ok(input.held.has('ok'))
  const temp = input.bindKey('KeyJ', 'boss')
  assert.ok(!input.held.has('ok'))
  assert.equal(show(), '↵/X/C')
  assert.equal(controls.label('boss'), 'J')
  temp()
  up('KeyJ')
  assert.equal(show(), 'J/X/C')
  poll(pad([0]))
  assert.equal(show(), 'A/B/L2')
  controls.configure({ ...controls.scheme, faces: 'BAYX' })
  assert.equal(show(), 'B/A/L2')
  controls.configure({ ...controls.scheme, faces: 'symbols' })
  assert.equal(show(), '×/○/L2')
  assert.throws(() => controls.configure({ ...controls.scheme, faces: 'none' }))
  const out = controls.scheme
  out.keys.ok = 'oops'
  assert.equal(controls.scheme.keys.ok, 'KeyJ')
  input.tap('ok')
  input.set('auto', 'ok')
  assert.equal(show(), '×/○/L2')
  const surface = new EventTarget()
  input.bindButton(surface, 'back')
  surface.dispatchEvent(new Event('click'))
  assert.equal(show(), 'Z/X/C')
  const custom = tr.bindFields(scope)
  custom({ 'key.ok': '击' })
  down('KeyJ')
  assert.equal(show(), '击/X/C')
  custom({})
  assert.equal(show(), 'J/X/C')
  controls.dispose()
  controls.dispose()
  assert.equal(input.keyFor('ok'), 'KeyZ')
  assert.equal(show(), '默认/返回/菜单')
  assert.throws(() => controls.configure(controlScheme()))
})

test('移动提示跟随触屏样式、语言包与手柄，切回键盘保留原句的缺省文字', (t) => {
  const { input, scope, down, up, poll } = host(t)
  const tr = new I18n('zh-CN', playerMessages)
  const controls = new PlayerControls(input, tr)
  const hint = () => tr.t('soul.free')
  assert.match(hint(), /^方向键移动/)
  const before = input.bindingVersion
  input.useDevice('touch')
  input.useDevice('touch')
  assert.equal(input.bindingVersion, before + 1)
  assert.equal(input.pressed.size, 0)
  assert.equal(input.held.size, 0)
  controls.refresh()
  assert.match(hint(), /^十字键移动/)
  controls.configure({ ...controls.scheme, touch: 'joystick' })
  assert.match(hint(), /^摇杆移动/)
  assert.match(tr.t('soul.guard'), /^摇杆/)
  tr.use('en')
  assert.match(hint(), /with the joystick/)
  tr.use('ja')
  assert.match(hint(), /^スティックで/)
  const replace = tr.overlay({ ja: { 'controls.move.joystick': 'レバー' } }, scope)
  controls.refresh()
  assert.match(hint(), /^レバーで/)
  const v = tr.version
  controls.refresh()
  assert.equal(tr.version, v)
  replace()
  controls.refresh()
  assert.match(hint(), /^スティックで/)
  tr.use('en')
  poll(pad([0]))
  controls.refresh()
  assert.match(hint(), /left stick or D-pad/)
  const over = tr.bindFields(scope)
  over({ 'key.move': 'wind' })
  assert.match(hint(), /with wind/)
  poll(pad([]))
  down('KeyZ')
  controls.refresh()
  over({})
  assert.equal(hint(), 'Move with arrows. Graze bullets for TP.')
  assert.equal(tr.t('soul.guard'), 'Face incoming bullets with the arrow keys')
  up('KeyZ')
  input.useDevice('touch')
  controls.refresh()
  controls.dispose()
  assert.equal(tr.resolve('{bind:key.move=move}'), 'move')
  assert.throws(() => input.useDevice('bad'))
})

test('缺失或含控制符的移动名称只回退该提示，触控确认标签仍生效', (t) => {
  const { input } = host(t)
  const tr = new I18n()
  const controls = new PlayerControls(input, tr)
  input.useDevice('touch')
  const message = '{bind:key.move=方向键}移动 {bind:key.ok=默认}确认'
  for (const word of [undefined, '', '   ', '首行\n换行', '{pause:60}']) {
    if (word !== undefined) tr.add({ 'zh-CN': { 'controls.move.dpad': word } })
    controls.refresh()
    assert.equal(tr.resolve(message), '方向键移动 Z确认')
  }
  controls.dispose()
})

test('短标签不把作者标识解释成演出标记', () => {
  for (const k of [undefined, '{hold:10}', 'KeyA\n', '']) assert.equal(keyLabel(k), '—')
  assert.equal(keyLabel('Digit7'), '7')
  assert.equal(keyLabel('BracketRight'), ']')
  assert.equal(buttonLabel(0), 'A')
  assert.equal(buttonLabel(3, 'symbols'), '△')
  assert.equal(buttonLabel(20), '#20')
  assert.equal(buttonLabel(64), '—')
})

test('三语提示响应按键，触控按钮的可访问名称始终与其字面一致', (t) => {
  const { input, poll } = host(t)
  const tr = new I18n('zh-CN', playerMessages)
  const controls = new PlayerControls(input, tr)
  t.after(() => controls.dispose())
  controls.configure(
    assignKey(assignKey(assignKey(controlScheme(), 'ok', 'KeyJ'), 'back', 'KeyK'), 'menu', 'KeyL'),
  )
  const hints = () =>
    [
      'hint.attack',
      'ui.ok',
      'ui.back',
      'bag.tabs',
      'ui.timing',
      'soul.dash',
      'retry.menu',
      'pad.ok',
      'pad.back',
      'pad.menu',
    ].map((key) => tr.t(key, { hero: 'Reed' }))
  for (const tag of Object.keys(playerMessages)) {
    tr.use(tag)
    const actual = hints()
    assert.ok(actual.every((t) => !t.includes('{')))
    ;['J', 'J', 'K', 'J', 'J', 'J', 'L', 'Z', 'X', 'C'].forEach((k, i) =>
      assert.ok(actual[i].includes(k), actual[i]),
    )
    assert.ok(actual[3].includes('K'))
  }
  poll(pad([0]))
  controls.refresh()
  tr.use('en')
  assert.deepEqual(hints().slice(-4), ['X Retry with aid', 'Z OK', 'X Back', 'C Menu'])
})

test('插件和内置面键方位图共用字形、输入事件和标准位置', () => {
  const kit = pluginKit()
  for (const [key, value] of Object.entries({
    keyLabel,
    buttonLabel,
    faceLabels,
    controlEvents,
    paintFaceButtons,
  }))
    assert.equal(kit[key], value)
  const seen = []
  const ink = {
    save() {},
    restore() {},
    fillRect() {},
    measureText() {
      return { width: 16 }
    },
    fillText(text, x, y) {
      seen.push([text, x, y])
    },
  }
  for (const face of ['ABXY', 'BAYX']) {
    seen.length = 0
    kit.paintFaceButtons(ink, 48, 60, face)
    assert.deepEqual(seen.map(([name]) => name).join(''), kit.faceLabels(face))
    assert.deepEqual(
      seen.map(([, x, y]) => [Math.sign(x - 48), Math.sign(y - 60)]),
      [
        [0, 1],
        [1, 0],
        [-1, 0],
        [0, -1],
      ],
    )
  }
  const points = []
  ink.fillRect = (x, y, w, h) => {
    if (ink.fillStyle === '#abc') points.push([x, y, x + w, y + h])
  }
  kit.paintFaceButtons(ink, 48, 60, 'symbols', '#abc')
  for (const [cx, cy] of [
    [48, 71],
    [71, 60],
    [25, 60],
    [48, 49],
  ]) {
    const cap = points.filter(([l, t]) => Math.abs(l - cx) < 10 && Math.abs(t - cy) < 10)
    assert.deepEqual(
      [
        Math.min(...cap.map((p) => p[0])),
        Math.min(...cap.map((p) => p[1])),
        Math.max(...cap.map((p) => p[2])),
        Math.max(...cap.map((p) => p[3])),
      ],
      [cx - 7, cy - 7, cx + 7, cy + 7],
    )
  }
})

test('触屏默认十字键，旧记录和无效布局保留其余偏好', () => {
  const { touch, ...legacy } = assignKey(controlScheme(), 'menu', 'KeyL')
  assert.equal(touch, 'dpad')
  for (const choice of [undefined, null, false, 'row', 'stick', {}, []]) {
    const copy = controlScheme({ ...legacy, touch: choice })
    assert.equal(copy.touch, 'dpad')
    assert.equal(copy.keys.menu, 'KeyL')
  }
  assert.equal(controlScheme({ ...legacy, touch: 'joystick' }).touch, 'joystick')
})

test('十字键四个键面不串键，摇杆有回差，越界拖动仍按八向取样', () => {
  const axes = (read, ...args) => Object.values(read(...args)).filter(Boolean)
  assert.deepEqual(axes(crossDirection, 0.32, -0.32), [])
  assert.deepEqual(axes(crossDirection, -0.3, -0.36), ['up'])
  assert.deepEqual(axes(crossDirection, -0.8, -0.8), ['left', 'up'])
  assert.deepEqual(axes(stickDirection, 0.14, 0.1), [])
  assert.deepEqual(axes(stickDirection, 0.14, 0.1, true), ['right', 'down'])
  assert.deepEqual(axes(stickDirection, 0.09, 0.08, true), [])
  const octants = [
    ['right'],
    ['right', 'down'],
    ['down'],
    ['left', 'down'],
    ['left'],
    ['left', 'up'],
    ['up'],
    ['right', 'up'],
  ]
  for (const [i, expected] of octants.entries())
    for (const offset of [-0.37, 0, 0.37]) {
      const a = (i * Math.PI) / 4 + offset
      for (const length of [0.25, 1, 2])
        assert.deepEqual(axes(stickDirection, length * Math.cos(a), length * Math.sin(a)), expected)
    }
})

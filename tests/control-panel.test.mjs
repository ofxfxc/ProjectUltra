/** @file 测试真实的标题页、输入接管和存储。未连接设备时不依赖浏览器。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import {
  titlePages,
  playerMessages,
  PlayerControls,
  StoryProfile,
  controlScheme,
  assignKey,
  controlEvents,
  titleScreen,
  titlePanel,
} from '../src/player/index.ts'
import { TitleMenu } from '../src/player/title/menu.ts'
import { project } from '../src/example/project.ts'
import { pad, host } from './support/input.mjs'

function storage(raw) {
  return {
    getItem() {
      return raw
    },
    setItem(k, next) {
      raw = next
    },
  }
}
function open(t, memory = storage()) {
  const device = host(t)
  const g = new Game(project)
  const owner = g.scope.fork()
  g.i18n.add(playerMessages)
  const p = new StoryProfile(project.id, {
    storage: memory,
    files: {
      slots: 3,
      read: () => null,
      write() {
        assert.fail('改键不写存档')
      },
    },
  })
  const c = new PlayerControls(device.input, g.i18n)
  g.checkpoints.connect(p.files)
  t.after(() => {
    g.dispose()
    c.dispose()
  })
  const m = new TitleMenu(g, { profile: p, controls: c, mode: 'start', load() {}, restart() {} }, owner)
  const s = m.stack
  m.choose('options')
  m.choose('controls')
  assert.equal(s.page, titlePages.controls)
  return { ...device, g, owner, p, memory, c, m, s }
}

test('旧偏好与局部损坏记录保留语言、存档和音量。修复设备设置不读写进度', () => {
  const user = assignKey(controlScheme(), 'menu', 'KeyL')
  const read = (store) => new StoryProfile(project.id, { slots: 3, storage: store })
  for (const controls of [
    undefined,
    '',
    null,
    {},
    { ...user, keys: { ...user.keys, menu: 'KeyZ' } },
    { ...user, buttons: { ...user.buttons, ok: 9 } },
  ]) {
    const mem = storage(JSON.stringify({ version: 1, slot: 2, music: 0.3, locale: 'ja', controls }))
    const p = read(mem)
    assert.deepEqual(p.controls, controlScheme())
    assert.equal(p.locale, 'ja')
    assert.equal(p.slot, 2)
    assert.equal(p.levels.music, 0.3)
    assert.ok(p.setControls(user))
    const copy = p.controls
    copy.keys.menu = 'KeyG'
    assert.deepEqual(read(mem).controls, user)
    assert.deepEqual(p.controls, user)
    assert.throws(() => p.setControls({ ...user, faces: 'invalid' }))
    assert.deepEqual(p.controls, user)
    assert.equal(read(mem).slot, 2)
  }
})

test('键盘等待窗口只消费有效位置，读写一次，只发送操作名，保留进度', (t) => {
  const { g, m, p, c, s, memory, down, up, input } = open(t)
  const old = g.save()
  const events = []
  for (const name of Object.values(controlEvents))
    g.scope.on(name, (e) => events.push([name, e.target, e.data]))
  m.choose('keyboard')
  m.choose('keyboard/ok')
  assert.equal(s.view().items[0].meta, '@controls.listening')
  assert.ok(m.listening)
  assert.equal(down('F5'), false)
  assert.ok(down('Enter'))
  assert.ok(m.listening)
  assert.equal(s.view().notice, '@controls.onlyKey')
  assert.equal(down('KeyG', { ctrlKey: true }), false)
  assert.ok(down('KeyJ'))
  assert.ok(!m.listening)
  assert.equal(input.pressed.size, 0)
  assert.equal(c.scheme.keys.ok, 'KeyJ')
  assert.equal(p.controls.keys.ok, 'KeyJ')
  assert.equal(new StoryProfile(project.id, { storage: memory }).controls.keys.ok, 'KeyJ')
  assert.equal(s.view().items[0].meta, 'J')
  assert.equal(s.view().notice, '@controls.applied')
  assert.deepEqual(
    events.map(([name]) => name),
    Object.values(controlEvents),
  )
  assert.deepEqual(
    events.map(([, target, data]) => [target, data]),
    [
      ['keyboard/ok', { device: 'keyboard', action: 'ok' }],
      ['keyboard/ok', { device: 'keyboard', action: 'ok', remembered: true }],
    ],
  )
  assert.ok(!down('KeyZ'))
  up('KeyJ')
  assert.ok(down('KeyJ'))
  assert.ok(input.pressed.has('ok'))
  input.clear()
  m.choose('keyboard/back')
  down('KeyJ')
  assert.equal(c.scheme.keys.back, 'KeyJ')
  assert.equal(c.scheme.keys.ok, 'KeyX')
  assert.equal(s.view().notice, '@controls.swapped')
  assert.deepEqual(g.save(), old)
})

test('手柄确认可换到右面键，捕获不触发返回。改字形、拦截、重置分别生效', (t) => {
  const { m, g, s, p, c, poll, input } = open(t)
  m.choose('gamepad')
  m.choose('gamepad/ok')
  poll(pad([13]))
  assert.equal(s.view().notice, '@controls.onlyPad')
  assert.ok(m.listening)
  poll(pad())
  poll(pad([1]))
  assert.equal(input.pressed.size, 0)
  assert.equal(c.scheme.buttons.ok, 1)
  assert.equal(s.view().items[0].meta, 'B')
  assert.equal(s.view().items[1].meta, 'A')
  poll(pad([1]))
  assert.equal(input.pressed.size, 0)
  poll(pad())
  poll(pad([1]))
  assert.ok(input.pressed.has('ok'))
  input.endStep()
  poll(pad())
  m.choose('gamepad/ok')
  poll(pad([9]))
  assert.ok(!m.listening)
  assert.equal(input.pressed.size, 0)
  m.back()
  m.choose('faces', 1)
  assert.equal(p.controls.faces, 'BAYX')
  assert.equal(c.label('ok'), 'A')
  m.choose('faces', 1)
  assert.equal(c.label('ok'), '○')
  g.scope.on(controlEvents.before, (e) => e.cancel(), { once: true })
  m.choose('faces', -1)
  assert.equal(c.scheme.faces, 'symbols')
  m.choose('defaults')
  assert.equal(s.page, titlePages.defaults)
  m.choose()
  assert.equal(c.scheme.faces, 'symbols')
  m.choose('defaults')
  m.choose('reset')
  assert.equal(s.page, titlePages.controls)
  assert.deepEqual(c.scheme, controlScheme())
  assert.deepEqual(p.controls, controlScheme())
  assert.deepEqual(g.diagnostics.issues, [])
})

test('禁写时保留会话值。取消、换页和关闭窗口会归还输入，不遗留接管层', (t) => {
  const { m, p, g, s, owner, c, down, input } = open(t, null)
  m.choose('keyboard')
  g.scope.on('panel:before', (e) => e.cancel(), { once: true })
  assert.equal(m.choose('keyboard/back'), 'cancelled')
  assert.ok(!m.listening)
  m.choose('keyboard/back')
  down('KeyB')
  assert.equal(s.view().notice, '@title.memory')
  assert.equal(p.controls.keys.back, 'KeyB')
  const size = owner.size
  for (const stop of [() => down('Escape'), () => down('Backspace'), () => m.back(), () => s.move(1)]) {
    m.choose('keyboard/ok')
    stop()
    assert.equal(s.page, titlePages.keyboard)
    assert.equal(m.listening, false)
    assert.equal(owner.size, size)
    assert.equal(input.pressed.size, 0)
  }
  m.choose('keyboard/ok')
  s.back()
  assert.ok(!m.listening)
  m.choose('gamepad')
  m.choose('gamepad/ok')
  owner.dispose()
  assert.ok(!m.listening)
  assert.ok(down('KeyB'))
  assert.deepEqual(c.scheme, p.controls)
})

test('等待时被插件移除的操作不允许提交，仍能主动退出', (t) => {
  const { m, s, c, g, down, owner } = open(t)
  m.choose('keyboard')
  m.choose('keyboard/menu')
  assert.ok(m.listening)
  owner.own(
    g.panels.patch((panel) => ({
      ...panel,
      items: panel.items.filter((row) => row.key !== 'keyboard/menu'),
    })),
  )
  down('KeyG')
  assert.equal(s.page, titlePages.keyboard)
  assert.deepEqual(c.scheme, controlScheme())
  assert.equal(m.listening, false)
})

test('启动时恢复偏好。触屏取消采集不会按下相邻选项或误关标题页', (t) => {
  const { owner, c, g, p, input } = open(t)
  owner.dispose()
  p.setControls(assignKey(c.scheme, 'ok', 'KeyJ'))
  const a = titleScreen({ mode: 'world', game: g, controls: c, input }, { profile: p, sound: false })
  assert.equal(input.keyFor('ok'), 'KeyJ')
  const step = (key, pointer) => g.step(1 / 60, new Set(), new Set([key]), pointer)
  step('down')
  step('down')
  step('ok')
  step('up')
  step('ok')
  step('ok')
  step('ok')
  assert.equal(titlePanel(a).notice, '@controls.pressKey')
  step('down')
  assert.equal(titlePanel(a).index, 0)
  step('ok', { x: 320, y: 240 })
  assert.equal(titlePanel(a).notice, '@controls.stopped')
  assert.equal(titlePanel(a).page, titlePages.keyboard)
  assert.equal(titlePanel(a).index, 0)
  step('back')
  assert.equal(titlePanel(a).page, titlePages.controls)
})

test('触屏方向可被插件取消，两个入口共享偏好，修改不松开物理按键', (t) => {
  const { g, m, p, c, s, memory, input, down } = open(t)
  const read = () => new StoryProfile(project.id, { slots: 3, storage: memory }).controls.touch
  const events = []
  g.scope.on(controlEvents.after, (e) => events.push([e.target, e.data]))
  g.scope.on(controlEvents.before, (e) => e.cancel(), { once: true })
  m.choose('touch')
  assert.equal(c.touch, 'dpad')
  assert.equal(read(), 'dpad')
  assert.equal(events.length, 0)
  down('ArrowLeft')
  const version = input.bindingVersion
  m.choose('touch')
  assert.equal(c.touch, 'joystick')
  assert.equal(p.controls.touch, 'joystick')
  assert.equal(read(), 'joystick')
  assert.equal(input.bindingVersion, version)
  assert.ok(input.held.has('left'))
  assert.deepEqual(events, [['touch', { device: 'touch', layout: 'joystick', remembered: true }]])
  s.back()
  assert.equal(s.page, titlePages.options)
  assert.equal(s.view().items.find((e) => e.key === 'touch').meta, '@controls.joystick')
  m.choose('touch')
  assert.equal(read(), 'dpad')
  assert.equal(c.touch, 'dpad')
})

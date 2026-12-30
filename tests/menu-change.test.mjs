/** @file 逻辑页的原子变化、稳定身份、采样隔离与重入。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Encounter, menuReadout } from '../src/engine/index.ts'

const hero = { name: 'Ink', hp: 56, attack: 20, skills: [] }
const make = (spec = {}) =>
  new Encounter(
    {
      enemies: [{ name: 'Watch', hp: 80, acts: [] }],
      waves: [() => ({ box: { left: 1, top: 1, right: 90, bottom: 90 }, duration: 1 })],
      ...spec,
    },
    [hero],
  )
const step = (b, dt = 0.01) => b.step(dt, new Set(), new Set())

test('同一逻辑页的增加、删除、换位和锁定合并通知；连续读取和光标动画没有副作用', () => {
  let active = false
  const b = make({
    commands: () =>
      active ? ['defend', { key: 'escape', text: 'Leave', run() {} }] : ['attack', 'defend', 'item'],
    menu: ({ time }) => ({
      offsets: [{ x: time, y: 0 }],
      protectedAction: false,
      locked: active ? ['defend'] : [],
    }),
  })
  const events = []
  const off = b.scope.on('menu:change', (e) => events.push(e.data))
  step(b)
  const old = events[0].current
  assert.deepEqual(
    old.entries.map((x) => x.key),
    ['attack', 'defend', 'item'],
  )
  assert.throws(() => {
    old.entries[0].text = 'new'
  }, TypeError)
  for (let i = 0; i < 12; i++) {
    assert.deepEqual(menuReadout(b), old)
    void b.buttons
    b.focus(i % 3)
    step(b)
  }
  assert.equal(events.length, 1)
  active = true
  step(b)
  const { changes, current } = events.at(-1)
  assert.equal(events.length, 2)
  assert.equal(changes.length, 4)
  assert.deepEqual(
    changes.filter((e) => !e.before).map((e) => e.key),
    ['escape'],
  )
  assert.deepEqual(
    changes.filter((e) => !e.after).map((e) => e.key),
    ['attack', 'item'],
  )
  assert.equal(changes[0].before.index, 1)
  assert.equal(changes[0].after.index, 0)
  assert.equal(changes[0].after.disabled, true)
  assert.equal(old.entries[1].disabled, false)
  assert.equal(current.entries[1].text, 'Leave')
  off()
  active = false
  step(b)
  assert.equal(events.length, 2)
})

test('进入分支时父子同名选项是不同对象；隐藏后再恢复会发出完整快照', () => {
  const b = make({ commands: [{ key: 'act', children: ['act', 'defend'] }, 'defend'] })
  const log = []
  b.scope.on('menu:change', (e) => log.push(e.data))
  step(b)
  b.choose(0)
  const branch = log.at(-1)
  assert.deepEqual(branch.current.path, ['act'])
  assert.equal(branch.changes.length, 4)
  assert.ok(branch.changes.every((c) => !c.before || !c.after))
  const on = b.menuEffects.patch(() => ({ suspend: true }), b.scope)
  step(b)
  assert.equal(log.at(-1).current.suspended, true)
  assert.equal(log.at(-1).current.entries.length, 0)
  on()
  step(b)
  assert.equal(log.at(-1).current.suspended, false)
  assert.equal(log.at(-1).changes.length, 2)
  b.choose(1)
  assert.equal(log.at(-1).current, undefined)
  assert.equal(log.at(-1).previous.stage, 'branch')
})

test('只有直接订阅才额外采样。通知回调可以进下一级，已发布的页面不会重播', () => {
  let samples = 0
  const b = make({
    commands: () => {
      samples++
      return ['attack', 'defend']
    },
  })
  b.focus(1)
  assert.equal(samples, 1)
  const log = []
  b.scope.on('menu:change', ({ data: { current } }) => {
    log.push(current?.stage)
    if (current?.stage === 'command') b.choose(0)
  })
  step(b)
  assert.deepEqual(log, ['command', 'target'])
  assert.equal(menuReadout(b).entries[0].key, 'enemy:0')
  step(b)
  assert.deepEqual(log, ['command', 'target'])
  assert.deepEqual(b.events.diagnostics.issues, [])
})

test('发光与焦点分开，内置饶恕、安眠与自定义指令共享高亮事件，禁用后熄灭', () => {
  let flagged = false,
    locked = false
  const b = new Encounter(
    {
      enemies: [{ name: 'Moth', hp: 50, acts: [] }],
      waves: [() => ({})],
      commands: [
        'attack',
        'magic',
        'spare',
        'defend',
        { key: 'bell', text: 'Ring', highlight: () => flagged, disabled: () => locked, run() {} },
      ],
    },
    [hero, { ...hero, skills: [{ name: 'Soothe', cost: 16, effect: { pacify: true } }] }],
  )
  const events = []
  b.scope.on('menu:change', ({ data }) => events.push(data))
  const lights = () =>
    menuReadout(b)
      .entries.filter((e) => e.highlight)
      .map((e) => e.key)
  assert.deepEqual(lights(), [])
  step(b)
  flagged = true
  step(b)
  assert.deepEqual(lights(), ['bell'])
  assert.equal(events.at(-1).changes[0].after.highlight, true)
  const t = events.length
  for (let i = 0; i < 5; i++) {
    b.focus(i)
    step(b)
  }
  assert.equal(events.length, t)
  locked = true
  step(b)
  assert.deepEqual(lights(), [])
  const c = b.combat
  c.plan({ kind: 'defend', target: 0 })
  c.plan({ kind: 'defend', target: 0 })
  c.resolve()
  c.respond(0, { mercy: 100, fatigue: 100 })
  c.endWave()
  assert.deepEqual(lights(), ['spare'])
  b.submit({ kind: 'defend', target: 0 })
  assert.deepEqual(lights(), ['magic', 'spare'])
  b.choose(1)
  assert.equal(b.stage, 'detail')
  assert.equal(b.options[0].highlight, true)
  assert.deepEqual(b.events.diagnostics.issues, [])
})
test('指令高亮回调抛错时其它菜单保留。显式关闭可以盖过原生提示', () => {
  const b = make({
    commands: [
      {
        key: 'wait',
        command: 'defend',
        highlight() {
          throw Error('missing lamp')
        },
      },
      { key: 'spare', command: 'spare', highlight: false },
    ],
  })
  b.combat.plan({ kind: 'defend', target: 0 })
  b.combat.resolve()
  b.combat.respond(0, { mercy: 100 })
  b.combat.endWave()
  assert.deepEqual(
    b.options.map((o) => o.key),
    ['wait', 'spare'],
  )
  assert.ok(b.options.every((o) => !o.highlight))
  assert.ok(b.events.diagnostics.issues.some((i) => i.site === 'wait.highlight'))
})

test('禁令说明跟随菜单和语言，可由子项覆盖。保护、撤销和误按都不会泄漏到下一次操作', () => {
  let line = 'One turn.'
  const b = make({
    commands: ['attack', { key: 'fork', command: 'attack', lockHint: 'Wait.' }, 'defend'],
    menu: () => ({ locked: ['attack', 'defend'], lockHints: { attack: line, defend: 'Not here.' } }),
  })
  const events = []
  b.scope.on('menu:change', ({ data }) => events.push(data))
  step(b)
  const rows = () => menuReadout(b).entries
  assert.equal(rows()[0].lockHint, line)
  assert.equal(rows()[1].lockHint, 'Wait.')
  assert.equal(rows()[2].lockHint, undefined)
  b.choose(0)
  assert.equal(b.message, line)
  line = '@error.locked'
  step(b)
  assert.equal(events.at(-1).changes.length, 1)
  assert.equal(events.at(-1).changes[0].after.lockHint, b.i18n.t('error.locked'))
  b.choose(1)
  assert.equal(b.message, 'Wait.')
  b.choose(2)
  assert.notEqual(b.stage, 'command')
})

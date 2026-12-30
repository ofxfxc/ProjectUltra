import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, cursorPoint, layout } from '../src/engine/index.ts'
const hero = { name: 'A', hp: 10, attack: 10, skills: [] }
const spec = {
  enemies: [{ name: 'B', hp: 20, acts: [{ name: 'wave', mercy: 10 }] }],
  waves: [() => ({ duration: 0.2, box: { left: 0, top: 0, right: 100, bottom: 100 } })],
}
const step = (b, dt, ...keys) => b.step(dt, new Set(), new Set(keys))

test('指令重排和移动后，点击对应原命令。禁止锁掉唯一的防御退路', () => {
  const b = new Encounter(
    {
      ...spec,
      menu: () => ({
        order: ['act', 'magic', 'defend', 'act'],
        locked: ['magic', 'defend'],
        offsets: [{ x: 5, y: 10 }],
        reverse: true,
      }),
    },
    [hero],
  )
  assert.deepEqual(
    b.options.map((o) => o.id),
    [1, 2, 5, 0, 3, 4],
  )
  b.choose(1)
  assert.equal(b.stage, 'command')
  assert.match(b.message, /封锁/)
  step(b, 0, 'right')
  assert.equal(b.cursor, 5)
  const r = b.buttons[0]
  assert.equal(r.y, 298)
  const pick = b.pick(r.x + 10, r.y + 10)
  assert.equal(pick, 0)
  b.choose(pick)
  b.choose(0)
  assert.equal(b.options[0].text, 'wave')
  step(b, 0, 'back')
  step(b, 0, 'back')
  b.choose(2)
  assert.equal(b.stage, 'log')
  assert.ok(b.combat.party[0].defending)
})

test('菜单危险物在预警期、瞬移和冷却期间不会误扣血，跨越光标仍可命中', () => {
  const b = new Encounter(
    {
      ...spec,
      menu: ({ time }) => ({
        hazards: [
          { id: 'a', x: time < 0.2 ? 0 : 330, y: 316, radius: 8, damage: 4, warning: time < 0.1 },
        ],
      }),
    },
    [hero],
  )
  step(b, 0.05)
  step(b, 0.08)
  assert.equal(b.combat.party[0].hp, 10)
  step(b, 0.14)
  assert.equal(b.combat.party[0].hp, 6)
  assert.equal(b.injured, 0)
  const c = new Encounter(
    { ...spec, menu: () => ({ hazards: [{ id: 'one', x: 292, y: 316, radius: 7, damage: 5 }] }) },
    [hero],
  )
  step(c, 0.1, 'right')
  step(c, 0.1)
  assert.equal(c.combat.party[0].hp, 10)
  const d = new Encounter(spec, [hero])
  const marker = cursorPoint(d.buttons[0])
  const fixed = new Encounter(
    { ...spec, menu: () => ({ hazards: [{ id: 'two', ...marker, radius: 12, damage: 6 }] }) },
    [hero],
  )
  step(fixed, 0.01)
  step(fixed, 0.4)
  assert.equal(fixed.combat.party[0].hp, 4)
  step(fixed, 0.3)
  assert.equal(fixed.combat.party[0].hp, 1)
  step(fixed, 2)
  assert.equal(fixed.combat.party[0].hp, 1)
})

test('翻页保留显示下标，越界偏移被限定在视口内，非法参数报错', () => {
  const options = Array.from({ length: 9 }, (_, id) => ({ id, text: 'A', hint: '' }))
  const frame = { offsets: options.map(() => ({ x: 1000, y: -900 })) }
  const slots = layout(options, 6, frame)
  assert.deepEqual(
    slots.map((s) => s.index),
    [6, 7, 8],
  )
  assert.ok(slots.every((s) => s.x + s.w <= 768 && s.y === 0))
  assert.throws(() => layout(options, 0, { offsets: [{ x: NaN, y: 34 }] }), RangeError)
})

test('指令跟随当前队员，目标重名时仍区分阵营，末页可键鼠导航', () => {
  const skills = Array.from({ length: 8 }, (_, i) => ({
    name: 'skill' + i,
    cost: 2 + i,
    effect: i ? { damage: 2 } : { heal: 3 },
  }))
  const b = new Encounter({ ...spec, tp: 22 }, [{ ...hero, name: 'B', skills }, hero, hero])
  assert.ok(b.buttons.every((s) => s.x < 256 && s.x + s.w <= 256))
  b.choose(2)
  assert.equal(b.options[0].cost, 2)
  assert.equal(b.buttons.length, 6)
  step(b, 0, 'down', 'right')
  assert.equal(b.cursor, 3)
  step(b, 0, 'down')
  step(b, 0, 'down')
  step(b, 0, 'right')
  assert.equal(b.cursor, 7)
  assert.equal(b.page, 1)
  assert.deepEqual(
    b.buttons.map((x) => x.index),
    [6, 7],
  )
  const last = b.buttons[1]
  assert.equal(b.pick(last.x + 21, last.y + 15), 7)
  assert.equal(b.turnPage(1), true)
  assert.equal(b.cursor, 1)
  b.choose(0)
  assert.equal(b.options[0].side, 'party')
  assert.equal(b.options[0].cost, 2)
  step(b, 0, 'back')
  b.choose(1)
  assert.equal(b.options[0].side, 'enemy')
  const target = b.buttons[0]
  assert.equal(b.pick(cursorPoint(target).x, cursorPoint(target).y), 0)
  b.choose(0)
  assert.equal(b.combat.actor, 1)
  assert.ok(b.buttons.every((s) => s.x >= 256 && s.x + s.w <= 512))
  assert.equal(b.turnPage(1), false)
})

test('脚本可指定保留行动、锁住防御，或明确允许全部失效', () => {
  let protectedAction = 'act'
  const b = new Encounter(
    {
      ...spec,
      menu: () => ({ locked: ['act', 'attack', 'magic', 'spare', 'defend', 'item'], protectedAction }),
    },
    [hero],
  )
  assert.deepEqual(
    b.options.filter((o) => !o.disabled).map((o) => o.key),
    ['act'],
  )
  b.choose(5)
  assert.equal(b.combat.plans.length, 0)
  protectedAction = false
  assert.ok(b.options.every((o) => o.disabled))
  protectedAction = undefined
  assert.deepEqual(
    b.options.filter((o) => !o.disabled).map((o) => o.key),
    ['defend'],
  )
})

test('收起菜单时不回退到原生按钮，不响应确认、返回或触控。恢复帧不补按', () => {
  const b = new Encounter(
    {
      ...spec,
      commands: ({ battle }) => (battle.menu.suspend ? [] : ['attack', 'defend']),
      menu: ({ time }) => ({ suspend: time < 0.25, hint: 'wait' }),
    },
    [hero],
  )
  assert.deepEqual(b.options, [])
  assert.equal(b.pick(181, 311), undefined)
  step(b, 0.1, 'ok', 'right', 'back')
  assert.equal(b.cursor, 0)
  b.choose(1)
  b.back()
  step(b, 0.17, 'ok', 'right')
  assert.equal(b.options.length, 2)
  assert.equal(b.stage, 'command')
  assert.equal(b.cursor, 0)
  assert.deepEqual(b.events.diagnostics.issues, [])
  step(b, 0.1, 'ok')
  assert.equal(b.stage, 'target')
})

test('目标页开场、嵌套菜单暂停和恢复不丢历史，作者仍能从脚本触发退场', () => {
  const b = new Encounter(
    {
      ...spec,
      commands: [{ key: 'more', children: ['attack', 'defend'] }],
      menu: ({ stage, time }) => ({ suspend: stage !== 'command' && time < 0.4 }),
    },
    [hero],
  )
  b.choose(0)
  assert.equal(b.stage, 'branch')
  assert.equal(b.options.length, 0)
  b.back()
  step(b, 0.42, 'ok')
  assert.equal(b.stage, 'branch')
  const end = b.menuEffects.patch(
    (m, ctx) => (ctx.stage === 'target' ? { ...m, suspend: true } : m),
    b.scope,
  )
  b.choose(0)
  assert.equal(b.stage, 'target')
  assert.deepEqual(b.options, [])
  b.back()
  assert.equal(b.stage, 'target')
  end()
  b.back()
  assert.equal(b.stage, 'branch')
  b.back()
  b.menuEffects.patch(() => ({ suspend: true }), b.scope)
  assert.equal(b.leave({ id: 'cut' }), true)
  assert.equal(b.stage, 'escaped')
})

test('脚本计时器移除暂停层的同一帧不执行旧输入', () => {
  const b = new Encounter(spec, [hero])
  const reset = b.menuEffects.patch(() => ({ suspend: true }), b.scope)
  b.scope.after(0.2, reset)
  step(b, 0.21, 'ok', 'right')
  assert.equal(b.stage, 'command')
  assert.equal(b.cursor, 0)
  assert.equal(b.options.length, 6)
  step(b, 0.02, 'ok')
  assert.equal(b.stage, 'target')
})

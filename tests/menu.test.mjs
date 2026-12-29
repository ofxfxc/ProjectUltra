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
  assert.equal(r.y, 349)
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
          { id: 'a', x: time < 0.2 ? 0 : 160, y: 379, radius: 8, damage: 4, warning: time < 0.1 },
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
    { ...spec, menu: () => ({ hazards: [{ id: 'one', x: 130, y: 379, radius: 7, damage: 5 }] }) },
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

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, createArena } from '../src/engine/index.ts'

const content = {
  id: 'seaside',
  rooms: [{ id: 'bay', spawn: { x: 50, y: 80 } }],
  heroes: [
    { name: 'Bob', id: 'bob', hp: 10, attack: 4, skills: [], grazeBonus: { tp: 0.05 } },
    { name: 'Dot', id: 'dot', hp: 15, attack: 12, skills: [] },
  ],
  items: [],
  armorSlots: 2,
  gear: [
    { name: 'Cape', slot: 'armor', defense: 1, count: 2, grazeBonus: { reach: 0.2 } },
    { name: 'Pebble', slot: 'armor', attack: 2, count: 1, grazeBonus: { time: 0.5 } },
    { name: 'Spear', slot: 'weapon', attack: 12, wearers: ['dot'], count: 1, grazeBonus: { tp: 0.1 } },
  ],
  encounters: {
    fight: {
      enemies: [{ name: 'ice', hp: 120, acts: [] }],
      waves: [() => ({ box: { left: 0, top: 0, right: 100, bottom: 100 }, duration: 1 })],
    },
  },
}

test('双防具按空位穿戴。明确换位、同款叠加、卸下、读取和角色限制共用规则', () => {
  const g = new Game(content)
  const before = g.save()
  assert.deepEqual(g.slots, ['weapon', 'armor', 'armor2'])
  assert.equal(g.outfit(0, 'weapon', 2), undefined)
  assert.equal(g.equip(0, 2), false)
  assert.equal(g.equip(0, 0, 'weapon'), false)
  assert.equal(g.equip(0, 2, 'armor2'), false)
  assert.equal(g.unequip(0, 'bad'), false)
  assert.deepEqual(g.outfit(0, 'armor2', 0), {
    attack: 4,
    defense: 1,
    grazeBonus: { reach: 0.2, tp: 0.05, time: 0 },
  })
  assert.deepEqual(g.save(), before)
  assert.ok(g.equip(1, 2))
  assert.ok(g.equip(0, 0))
  assert.ok(g.equip(0, 0))
  assert.equal(g.party[0].defense, 2)
  assert.equal(g.party[0].grazeBonus.reach, 0.4)
  assert.equal(g.equip(0, 0), false)
  assert.ok(g.equip(0, 1, 'armor2'))
  assert.equal(g.party[0].defense, 1)
  assert.equal(g.party[0].attack, 6)
  assert.deepEqual(g.gear, [1, 0, 0])
  const copy = new Game(content)
  const save = structuredClone(g.save())
  assert.ok(copy.restore(save))
  assert.deepEqual(copy.party, g.party)
  assert.deepEqual(copy.equipped, [{ armor: 0, armor2: 1 }, { weapon: 2 }])
  const fight = copy.encounter('fight')
  const arena = createArena(fight.spec.waves[0](), fight.combat)
  assert.deepEqual(arena.graze.scale, { reach: 1.2, time: 1.5, tp: 1.15 })
  assert.ok(copy.unequip(0, 'armor2'))
  assert.equal(copy.party[0].attack, 4)
  assert.equal(g.party[0].attack, 6)
  assert.deepEqual(copy.gear, [1, 1, 0])
  assert.ok(!new Game({ ...content, armorSlots: 1 }).restore(save))
})

test('读档不能把武器塞进防具、装到未开放位置或无视适用角色', () => {
  const g = new Game(content)
  assert.ok(g.equip(0, 0, 'armor2'))
  const before = g.save()
  for (const bad of [{ weapon: 2 }, { armor2: 2 }, { armor3: 0 }, { armor2: 0.5 }, { constructor: 0 }]) {
    const s = structuredClone(before)
    s.campaign.equipped[0] = bad
    assert.ok(!g.restore(s))
    assert.deepEqual(g.save(), before)
  }
  for (const wearers of [[], ['none'], [2], [NaN]]) {
    assert.throws(() => new Game({ ...content, gear: [{ ...content.gear[0], wearers }] }), RangeError)
  }
  assert.throws(() => new Game({ ...content, armorSlots: 3 }), RangeError)
  assert.throws(() => new Game({ ...content, gear: [{ name: 'invalid', slot: 'armor2' }] }), RangeError)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Combat } from '../src/engine/combat.ts'

const mage = {
  name: '甲',
  hp: 20,
  attack: 10,
  skills: [
    { name: '光束', cost: 20, effect: { damage: 12 } },
    { name: '安抚', cost: 12, effect: { mercy: 60 } },
    { name: '治愈', cost: 10, effect: { heal: 8 } },
  ],
}
const ally = { ...mage, name: '乙', hp: 7, maxHp: 12 }
const foe = { name: '目标', hp: 20, acts: [{ name: '交谈', mercy: 50 }] }
const tonic = { name: '药水', count: 1, heal: 6 }
const attack = { kind: 'attack', target: 0 }
const spell = { kind: 'magic', target: 0, index: 0 }
const defend = { kind: 'defend', target: 0 }
const item = { kind: 'item', target: 1, index: 0 }
const act = { kind: 'act', target: 0, index: 0 }
const spare = { kind: 'spare', target: 0 }

test('构造时拒绝空阵营、越界数值和混用目标的魔法', () => {
  assert.throws(() => new Combat([], [foe]), RangeError)
  assert.throws(() => new Combat([mage], []), RangeError)
  assert.throws(() => new Combat([mage], [foe], [], 101), RangeError)
  assert.throws(() => new Combat([{ ...mage, maxHp: 1 }], [foe]), RangeError)
  assert.throws(() => new Combat([mage], [{ ...foe, hp: NaN }]), RangeError)
  assert.throws(() => new Combat([mage], [foe], [{ ...tonic, count: -1 }]), RangeError)
  const mixed = { name: '歧义', cost: 1, effect: { damage: 2, heal: 3 } }
  assert.throws(() => new Combat([{ ...mage, skills: [mixed] }], [foe]), RangeError)
})

test('非法选令、非弹幕期命中和不完整结算均不改变状态', () => {
  const b = new Combat([mage, ally], [foe], [tonic])
  for (const command of [
    null,
    { kind: 'wrong' },
    { ...attack, target: -1 },
    { ...attack, target: 1 },
    { ...act, index: 1 },
    { ...act, index: 0.5 },
    { ...spell, index: 3 },
    { ...item, index: NaN },
    { ...item, target: 0 },
    spell,
  ])
    assert.equal(b.plan(command), false)
  b.graze(100)
  assert.equal(b.hit(0, 1), 0)
  assert.equal(b.tp, 0)
  assert.equal(b.actor, 0)
  assert.equal(b.plan(attack), true)
  assert.deepEqual(b.resolve(), [])
  assert.equal(b.actor, 1)
  assert.equal(b.enemies[0].hp, foe.hp)
})

test('TP 和道具预留防止多人超支，撤销完整释放资源', () => {
  const b = new Combat([mage, ally], [foe], [tonic], 25)
  const mutable = { ...spell }
  assert.equal(b.plan(mutable), true)
  mutable.index = 2
  assert.equal(b.availableTP, 5)
  assert.equal(b.tp, 25)
  assert.equal(b.plan(spell), false)
  assert.equal(b.undo(), true)
  assert.equal(b.availableTP, 25)
  assert.equal(b.plan(item), true)
  assert.equal(b.availableItem(0), 0)
  assert.equal(b.items[0].count, 1)
  assert.equal(b.plan(item), false)
  assert.equal(b.plan(spell), true)
  assert.equal(b.actor, -1)
  assert.equal(b.plan(defend), false)
  assert.equal(b.undo(), true)
  assert.equal(b.actor, 1)
  assert.equal(b.availableTP, 25)
  assert.equal(b.undo(), true)
  assert.equal(b.availableItem(0), 1)
  assert.equal(b.undo(), false)
  b.plan(spell)
  b.plan(item)
  assert.equal(b.resolve().length, 2)
  assert.equal(b.availableTP, 5)
  assert.equal(b.items[0].count, 0)
  assert.equal(b.party[1].hp, 12)
  assert.equal(b.enemies[0].hp, 8)
  assert.deepEqual([ally.hp, foe.hp, tonic.count], [7, 20, 1])
})

test('多人普攻时机按队员位置读取，跳过倒下队员，伤害不溢出', () => {
  const b = new Combat([mage, { ...ally, hp: 0 }, ally], [foe, foe])
  b.plan(attack)
  assert.equal(b.actor, 2)
  b.plan({ ...attack, target: 1 })
  b.resolve([0.5, 0, 2])
  assert.deepEqual(
    b.enemies.map((e) => e.hp),
    [15, 10],
  )
  b.endWave()
  b.plan(attack)
  b.plan(attack)
  b.resolve(1)
  assert.equal(b.enemies[0].hp, 0)
  assert.equal(b.phase, 'wave')
  b.endWave()
  assert.equal(b.plan(attack), false)
  b.plan({ ...attack, target: 1 })
  b.plan(defend)
  b.resolve()
  assert.equal(b.phase, 'won')
  b.endWave()
  assert.equal(b.actor, -1)
  assert.deepEqual(b.resolve(), [])
})

test('交互、魔法与饶恕按顺序结算，无需击倒敌人', () => {
  const b = new Combat([mage, ally], [foe], [], 12)
  b.plan(act)
  b.plan(spare)
  b.resolve()
  assert.equal(b.enemies[0].mercy, 50)
  assert.equal(b.enemies[0].spared, false)
  b.endWave()
  b.plan({ ...spell, index: 1 })
  b.plan(spare)
  b.resolve()
  assert.equal(b.enemies[0].mercy, 100)
  assert.equal(b.enemies[0].spared, true)
  assert.equal(b.enemies[0].hp, foe.hp)
  assert.equal(b.phase, 'won')
  assert.equal(b.tp, 0)
})

test('目标提前离场或回满时不转移技能，不消耗无效指令的资源', () => {
  const b = new Combat([mage, ally], [{ ...foe, hp: 1 }, foe], [tonic], 20)
  b.plan(attack)
  b.plan(spell)
  b.resolve()
  assert.equal(b.tp, 20)
  assert.equal(b.enemies[1].hp, foe.hp)
  b.endWave()
  b.plan({ kind: 'magic', index: 2, target: 1 })
  b.plan(item)
  b.resolve()
  assert.equal(b.party[1].hp, 12)
  assert.equal(b.items[0].count, 1)
  assert.equal(b.tp, 10)
})

test('防御仅持续一波，受击与擦弹累积 TP，团灭后停止推进', () => {
  const b = new Combat([mage, ally], [foe])
  b.plan(defend)
  b.plan(attack)
  b.resolve()
  assert.equal(b.tp, 16)
  assert.equal(b.hit(0, 5), 3)
  assert.equal(b.hit(1, 5), 5)
  assert.equal(b.tp, 20)
  b.graze(3)
  assert.equal(b.tp, 23)
  b.graze(-8)
  assert.equal(b.hit(3, 100), 0)
  assert.equal(b.hit(1, NaN), 0)
  assert.equal(b.tp, 23)
  b.graze(200)
  assert.equal(b.tp, 100)
  assert.equal(b.undo(), false)
  assert.equal(b.plan(spell), false)
  b.endWave()
  assert.equal(b.party[0].defending, false)
  b.plan(spare)
  b.plan(spare)
  b.resolve()
  assert.equal(b.hit(0, 5), 5)
  assert.equal(b.hit(1, 50), 2)
  assert.equal(b.hit(1, 1), 0)
  assert.equal(b.hit(0, 50), 12)
  b.endWave()
  assert.equal(b.phase, 'lost')
  assert.equal(b.actor, -1)
})

test('倒下成员可被单体治疗复活，从下一次选令开始行动', () => {
  const b = new Combat([{ ...ally, hp: 0 }, mage], [foe], [], 10)
  assert.equal(b.actor, 1)
  b.plan({ ...spell, index: 2 })
  assert.equal(b.actor, -1)
  b.resolve()
  assert.equal(b.party[0].hp, 8)
  assert.equal(b.tp, 0)
  b.endWave()
  assert.equal(b.actor, 0)
  assert.equal(new Combat([{ ...ally, hp: 0 }], [foe]).phase, 'lost')
})

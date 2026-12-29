import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Combat, Encounter } from '../src/engine/index.ts'

const hero = {
  name: 'A',
  hp: 60,
  attack: 36,
  defense: 1,
  skills: [
    { name: '安眠', effect: { pacify: true }, cost: 14 },
    { name: '冰', effect: { damage: 90, freeze: true, element: 'ice' }, cost: 21 },
    {
      name: '护盾',
      effect: { ally: true, all: true, status: { id: 'shield', name: '屏障', shield: 10, turns: 2 } },
      cost: 20,
    },
    { name: '净化', effect: { cleanse: true, all: true }, cost: 4 },
    { name: '雾', effect: { pacify: true, all: true }, cost: 20 },
    { name: '共鸣', effect: { damage: 19, all: true }, cost: 10 },
  ],
}
const slow = {
  name: '慢拍',
  mercy: 12,
  perform: () => ({ fatigue: 50, status: { id: 'slow', name: '虚弱', attack: -3, turns: 1 } }),
}
const foe = { name: 'B', hp: 60, defense: 2, acts: [slow] }
const attack = { kind: 'attack', target: 0 }
const guard = { kind: 'defend', target: 0 }
const spare = { kind: 'spare', target: 0 }
const act = { kind: 'act', target: 0, index: 0 }
const magic = (index, target = 0) => ({ kind: 'magic', index, target })
const item = { kind: 'item', index: 0, target: 0 }
function resolve(b, ...commands) {
  for (const c of commands) assert.ok(b.plan(c))
  return b.resolve()
}

test('正常攻击套用防御并使对方疲惫，排在后面的安眠计入和平结局', () => {
  const c = new Combat([hero, hero], [foe], [], 20, undefined, { attackTP: true })
  resolve(c, attack, magic(0))
  assert.equal(c.enemies[0].hp, 26)
  assert.ok(c.enemies[0].tired)
  assert.equal(c.enemies[0].outcome, 'pacified')
  assert.ok(c.enemies[0].spared)
  assert.equal(c.tp, 12)
  assert.deepEqual(
    c.results.flatMap((r) => r.changes.map((e) => e.kind)),
    ['damage', 'tired', 'pacified'],
  )
  assert.equal(c.phase, 'won')
})

test('未疲惫时安眠失败且不扣费。行动可削弱本波并通过疲劳阈值使首领入睡', () => {
  const c = new Combat([hero], [{ ...foe, tiredAt: false }], [], 20)
  assert.match(resolve(c, magic(0))[0], /不困/)
  assert.equal(c.tp, 20)
  c.endWave()
  resolve(c, act)
  assert.equal(c.hit(0, 9, 0), 5)
  assert.equal(c.enemies[0].tired, false)
  c.endWave()
  assert.deepEqual(c.enemies[0].statuses, [])
  resolve(c, act)
  assert.ok(c.enemies[0].tired)
  c.endWave()
  resolve(c, magic(0))
  assert.equal(c.phase, 'won')
})

test('冻结只在致命一击触发，闪避、未命中和阶段锁分别记录', () => {
  const c = new Combat(
    [hero],
    [
      {
        ...foe,
        react: ({ round, element }) => (round === 0 && element === 'ice' ? { dodge: true } : undefined),
      },
    ],
    [],
    60,
  )
  resolve(c, magic(1))
  assert.equal(c.results[0].changes[0].kind, 'dodge')
  assert.equal(c.enemies[0].hp, 60)
  c.endWave()
  c.plan(attack)
  c.resolve(0)
  assert.equal(c.results[0].changes[0].kind, 'miss')
  c.endWave()
  resolve(c, magic(1))
  assert.equal(c.enemies[0].outcome, 'frozen')
  assert.equal(c.enemies[0].spared, false)
  assert.equal(c.phase, 'won')
})

test('生命和饶恕双路线锁阶段，多段攻击和持续伤害无法越过下限', () => {
  const enemy = {
    ...foe,
    gates: [
      { hp: 50, mercy: 20, rounds: 2 },
      { hp: 30, mercy: 40 },
    ],
    acts: [{ name: '交涉', mercy: 100 }],
  }
  const c = new Combat([hero, hero, hero], [enemy], [], 99)
  resolve(c, attack, magic(1), magic(1))
  assert.equal(c.enemies[0].hp, 50)
  c.affect('enemy', 0, { id: 'burn', name: '灼烧', turns: 3, regen: -100 })
  c.endWave()
  assert.equal(c.enemies[0].stage, 0)
  resolve(c, act, act, spare)
  assert.equal(c.enemies[0].mercy, 20)
  assert.equal(c.enemies[0].spared, false)
  c.endWave()
  assert.equal(c.enemies[0].stage, 1)
  assert.ok(c.aftermath.some((e) => e.kind === 'phase'))
  resolve(c, attack, attack, attack)
  c.endWave()
  assert.equal(c.enemies[0].stage, 2)
  assert.equal(c.enemies[0].hp, 30)
  resolve(c, act, spare, attack)
  assert.equal(c.phase, 'won')
  assert.equal(c.results.length, 2)
  assert.equal(c.enemies[0].outcome, 'spared')
  assert.throws(
    () =>
      new Combat(
        [hero],
        [
          {
            ...enemy,
            gates: [
              { hp: 2, mercy: 30 },
              { hp: 4, mercy: 70 },
            ],
          },
        ],
      ),
    RangeError,
  )
})

test('护盾按顺序吸收伤害，相同状态覆盖不叠加，群体净化保留增益', () => {
  const c = new Combat([hero, hero], [foe], [], 60)
  resolve(c, magic(2), guard)
  assert.equal(c.hit(0, 5), 0)
  assert.equal(c.hit(0, 12), 5)
  assert.equal(c.hit(1, 11), 0)
  assert.equal(c.party[1].statuses[0].shield, 5)
  for (const amount of [-12, -3])
    c.affect('party', 1, { id: 'burn', name: '灼烧', regen: amount, turns: 3, harmful: true })
  assert.equal(c.party[1].statuses.length, 2)
  c.endWave()
  assert.equal(c.party[1].hp, 57)
  resolve(c, magic(3), guard)
  assert.equal(c.party[1].statuses.length, 1)
  c.endWave()
  assert.equal(c.party[1].hp, 57)
  assert.equal(c.party[1].statuses.length, 0)
})

test('倒地复苏按波次倒数，群体复活只救起需要治疗的队友并只消耗一件物品', () => {
  const phoenix = { name: '羽', count: 1, heal: 24, all: true, reviveOnly: true, tp: 12 }
  const c = new Combat([hero, hero, hero], [foe], [phoenix], 0, undefined, { downTurns: 2 })
  assert.ok(!c.canPlan(item))
  resolve(c, guard, guard, guard)
  c.hit(1, 200)
  c.hit(2, 200)
  c.endWave()
  assert.equal(c.party[1].down, 1)
  resolve(c, item)
  assert.deepEqual(
    c.party.map((h) => h.hp),
    [60, 24, 24],
  )
  assert.equal(c.items[0].count, 0)
  assert.equal(c.tp, 64)
  assert.equal(c.results[0].changes.length, 2)
  c.hit(2, 200)
  c.endWave()
  resolve(c, guard, guard)
  c.endWave()
  assert.equal(c.party[2].hp, 10)
  assert.deepEqual(
    c.aftermath.map((x) => x.kind),
    ['rise'],
  )
})

test('群体法术只结算一次 TP，群体安眠只带走疲惫的敌人', () => {
  const c = new Combat([hero], [{ ...foe, hp: 24 }, foe], [], 60)
  resolve(c, magic(5))
  assert.deepEqual(
    c.enemies.map((e) => e.hp),
    [7, 43],
  )
  c.endWave()
  resolve(c, magic(4))
  assert.deepEqual(
    c.enemies.map((e) => e.spared),
    [true, false],
  )
  assert.equal(c.tp, 30)
})

test('自定义动作异常时放弃整份草稿，已有行动和已预定资源保持原样', () => {
  const c = new Combat(
    [{ ...hero, hp: 12, maxHp: 60 }, hero, hero],
    [{ ...foe, acts: [{ name: '非法', mercy: 2, perform: () => ({ damage: NaN }) }] }],
    [{ name: '药', count: 1, heal: 12 }],
    100,
  )
  c.plan(item)
  c.plan(attack)
  c.plan(act)
  assert.throws(() => c.resolve(), RangeError)
  assert.equal(c.items[0].count, 1)
  assert.equal(c.party[0].hp, 12)
  assert.equal(c.enemies[0].hp, 60)
  assert.equal(c.plans.length, 3)
  assert.equal(c.phase, 'plan')
  assert.ok(c.undo())
  resolve(c, guard)
  assert.equal(c.items[0].count, 0)
})

test('末波状态可决定胜负，选令干扰最多压低到 1 HP', () => {
  for (const side of ['party', 'enemy']) {
    const b = new Encounter(
      {
        enemies: [foe],
        waves: [() => ({ duration: 0.05, box: { left: 0, right: 200, top: 0, bottom: 160 } })],
      },
      [hero],
    )
    const c = b.combat
    assert.equal(c.pressure(0, 100), 59)
    assert.equal(c.party[0].hp, 1)
    b.choose(5)
    c.affect(side, 0, { id: 'burn', name: '燃烧', regen: -80, turns: 1 })
    b.step(0, new Set(), new Set(['ok']))
    b.step(1, new Set(), new Set())
    assert.equal(b.stage, side === 'party' ? 'lost' : 'won')
  }
})

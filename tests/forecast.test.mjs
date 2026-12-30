/** @file 逐条对照试算与真正提交。验证查询不触发状态机、脚本或消耗。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Combat, Encounter } from '../src/engine/index.ts'
const mage = {
  name: '蓝',
  hp: 33,
  maxHp: 45,
  attack: 25,
  skills: [
    { name: '火', cost: 12, effect: { damage: 18 } },
    { name: '雨', cost: 8, effect: { heal: 11 } },
    { name: '风', cost: 3, effect: { mercy: 41, all: true } },
    { name: '雪', cost: 18, effect: { damage: 30, all: true, freeze: true } },
    { name: '月', cost: 2, effect: { pacify: true } },
  ],
}
const foe = { name: '虾', hp: 57, defense: 3, acts: [{ name: '听', mercy: 65 }], spareGain: 8 }
const items = [
  { name: '饼', count: 1, heal: 7, tp: 18 },
  { name: '钟', count: 1, heal: 9, reviveOnly: true },
]
const atk = { kind: 'attack', target: 0 },
  spare = { kind: 'spare', target: 0 },
  defend = { kind: 'defend', target: 0 }
const magic = (index, target = 0) => ({ kind: 'magic', index, target })
const act = { kind: 'act', index: 0, target: 0 }
const item = { kind: 'item', index: 0, target: 0 }

function outcome(c) {
  return {
    party: c.party.map(({ hp, defending, statuses }) => ({ hp, defending, statuses })),
    enemies: c.enemies.map(({ hp, mercy, tired, outcome, statuses }) => ({
      hp,
      mercy,
      tired,
      ...(outcome && { outcome }),
      statuses,
    })),
    items: c.items.map((i) => i.count),
    tp: c.tp,
    won: c.phase === 'won',
    steps: c.results.map(({ plan: { actor, command }, cost, gain, changes, blocked }) => ({
      actor,
      action: command.kind,
      target: command.target,
      cost,
      gain,
      changes,
      ...(blocked && { blocked }),
    })),
  }
}
function compare(c, command, quality = 1) {
  const before = JSON.stringify([outcome(c), c.actor, c.plans, c.availableTP, c.diagnostics.issues])
  const prediction = c.previewTurn(command, quality)
  assert.ok(prediction)
  assert.equal(
    JSON.stringify([outcome(c), c.actor, c.plans, c.availableTP, c.diagnostics.issues]),
    before,
  )
  assert.equal(c.plan(command), true)
  assert.deepEqual(c.previewTurn(undefined, quality), prediction)
  c.resolve(quality)
  assert.deepEqual(outcome(c), prediction)
  assert.equal(c.previewTurn(), undefined)
  return prediction
}
test('攻防修正、护盾、阶段门槛、时机、攻击 TP 的试算和结算共享一套公式', () => {
  for (const precision of [0, 0.1, 0.75, 1, 3, NaN, [0.8, 0.6]]) {
    const c = new Combat(
      [mage, mage],
      [
        {
          ...foe,
          gates: [{ hp: 29, mercy: 65 }],
          openingStatuses: [{ id: 'coat', name: '壳', turns: 2, shield: 9, defense: 3 }],
        },
      ],
      [],
      98,
      undefined,
      { attackTP: true },
    )
    c.affect('party', 0, { name: '好运', id: 'luck', attack: 6, turns: 2 })
    c.plan(atk)
    const turn = compare(c, atk, precision)
    if (precision === 1) {
      assert.equal(turn.tp, 100)
      assert.equal(turn.enemies[0].hp, 29)
      assert.equal(turn.enemies[0].tired, false)
      assert.equal(turn.steps[0].changes.find((v) => v.kind === 'shield').amount, 9)
    }
    assert.ok(Object.isFrozen(turn.steps[0].changes[0]))
    assert.throws(() => {
      turn.enemies[0].statuses[0].name = 'test'
    })
    assert.equal(c.enemies[0].statuses[0].name, '壳')
  }
})
test('先支付、后防御与物品即时补充保留上限。全体治疗和复活只改变生效的目标', () => {
  let c = new Combat([mage, mage, mage], [foe], items, 92, undefined, { defer: [['defend']] })
  c.plan(defend)
  c.plan(item)
  const turn = compare(c, magic(1, 2))
  assert.deepEqual(
    turn.steps.map((s) => s.actor),
    [1, 2, 0],
  )
  assert.deepEqual(turn.items, [0, 1])
  assert.deepEqual(
    turn.party.map((s) => s.hp),
    [40, 33, 44],
  )
  assert.equal(turn.tp, 100)
  c = new Combat([mage, { ...mage, hp: 0 }], [foe], items, 95)
  assert.equal(c.previewTurn({ ...item, index: 1 }), undefined)
  const revival = compare(c, { ...item, index: 1, target: 1 })
  assert.equal(revival.party[1].hp, 9)
  assert.equal(revival.steps[0].changes[0].kind, 'rise')
  c = new Combat([mage, mage], [foe], [{ ...items[0], all: true }], 22)
  c.plan(defend)
  assert.deepEqual(
    compare(c, item).party.map((v) => v.hp),
    [40, 40],
  )
})
test('先行动后饶恕、目标提前离场、安眠、全体冻结以及留在场上的候补保持正确的队列结果', () => {
  let c = new Combat([mage, mage], [{ ...foe, opening: { mercy: 35 } }], [], 0, undefined, {
    defer: [['spare']],
  })
  c.plan(spare)
  const mercy = compare(c, act)
  assert.deepEqual(
    mercy.steps.map((s) => s.action),
    ['act', 'spare'],
  )
  assert.equal(mercy.enemies[0].outcome, 'spared')
  assert.equal(mercy.won, true)
  c = new Combat([mage, mage], [{ ...foe, hp: 8 }, foe], [], 45)
  c.plan(atk)
  const escaped = compare(c, magic(0))
  assert.equal(escaped.steps[1].blocked, 'gone')
  assert.equal(escaped.tp, 45)
  c = new Combat([mage, mage], [{ ...foe, hp: 34 }], [], 45)
  c.plan(atk)
  assert.equal(compare(c, magic(4)).enemies[0].outcome, 'pacified')
  c = new Combat(
    [mage],
    [
      { ...foe, hp: 23 },
      { ...foe, hp: 55 },
      { ...foe, reserve: true },
    ],
    [],
    31,
  )
  const ice = compare(c, magic(3))
  assert.equal(ice.enemies[0].outcome, 'frozen')
  assert.equal(ice.enemies[1].hp, 28)
  assert.equal(ice.enemies[2].hp, 57)
})
test('条件、行动、反击与饶恕脚本不会被预演触发。群攻也检查其他目标和队列', () => {
  let calls = 0
  const script = () => {
    calls++
  }
  const c = new Combat(
    [mage, mage],
    [
      {
        ...foe,
        acts: [
          {
            name: '听',
            mercy: 0,
            when: () => {
              calls++
              return true
            },
            perform: script,
          },
          { name: '舞', mercy: 10, perform: script },
        ],
        onRefuse: script,
      },
      { ...foe, react: script },
    ],
    [],
    98,
  )
  for (const cmd of [act, { ...act, index: 1 }, spare, { ...atk, target: 1 }, magic(3)]) {
    assert.equal(c.previewTurn(cmd), undefined)
  }
  assert.equal(calls, 0)
  assert.equal(c.previewTurn(atk).enemies[0].hp, 35)
  assert.equal(c.previewTurn(magic(2)).enemies[1].mercy, 41)
  assert.equal(c.plan(act), true)
  assert.equal(calls, 1)
  assert.equal(c.previewTurn(defend), undefined)
  assert.equal(calls, 1)
  assert.equal(c.previewTurn({ ...item, index: 99 }), undefined)
  assert.deepEqual(c.diagnostics.issues, [])
})
test('菜单试算只接受当前目标阵营，查询不移动光标或重复发布目标事件', () => {
  const b = new Encounter({ enemies: [foe, foe], tp: 56, waves: [() => ({})] }, [mage, mage], items)
  let targets = 0
  b.scope.on('menu:target', () => targets++)
  assert.equal(b.previewTarget(), undefined)
  b.choose(0)
  for (let n = 0; n < 10; n++) assert.equal(b.previewTarget(b.options[1], 0.8).enemies[1].hp, 40)
  assert.equal(b.previewTarget({ ...b.options[0], side: 'party' }), undefined)
  assert.equal(b.cursor, 0)
  assert.equal(targets, 1)
  b.back()
  b.choose(2)
  b.choose(1)
  assert.equal(b.previewTarget().party[0].hp, 44)
  assert.equal(b.previewTarget().tp, 48)
  b.back()
  b.back()
  b.choose(1)
  assert.equal(b.previewTarget(), undefined)
  b.dispose()
})

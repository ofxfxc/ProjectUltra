import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Combat, Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
const { heroes } = project
const duet = { name: '二重奏', by: 'loy', helpers: ['miru'], cost: 12, mercy: 35 }
const chorus = { name: '齐奏', helpers: 'all', cost: 20, mercy: 55 }
const enemy = { name: '导演', hp: 42, acts: [duet, chorus] }
const act = (index = 0) => ({ kind: 'act', index, target: 0 })
const guard = { kind: 'defend', target: 0 }

test('合同行动占用队友和 TP，释放时不会改写初始配置', () => {
  const c = new Combat(heroes, [enemy], [], 30)
  assert.equal(c.plan(act()), true)
  assert.equal(c.actor, 1)
  assert.equal(c.availableTP, 18)
  assert.deepEqual(c.plans[0].helpers, [2])
  assert.equal(c.plan(act(1)), false)
  assert.equal(c.plan(act()), false)
  assert.ok(c.undo())
  assert.equal(c.actor, 0)
  assert.equal(c.tp, 30)
  assert.equal(c.availableTP, 30)
  assert.ok(c.plan(act(1)))
  assert.equal(c.actor, -1)
  assert.equal(c.resolve().length, 1)
  assert.equal(c.enemies[0].mercy, 55)
  assert.equal(c.tp, 10)
  assert.deepEqual(duet.helpers, ['miru'])
  c.endWave()
  assert.equal(c.round, 1)
  assert.equal(c.canPlan(act()), false)
})

test('缺席、倒下或已行动的成员不能协作，重复 ID 不能混入队伍', () => {
  const absent = new Combat(heroes.slice(0, 2), [enemy], [], 30)
  assert.ok(!absent.canPlan(act()))
  const ko = new Combat([heroes[0], heroes[1], { ...heroes[2], hp: 0, maxHp: 72 }], [enemy], [], 30)
  assert.ok(!ko.canPlan(act()))
  assert.ok(!ko.canPlan(act(1)))
  assert.throws(() => new Combat([heroes[0], heroes[0]], [enemy]), RangeError)
  const c = new Combat(heroes, [enemy], [], 100)
  c.plan(guard)
  assert.ok(!c.canPlan(act(1)))
})

test('合同行动提供稳定的运行时上下文，目标提前退场时不扣费', () => {
  let calls = 0
  const c = new Combat(
    heroes,
    [
      {
        ...enemy,
        hp: 10,
        acts: [
          {
            ...duet,
            by: 'fei',
            perform: (_, __, ctx) => {
              calls++
              assert.equal(ctx.party[ctx.helpers[0]].id, 'miru')
              assert.equal(ctx.actor, 1)
              assert.equal(ctx.round, 0)
              return { mercy: 83 }
            },
          },
        ],
      },
      enemy,
    ],
    [],
    20,
  )
  c.plan({ kind: 'attack', target: 0 })
  c.plan(act())
  c.resolve()
  assert.equal(c.tp, 20)
  assert.equal(calls, 0)
  const second = new Combat(heroes, [{ ...enemy, acts: c.enemies[0].acts }], [], 20)
  second.plan(guard)
  second.plan(act())
  second.resolve()
  assert.equal(second.enemies[0].mercy, 83)
  assert.equal(calls, 1)
})

test('队员专属指令按原始下标执行。界面撤销后恢复合作者与资源', () => {
  const battle = new Game(project).encounter('maestro')
  const select = (i) => battle.choose(i)
  select(1)
  select(0)
  assert.match(battle.options[2].hint, /米露/)
  select(2)
  assert.equal(battle.combat.actor, 1)
  assert.equal(battle.combat.availableTP, 20)
  select(1)
  select(0)
  assert.deepEqual(
    battle.options.map((o) => o.id),
    [0, 1, 4],
  )
  assert.equal(battle.options[2].text, '放慢拍子')
  for (let i = 0; i < 3; i++) battle.step(0, new Set(), new Set(['back']))
  assert.equal(battle.combat.actor, 0)
  assert.equal(battle.combat.availableTP, 28)
  select(1)
  select(0)
  select(3)
  assert.equal(battle.stage, 'log')
  assert.equal(battle.log.length, 1)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { enlist } from '../src/maker/casting.ts'
import { battleSettings } from '../src/maker/project/tuning.ts'
import { assertProject } from '../src/author/index.ts'

test('同一个草稿可定制队员的安眠魔法、TP 来源、每个对手的反馈和各指令结算批次', () => {
  const d = fresh()
  d.tuning = {
    tp: 24,
    darkness: true,
    fixed: true,
    attackTP: 7,
    hitTP: 1,
    downTurns: 0,
    pacify: true,
    cost: 9,
    ranks: { act: 0, attack: 6, pacify: 2, spare: 2, magic: 1 },
  }
  d.tiredAt = 65
  d.spareGain = 15
  enlist(d, 'enemy-0')
  const data = readDraft(d)
  assert.equal(data.foes[0].spareGain, 15)
  assert.equal(data.foes[0].tiredAt, 65)
  data.foes[0].spareGain = 0
  data.foes[0].tiredAt = 0
  const project = makeGame(data)
  assertProject(project)
  const g = new Game(project)
  const b = g.encounter('dusk')
  const c = b.combat
  assert.equal(c.defendTP, 2)
  assert.equal(c.darkness, true)
  assert.equal(c.tp, 24)
  assert.equal(c.party[1].skills[1].cost, 9)
  assert.equal(c.party[1].skills[1].effect.pacify, true)
  assert.deepEqual(
    c.enemies.map((e) => e.tiredAt),
    [0.65, 0],
  )
  assert.deepEqual(project.battleRules.defer, [['magic'], ['spare', 'pacify'], ['attack']])
  assert.deepEqual(project.battleRules.attackTP, 7)
  assert.equal(project.battleRules.downTurns, 0)
  assert.ok(c.plan({ kind: 'spare', target: 0 }))
  assert.ok(c.plan({ kind: 'spare', target: 1 }))
  c.resolve()
  assert.deepEqual(
    c.enemies.map((e) => e.mercy),
    [15, 0],
  )
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
test('旧稿不增加魔法或开场 TP。校验各个数值和结算顺序，关闭普通攻击奖励可取 0', () => {
  const d = fresh()
  assert.equal(makeGame(d).heroes[1].skills.length, 1)
  assert.deepEqual(battleSettings(), {
    attackTP: true,
    transition: { enter: 0.5, exit: 0.28 },
    downTurns: 3,
  })
  assert.equal(battleSettings({ fixed: true, attackTP: 0 }).attackTP, 0)
  for (const t of [
    null,
    { tp: -1 },
    { cost: 101 },
    { ranks: { spare: 7 } },
    { ranks: { magic: null } },
    { darkness: 'false' },
  ])
    assert.throws(() => readDraft({ ...d, tuning: t }), /tuning/)
  for (const key of ['spareGain', 'tiredAt'])
    assert.throws(() => readDraft({ ...d, [key]: 100.5 }), new RegExp(key))
})

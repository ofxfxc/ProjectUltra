/** @file 选招用真实遭遇与弹幕验证。每个角色、每种规则分别按实际选中的次数前进。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { assertProject } from '../src/author/index.ts'
import { fresh, preset } from '../src/maker/defaults.ts'
import { enlist } from '../src/maker/casting.ts'
import { addBattle, assignRole, fixCast } from '../src/maker/battle-book.ts'
import { expandActs } from '../src/maker/project/act-set.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { nextRule, changeWave, linked } from '../src/maker/project/tactics.ts'
import { seriesTrack } from '../src/maker/project/series.ts'
import { staging } from '../src/maker/project/members.ts'
import { turn, defend, act, spare, off, ok } from './one-act.mjs'
const sequence = (...steps) => ({ steps, order: 'loop' })
function draft() {
  const d = fresh()
  d.waves = ['free', 'free', 'free'].map((mode, i) => ({
    ...preset(mode),
    speed: 140 + i * 10,
    damage: 2 + i,
    beat: 310,
    columns: ['o.......', ...Array(7).fill('........')],
  }))
  return d
}
function start(d) {
  const p = makeGame(readDraft(d))
  assertProject(p)
  const g = new Game(p)
  g.world.interact('guide')
  for (let i = 0; i < 20 && !g.battle; i++) g.step(1 / 60, off, ok)
  const b = g.battle,
    turns = [],
    bursts = []
  // team.intents 保留原始谱面编号。组合后的 intents 含变换函数，实际效果另在 bullet:spawn 核对。
  b.scope.on('team:intents', ({ data }) => turns.push(data.team.intents.map((r) => [r.source, r.wave])))
  b.scope.on('bullet:spawn', ({ data: { bullet } }) =>
    bursts.push([bullet.source, bullet.dx, bullet.damage]),
  )
  const close = () => {
    assert.deepEqual(g.diagnostics.issues, [])
    g.dispose()
  }
  return { g, b, turns, bursts, close }
}
test('特殊规则抢占常规序列，两个序列只在各自出手时前进，休息消耗一格', () => {
  const d = draft()
  const r = { ...nextRule([], 0), wave: sequence(2, 'rest', 1), cooldown: 1 }
  d.tactics = { rules: [r], fallback: sequence(1, 0) }
  const { g, b, turns, bursts, close } = start(d)
  for (let i = 0; i < 6; i++) turn(g, defend, defend)
  assert.deepEqual(
    turns.map((t) => t[0][1]),
    [2, 1, undefined, 0, 1, 1],
  )
  assert.deepEqual(
    bursts.map((t) => t[2]),
    [4, 3, 2, 3, 3],
  )
  assert.equal(b.combat.agents[0].timesUsed('fallback'), 3)
  assert.equal(b.combat.agents[0].timesUsed('rule-1'), 3)
  close()
})
test('一个敌人离场后搭档保留自己的位置、弹源和方向，后续顺序不受另一人的离开影响', () => {
  const d = draft()
  const id = enlist(d)
  d.tactics = { rules: [], fallback: sequence(2, 0) }
  d.foes[0].tactics = { rules: [], fallback: sequence(0, 2, 1) }
  const { g, b, turns, bursts, close } = start(d)
  turn(g, act(0), defend)
  turn(g, act(1), spare)
  turn(g, defend, defend)
  assert.equal(b.combat.agents[1].id, id)
  assert.deepEqual(turns, [
    [
      [0, 2],
      [1, 0],
    ],
    [[1, 2]],
    [[1, 1]],
  ])
  assert.deepEqual(bursts, [
    [0, -160, 4],
    [1, 140, 2],
    [1, 160, 4],
    [1, 150, 3],
  ])
  close()
})
test('单人轮值时未出手的序列暂停，来回两端不重复', () => {
  const d = draft()
  enlist(d)
  d.conduct = 'solo'
  d.tactics = { rules: [], fallback: { order: 'pingPong', steps: [0, 1, 2] } }
  d.foes[0].tactics = { rules: [], fallback: sequence('rest', 0) }
  const { g, b, turns, close } = start(d)
  for (let i = 0; i < 8; i++) turn(g, defend, defend)
  assert.deepEqual(
    turns.map((t) => t[0]),
    [
      [0, 0],
      [1, undefined],
      [0, 1],
      [1, 0],
      [0, 2],
      [1, undefined],
      [0, 1],
      [1, 0],
    ],
  )
  assert.equal(b.combat.agents[1].timesUsed('fallback'), 4)
  close()
})
test('给客席角色单开一场后也会带上自己的方向、轨道和起拍', () => {
  const d = draft()
  fixCast(d)
  const guest = enlist(d),
    battle = addBattle(d)
  assert.ok(assignRole(d, battle, 'enemy-0', false))
  d.map.talkBattle = battle
  d.foes[0].tactics = { rules: [], fallback: sequence(0) }
  const { g, b, bursts, close } = start(d)
  assert.equal(b.id, battle)
  assert.equal(b.combat.agents[0].id, guest)
  turn(g, defend, defend)
  assert.deepEqual(bursts, [[0, 140, 2]])
  close()
  const parts = Array.from({ length: 24 }, (_, i) => staging(i))
  assert.equal(new Set(parts.map((p) => p.delay)).size, 24)
  assert.ok(parts.every((p) => p.shift >= 0 && p.shift < 8 && p.delay <= 3000))
})
test('洗牌按角色和规则分流。显式相同种子可让两个演员同步', () => {
  const s = { ...sequence(0, 1, 2), order: 'shuffle' }
  const path = (owner, move) => {
    const p = seriesTrack(s, owner, move)
    return Array.from({ length: 30 }, (_, i) => p.at(i))
  }
  assert.notDeepEqual(path('enemy-1', 1), path('enemy-2', 1))
  assert.notDeepEqual(path('enemy-1', 1), path('enemy-1', 0))
  s.seed = 0
  assert.deepEqual(path('enemy-1', 1), path('enemy-2', 0))
})
test('插入谱面后同时迁移不同位置的重复引用，拒绝删除仍被任何序列使用的波次', () => {
  const d = draft()
  const r = { ...nextRule([], 0), wave: sequence(2, 1, 2, 'rest') }
  d.tactics = { rules: [r], fallback: sequence('rest', 1) }
  assert.ok(linked(d.tactics, 1))
  assert.equal(changeWave(d, 1), false)
  assert.ok(changeWave(d, 1, preset('guard')))
  assert.deepEqual(r.wave.steps, [3, 2, 3, 'rest'])
  assert.deepEqual(d.tactics.fallback.steps, ['rest', 2])
  assert.equal(changeWave(d, 3), false)
  assert.ok(changeWave(d, 0))
  assert.deepEqual(r.wave.steps, [2, 1, 2, 'rest'])
  const copy = readDraft(d)
  r.wave.steps[0] = 0
  assert.equal(copy.tactics.rules[0].wave.steps[0], 2)
})
test('禁止坏种子、空序列、无效模式、越界和嵌套序列', () => {
  const d = draft()
  for (const fallback of [
    sequence(),
    sequence(...Array(33).fill(0)),
    sequence(-1),
    sequence(3),
    sequence('cycle'),
    sequence(sequence(1)),
    { ...sequence(0), seed: 4294967296 },
    { ...sequence(0), order: 'soft' },
  ]) {
    d.tactics = { rules: [], fallback }
    assert.throws(() => readDraft(d), /tactics.fallback/)
  }
})

test('个人停手保留自己的序列，搭档根据疲惫人数、可以出招的数量和特定成员的状态改变攻击', () => {
  const d = draft()
  enlist(d)
  const set = (d.actSet = expandActs(d))
  set.statuses = [
    {
      id: 1,
      name: { 'zh-CN': '遮光罩', en: 'Cover', ja: '遮光板' },
      turns: 1,
      awareness: 'tired',
      pause: true,
      opening: true,
    },
  ]
  d.tactics = { rules: [], fallback: sequence(2, 1, 0) }
  const tests = [
    { fact: 'ready', who: 'enemy-0', op: 'eq', value: 0 },
    { fact: 'readyCount', op: 'eq', value: 1 },
    { fact: 'tiredCount', op: 'eq', value: 1 },
  ]
  d.foes[0].tactics = { rules: [{ ...nextRule([], 0), tests, wave: 0 }], fallback: sequence(1, 2) }
  const { g, b, turns, close } = start(d)
  turn(g, defend, defend)
  assert.equal(b.combat.agents[0].lastDecision.pausedBy.id, 'state-1')
  assert.equal(b.combat.agents[0].timesUsed('fallback'), 0)
  assert.deepEqual(
    b.combat.agents[1].lastDecision.choices[0].observations.map((row) => row.value),
    [0, 1, 1],
  )
  turn(g, defend, defend)
  turn(g, defend, defend)
  assert.deepEqual(turns, [
    [[1, 0]],
    [
      [0, 2],
      [1, 1],
    ],
    [
      [0, 1],
      [1, 2],
    ],
  ])
  close()
  d.conduct = 'solo'
  const next = start(d)
  turn(next.g, defend, defend)
  assert.deepEqual(next.turns, [[[1, 0]]])
  next.close()
  for (const change of [{ pause: 'true' }, { awareness: 'pause' }]) {
    const wrong = structuredClone(d)
    Object.assign(wrong.actSet.statuses[0], change)
    assert.throws(() => readDraft(wrong), /actSet.statuses/)
  }
})

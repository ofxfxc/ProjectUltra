/** @file 同一对检票员。先补票、先离场、单人过关和不同冰封顺序经过正式结算。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect, leave, round, at, magic, peace } from './rail-combat.mjs'
import { visible, score, arrival, reachDoor, board } from './rail.mjs'
import { act, attack, spare, defend } from './one-act.mjs'
import { move, has, tick, use, reload } from './walk.mjs'
import { languages } from '../src/maker/project/draft.ts'

function proof(g, frozen) {
  for (const i of [0, 1]) {
    const key = i ? 'punch' : 'clock'
    assert.equal(has(g, i ? 'L' : 'K'), frozen)
    assert.equal(has(g, i ? 'N' : 'M'), !frozen)
    assert.ok(!visible(g, key))
    assert.ok(visible(g, key + (frozen ? 'ice' : 'off')))
    assert.ok(!visible(g, key + (frozen ? 'off' : 'ice')))
  }
}
for (const tag of languages)
  test('检票、合作借时、擦得票根、双人让路并保存 ' + tag, () => {
    const g = inspect(tag)
    peace(g)
    proof(g, false)
    reload(g)
    proof(g, false)
    assert.ok(has(g, 'J'))
    move(g, 506)
    assert.ok(use(g, 'clockoff')[0].length)
    move(g, 612)
    assert.ok(use(g, 'punchoff')[0].length)
    g.dispose()
  })
for (const first of [0, 1])
  test('冰封次序决定冲刺或射击，回到车上分别调查冰像 ' + first, () => {
    const g = inspect('zh-CN')
    const music = score(g)
    assert.equal(music.bpm, 162)
    assert.equal(music.mix.lead, 1)
    assert.equal(music.mix.answer, 1)
    const start = round(g, at(attack, first), defend, magic(0, first))
    const solo = first === 0 ? round(g, defend, defend, magic(0, 0)) : start
    assert.deepEqual(solo, [first === 0 ? 'shot' : 'dash'])
    const c = g.battle.combat
    assert.equal(c.enemies[first].outcome, 'frozen')
    assert.equal(c.agents[1 - first].lastMove, 'rule-1')
    const rest = score(g)
    assert.equal(rest.lines, music.lines)
    assert.equal(rest.mix.lead, first)
    assert.equal(rest.mix.answer, 1 - first)
    assert.equal(rest.mix.pulse, 0.76)
    const other = 1 - first
    round(g, at(attack, other), defend, magic(0, other))
    if (g.battle?.stage === 'command') round(g, defend, defend, magic(0, other))
    leave(g)
    proof(g, true)
    reload(g)
    proof(g, true)
    move(g, 506)
    assert.match(use(g, 'clockice')[0], /分针/)
    move(g, 612)
    assert.match(use(g, 'punchice')[0], /往返/)
    g.dispose()
  })
test('撤下工具箱和光源后可由队长用纸条与让座独自过关', () => {
  const g = inspect('zh-CN', false)
  const q = g.battle.lineup.request({ party: { withdraw: [1, 2] } })
  tick(g, 2)
  assert.equal(q.status, 'applied')
  assert.deepEqual(g.battle.combat.fielded, [0])
  for (const a of [act(0), act(2), act(2), spare, at(act(2)), at(act(1)), at(act(3)), at(spare)])
    round(g, a)
  leave(g)
  proof(g, false)
  assert.ok(!visible(g, 'wick'))
  g.dispose()
})

test('月台音乐先听见车轮，再放进全部声部', () => {
  const g = arrival()
  const a = score(g)
  assert.equal(a.bpm, 116)
  assert.equal(a.mix.pulse, 0)
  reachDoor(g)
  const b = score(g)
  assert.equal(b.lines, a.lines)
  assert.equal(b.mix.pulse, 0.66)
  tick(g, 462)
  assert.equal(score(g), 'duskwing')
  board(g)
  assert.equal(score(g), 'duskwing')
  g.dispose()
})

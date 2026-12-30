/** @file 地图与选招之间的双向信号。走真实对话与轮次，检查剧情、独立试战和多游戏之间的隔离。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { nextRule } from '../src/maker/project/tactics.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { wire } from '../src/maker/project/fixtures.ts'
import { activeMove } from '../src/maker/project/circuit.ts'

const ok = new Set(['ok']),
  off = new Set()
const defend = { kind: 'defend', target: 0 }
const act = (index) => ({ kind: 'act', target: 0, index })
const spare = { kind: 'spare', target: 0 }

function scene() {
  const d = fresh()
  const first = nextRule([], 0)
  first.tests = [{ fact: 'wireA', op: 'eq', value: 1 }]
  first.limit = 1
  first.wave = 'rest'
  first.lock = 'attack'
  first.send = { channel: 'B', write: 'toggle' }
  const second = nextRule([first], 0)
  second.tests = [{ fact: 'wireB', op: 'eq', value: 1 }]
  second.send = { channel: 'A', write: 'off' }
  second.wave = 'rest'
  d.tactics = { rules: [first, second], fallback: 'rest' }
  const lever = newPiece('prop-lever', { x: 140, y: 328 }, 'switch')
  const prize = newPiece('prop-coin', { x: 498, y: 328 }, 'take')
  prize.show = 'on'
  prize.watch = 'B'
  d.pieces = [lever, prize]
  return d
}
function play(g) {
  assert.ok(g.world.interact('prop-lever'))
  assert.ok(g.world.has(wire('A')))
  assert.ok(g.world.interact('guide'))
  for (let i = 0; i < 7 && !g.battle; i++) g.step(1 / 60, off, ok)
  assert.ok(g.battle?.story)
  return g.battle
}
function turn(b, first = defend, second = defend) {
  assert.equal(b.stage, 'command')
  b.submit(first)
  b.submit(second)
  assert.equal(b.stage, 'log')
  for (let i = 0; i < 80 && b.stage !== 'command' && !b.finished; i++) b.step(0.04, off, ok)
}
test('世界信号触发选招，信号写入下一轮，战斗结算后才改变地图并随档恢复', () => {
  const p = makeGame(readDraft(scene()))
  const g = new Game(p),
    other = new Game(p)
  const b = play(g)
  const isolated = other.encounter('dusk')
  turn(isolated)
  assert.equal(isolated.combat.agents[0].lastMove, 'fallback')
  b.events.on('team:intents', ({ data }) => {
    data.intents = [...data.intents, ...data.intents]
  })
  turn(b, act(0))
  const owner = b.combat.agents[0]
  assert.equal(activeMove(owner, b.round), 'rule-1')
  assert.equal(owner.memory.get(wire('B')), true)
  assert.deepEqual(b.menu.locked, ['attack'])
  assert.equal(g.world.has(wire('B')), false)
  assert.ok(!g.save().world.flags.includes(wire('B')))
  turn(b, act(1))
  assert.equal(activeMove(owner, b.round), 'rule-2')
  assert.equal(owner.memory.get(wire('A')), false)
  assert.ok(g.world.has(wire('A')))
  assert.ok(!g.world.npcs.some((n) => n.id === 'prop-coin'))
  turn(b, spare)
  assert.equal(b.stage, 'won')
  g.step(0.01, off, ok)
  assert.ok(!g.battle)
  assert.equal(g.world.has(wire('A')), false)
  assert.equal(g.world.has(wire('B')), true)
  assert.ok(g.world.npcs.some((n) => n.id === 'prop-coin'))
  assert.ok(g.world.has('safe'))
  assert.ok(!other.world.has(wire('B')))
  assert.ok(other.restore(g.save()))
  assert.ok(other.world.npcs.some((n) => n.id === 'prop-coin'))
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
  other.dispose()
})
test('单人或整队拦截都不写回通道、不封锁指令，独立试战与逃离保留原场景', () => {
  for (const signal of ['enemy:intent', 'team:intents', undefined]) {
    const g = new Game(makeGame(readDraft(scene())))
    const b = play(g)
    if (signal) b.events.on(signal, (e) => e.cancel())
    turn(b)
    const a = b.combat.agents[0]
    assert.equal(a.timesUsed('rule-1'), 1)
    assert.equal(a.memory.get(wire('B')), !signal)
    assert.equal(!!b.menu.locked, !signal)
    assert.ok(b.leave({ id: 'retreat' }))
    g.step(0.01, off, ok)
    assert.equal(g.world.has(wire('B')), false)
    assert.ok(g.world.has(wire('A')))
    g.dispose()
  }
})
test('导入不接受非法通道、操作或信号值', () => {
  for (const [key, bad] of [
    ['channel', 'Q'],
    ['write', 'erase'],
  ]) {
    const d = scene()
    d.tactics.rules[0].send[key] = bad
    assert.throws(() => readDraft(d), new RegExp('rules.0.send.' + key))
  }
  const d = scene()
  d.tactics.rules[0].tests[0].value = 2
  assert.throws(() => readDraft(d), /rules.0.tests.0.value/)
})

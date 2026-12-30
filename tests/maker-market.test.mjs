/** @file 从摊位走到烟花。进度只靠输入、战斗结果与实际读档推进。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { topActivity } from '../src/engine/index.ts'
import { whalelight } from '../src/maker/examples/market.ts'
import { languages } from '../src/maker/project/draft.ts'
import { attack, defend, spare, act, turn } from './one-act.mjs'
import { tap, has, reload, eye, tick, move, say, use, loadDraft } from './walk.mjs'

const at = (command, target) => ({ ...command, target })
const npc = (g, id) => g.world.npcs.find((a) => a.id === 'prop-' + id)
const start = (locale) => loadDraft(whalelight(locale))
const room = (g, id) => assert.equal(g.world.room.id, id)

function ticket(g, seat) {
  tick(g, 120)
  assert.equal(say(g).length, 2)
  assert.ok(has(g, 'F'))
  move(g, 620)
  const lines = use(g, 'counter', seat ? 0 : 1)
  assert.equal(lines.length, 6)
  assert.equal(has(g, 'B'), seat)
  assert.ok(has(g, 'A'))
  reload(g)
  move(g, 262)
  assert.equal(use(g, 'drummer').length, 4)
  assert.equal(g.battle.id, 'dusk')
}

function stamps(g, cook = true, drum = true) {
  assert.equal(g.battle.stage, 'won')
  tap(g)
  say(g)
  tick(g, 3)
  assert.ok(!g.battle && has(g, 'O') && g.world.has('done'))
  assert.equal(has(g, 'J'), cook)
  assert.equal(has(g, 'K'), drum)
  assert.ok(!npc(g, 'drummer') && !npc(g, 'cook'))
  assert.equal(g.gold, 15)
}

function share(g) {
  const b = g.battle
  const mercy = () => b.combat.enemies.map((e) => e.mercy)
  turn(g, act(0), at(act(0), 1))
  assert.deepEqual(mercy(), [45, 50])
  assert.ok(b.combat.enemies.every((e) => e.statuses.every((s) => !s.seal)))
  turn(g, act(1), at(act(1), 1))
  assert.deepEqual(mercy(), [100, 100])
  assert.ok(b.combat.party.every((a) => a.statuses.some((s) => s.regen === 3)))
  turn(g, spare, at(spare, 1))
  stamps(g)
}

function bridge(g, cook = true, drum = true) {
  move(g, 414)
  use(g, 'east0')
  tick(g, 40)
  room(g, 'room-echo')
  assert.equal(eye(g), 'slant')
  move(g, 242)
  assert.ok(has(g, 'C') && !has(g, 'E'))
  reload(g)
  tick(g, 145)
  assert.ok(has(g, 'D') && has(g, 'E'))
  assert.equal(eye(g), 'plan')
  reload(g)
  move(g, 677)
  use(g, 'east1')
  tick(g, 60)
  room(g, 'room-lights')
  assert.equal(!!npc(g, 'cookseat'), cook)
  assert.equal(!!npc(g, 'drummerseat'), drum)
  assert.ok(npc(g, 'whale') && !npc(g, 'guest'))
  move(g, 385)
  tick(g)
  assert.ok(has(g, 'P'))
  reload(g)
  use(g, 'whale')
  assert.equal(g.battle.id, 'battle-1')
}

function knots(g, seat) {
  const b = g.battle,
    e = b.combat.enemies[0]
  const modes = []
  b.scope.on('arena:volley', ({ data: { arena } }) => modes.push(arena.mode))
  const stage = (n, mercy) => {
    assert.equal(e.stage, n)
    assert.equal(e.mercy, mercy)
    assert.ok(e.statuses.some((s) => s.id === 'enemy-2-state-' + (n + 1)))
  }
  stage(0, 0)
  turn(g, act(0), defend)
  stage(1, 34)
  modes.length = 0
  turn(g, act(1), defend)
  stage(2, 68)
  assert.ok(modes.includes(seat ? 'shot' : 'gravity'), JSON.stringify(modes.slice(0, 6)))
  turn(g, act(2), defend)
  stage(2, 100)
  turn(g, spare, defend)
}

function ending(g, route) {
  assert.equal(g.battle.stage, 'won')
  tap(g)
  assert.ok(has(g, 'G') && !has(g, 'I'))
  assert.equal(has(g, 'H'), route !== 'wick')
  tap(g)
  assert.match(g.world.dialogue?.scene, /^prop-whale\.line\.\d+\.reel$/)
  const lines = say(g)
  tick(g, 8)
  assert.ok(has(g, 'I'))
  reload(g)
  assert.ok(!npc(g, 'whale'))
  assert.deepEqual(
    ['boat', 'guest', 'wick'].filter((id) => npc(g, id)),
    [route],
  )
  assert.equal(!!npc(g, 'front'), has(g, 'B'))
  move(g, 300, 'y')
  assert.equal(use(g, route).length, 1)
  assert.deepEqual(g.diagnostics.issues, [])
  return lines
}

for (const [i, locale] of languages.entries())
  test('取票、接团子、脚步合奏、解开两个绳结，谢幕后读回对应实物 ' + locale, () => {
    const g = start(locale),
      seat = i !== 1
    ticket(g, seat)
    share(g)
    bridge(g)
    knots(g, seat)
    const lines = ending(g, seat ? 'guest' : 'boat')
    assert.ok(has(g, 'N'))
    assert.equal(lines.length, 3)
    g.dispose()
  })

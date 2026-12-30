/** @file 从摊位走到烟花。进度只靠输入、战斗结果与实际读档推进。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { styles, sceneLoop } from '../src/player/index.ts'
import { topActivity } from '../src/engine/index.ts'
import { whalelight } from '../src/maker/examples/market.ts'
import { languages } from '../src/maker/project/draft.ts'
import { attack, defend, spare, act, turn } from './one-act.mjs'
import { tap, has, reload, eye, tick, move, say, use, loadDraft } from './walk.mjs'

const at = (command, target) => ({ ...command, target })
const npc = (g, id) => g.world.npcs.find((a) => a.id === 'prop-' + id)
const start = (locale) => loadDraft(whalelight(locale))
const room = (g, id) => assert.equal(g.world.room.id, id)

function theme(game) {
  const battle = game.battle,
    scene = battle ? 'battle' : 'world'
  return styles.score.resolve(game.events, { track: scene }, { game, battle, scene }).track
}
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
  const music = theme(g)
  assert.equal(music.lines, sceneLoop('fair').lines)
  assert.equal(music.mix.pulse, 0)
  assert.equal(music.mix.answer, 0)
  move(g, 242)
  assert.equal(theme(g).mix.pulse, 0.42)
  assert.equal(theme(g).lines, music.lines)
  assert.ok(has(g, 'C') && !has(g, 'E'))
  reload(g)
  tick(g, 145)
  assert.ok(has(g, 'D') && has(g, 'E'))
  assert.equal(eye(g), 'plan')
  assert.equal(theme(g), 'fair')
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
  const music = theme(g)
  assert.equal(music.lines, sceneLoop('ascent').lines)
  assert.equal(music.mix.pulse, 0.3)
  assert.equal(music.mix.answer, 0.16)
  turn(g, act(0), defend)
  stage(1, 34)
  assert.equal(theme(g).mix.answer, 1)
  assert.equal(theme(g).mix.pulse, 1)
  assert.equal(theme(g).mix.air, 0.45)
  assert.equal(theme(g).lines, music.lines)
  modes.length = 0
  turn(g, act(1), defend)
  stage(2, 68)
  assert.equal(theme(g).mix.air, 1)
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

test('先看摊主拿不到章，取茶时读档能保留地面物和容量，招财猫打开存档菜单', () => {
  const g = start()
  move(g, 264)
  assert.equal(use(g, 'drummer').length, 1)
  assert.ok(!g.battle && !g.world.has('done'))
  move(g, 90)
  use(g, 'tea')
  assert.ok(has(g, 'M') && !has(g, 'L'))
  reload(g)
  const prize = npc(g, 'tea-prize')
  assert.ok(prize)
  move(g, prize.x)
  move(g, prize.y, 'y')
  if (npc(g, 'tea-prize')) use(g, 'tea-prize')
  tick(g, 5)
  assert.ok(has(g, 'L') && !npc(g, 'tea-prize'))
  assert.equal(g.bag[0].count, 3)
  reload(g)
  assert.ok(!npc(g, 'tea-prize'))
  move(g, 330, 'y')
  move(g, 673)
  use(g, 'save0')
  assert.equal(topActivity(g.events)?.id, 'save/prop-save0')
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('加演让锵仔进入可安抚状态，单独离场后团团有一轮不发弹，合奏不会残留', () => {
  const g = start()
  ticket(g, false)
  const b = g.battle
  const sources = []
  b.scope.on('arena:volley', ({ data }) => sources.push(data.volley.source))
  turn(g, act(0), at(act(0), 1))
  turn(g, defend, at(act(2), 1))
  assert.ok(b.combat.enemies[1].tired)
  sources.length = 0
  turn(g, act(1), { kind: 'magic', target: 1, index: 1 })
  assert.equal(b.combat.enemies[1].outcome, 'pacified')
  assert.equal(theme(g).mix.answer, 0)
  assert.equal(theme(g).mix.pulse, 0.35)
  assert.equal(b.combat.enemies[0].mercy, 100)
  assert.equal(sources.length, 0)
  turn(g, spare, defend)
  stamps(g)
  g.dispose()
})

for (const gone of [0, 1])
  test('失去同伴后只保留在场者的独奏，观众席和谢幕物件保留结果 ' + gone, () => {
    const g = start()
    ticket(g, true)
    const b = g.battle,
      live = 1 - gone,
      hit = at(attack, gone)
    const sources = new Set(),
      modes = new Set()
    b.scope.on('arena:volley', ({ data }) => {
      sources.add(data.volley.source)
      modes.add(data.arena.mode)
    })
    const whole = theme(g)
    assert.equal(whole.lines, sceneLoop('clatter').lines)
    assert.equal(whole.mix.answer, 1)
    assert.equal(whole.mix.lead, 1)
    turn(g, hit, hit)
    assert.deepEqual(sources, new Set([0, 1]))
    sources.clear()
    modes.clear()
    turn(g, hit, hit)
    assert.equal(b.combat.enemies[gone].outcome, 'defeated')
    assert.deepEqual(sources, new Set([live]))
    const solo = theme(g)
    assert.equal(solo.lines, whole.lines)
    assert.equal(solo.mix.lead, gone)
    assert.equal(solo.mix.answer, live)
    assert.equal(solo, theme(g))
    assert.deepEqual(modes, new Set([gone ? 'free' : 'guard']))
    turn(g, at(act(0), live), defend)
    turn(g, at(act(1), live), defend)
    turn(g, at(spare, live), defend)
    stamps(g, !!gone, !gone)
    bridge(g, !!gone, !gone)
    for (let i = 0; i < 7 && !g.battle.finished; i++) turn(g, attack, attack)
    assert.equal(g.battle.combat.enemies[0].outcome, 'defeated')
    ending(g, 'wick')
    move(g, gone ? 549 : 201)
    assert.equal(use(g, gone ? 'cookseat' : 'drummerseat').length, 1)
    assert.deepEqual(g.diagnostics.issues, [])
    g.dispose()
  })

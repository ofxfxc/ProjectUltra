import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'

const empty = new Set()
function press(g, key = 'ok') {
  g.step(1 / 60, empty, new Set([key]))
}
function walk(g, dx, dy = 0) {
  g.step(
    Math.abs(dx || dy) / 128,
    new Set([dx ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up']),
    empty,
  )
}
function finish(g) {
  for (let n = 0; n < 12 && g.world.dialogue; n++) press(g)
  assert.ok(!g.world.dialogue)
}
function enter(room, x, y, ...flags) {
  const g = new Game(project)
  const s = g.save()
  s.world = {
    version: 1,
    room,
    hero: { x, y, dir: 'right' },
    trail: [
      { x, y },
      { x: x - 70, y },
    ],
    flags: ['credits', ...flags],
  }
  assert.ok(g.restore(s))
  return g
}
function runTurn(g, ...keys) {
  const b = g.battle
  for (const k of keys) {
    const index = b.options.findIndex((o) => o.id === k && !o.disabled)
    assert.notEqual(index, -1, '没有可选指令 ' + b.stage + ' ' + k)
    b.choose(index)
  }
  while (b.stage === 'timing') g.step(b.timing.next.at - b.timing.time, empty, new Set(['ok']))
  assert.equal(b.stage, 'log')
  press(g)
  for (let i = 0; i < 8 && b.stage === 'speech'; i++) press(g)
  for (let i = 0; i < 800 && b.stage === 'wave'; i++) g.step(1 / 60, empty, empty)
  assert.ok(['won', 'command'].includes(b.stage), b.stage)
  if (b.stage === 'won') press(g)
}
test('月台入口到末班车回港，实际移动、追击、双铃、招募、首领变招与和平终曲', () => {
  const g = enter('station', 128, 332, 'sunrise'),
    w = g.world
  walk(g, 120)
  assert.equal(w.dialogue.scene, 'arrive')
  finish(g)
  walk(g, 0, -58)
  walk(g, 500)
  assert.equal(w.encounter, 'snip')
  runTurn(g, 1, 0, 2, 4, 0)
  assert.equal(w.has('westWon'), true)
  walk(g, 752 - w.hero.x)
  walk(g, 0, 62)
  assert.equal(w.nearby.id, 'signalA')
  press(g)
  press(g)
  assert.equal(w.dialogue.scene, 'low')
  finish(g)
  walk(g, 1088 - w.hero.x)
  assert.equal(w.nearby.id, 'signalB')
  press(g)
  press(g)
  assert.equal(w.dialogue.scene, 'high')
  finish(g)
  assert.equal(w.room.solids.length, 2)
  walk(g, 820)
  assert.equal(w.encounter, 'shift')
  runTurn(g, 1, 0, 2, 4, 0)
  runTurn(g, 1, 1, 2, 4, 1)
  finish(g)
  assert.equal(w.has('joined.sniplet'), true)
  assert.equal(g.recruits.find((r) => r.id === 'sniplet').count, 3)
  walk(g, 230)
  assert.equal(w.room.id, 'coach')
  walk(g, 700)
  assert.equal(w.dialogue.scene, 'baton')
  finish(g)
  assert.equal(w.encounter, 'maestro')
  const checkpoint = JSON.parse(JSON.stringify(g.save()))
  assert.equal(g.restore(checkpoint), true)
  runTurn(g, 1, 0, 3)
  assert.equal(g.battle.combat.enemies[0].stage, 1)
  assert.equal(g.battle.options[0].id, 4)
  runTurn(g, 1, 0, 2, 5)
  assert.equal(g.battle.combat.enemies[0].stage, 2)
  runTurn(g, 1, 0, 2, 4, 0)
  finish(g)
  assert.ok(w.has('duet'))
  walk(g, 250)
  assert.equal(w.dialogue.scene, 'dawn')
  finish(g)
  assert.equal(w.value('battle.wins'), 3)
  walk(g, 320)
  assert.equal(w.room.id, 'pier')
  walk(g, -300)
  assert.equal(w.room.id, 'coach')
  assert.ok(w.has('depart'))
})

test('打错铃会重置开关。仅冻结检票员后才有冰票分支，切换语言和恢复选项后仍可破冰开门', () => {
  const g = enter('station', 320, 270, 'midnight', 'arrived'),
    w = g.world
  walk(g, 470)
  assert.equal(w.encounter, 'snip')
  runTurn(g, 5, 5, 5)
  runTurn(g, 5, 2, 1, 0, 5)
  assert.ok(w.has('westIce'))
  assert.ok(w.has('lost.sniplet'))
  finish(g)
  walk(g, 752 - w.hero.x)
  walk(g, 0, 66)
  press(g)
  finish(g)
  walk(g, 1088 - w.hero.x)
  press(g)
  assert.equal(w.dialogue.choices.length, 4)
  press(g, 'right')
  press(g)
  finish(g)
  assert.ok(!w.has('low'))
  assert.equal(w.value('missed'), 1)
  press(g)
  press(g, 'right')
  assert.equal(w.dialogue.choices[1].text, '插入冰票')
  g.i18n.use('ja')
  assert.equal(g.restore(g.save()), true)
  assert.equal(w.dialogue.choices[w.dialogue.selected].text, '氷の半券')
  press(g)
  assert.equal(w.dialogue.scene, 'crack')
  finish(g)
  assert.ok(w.has('frost') && w.has('boarding'))
})

test('招募支线和终章的四种结果各自触发一次，离开后不会重复领取奖励', () => {
  const g = enter('coach', 438, 322, 'joined.sniplet', 'joined.prismite')
  press(g)
  press(g)
  assert.equal(g.world.dialogue.choices.length, 2)
  press(g)
  assert.equal(g.world.dialogue.scene, 'choir')
  finish(g)
  assert.ok(g.world.has('encore'))
  for (const [flags, scene] of [
    [['encore', 'duet'], 'choir'],
    [['duet'], 'dawn'],
    [['broken', 'frost', 'lastIce'], 'snow'],
    [['broken'], 'railDark'],
  ]) {
    const actor = enter('coach', 790, 328, 'overture', ...flags)
    walk(actor, 140)
    assert.equal(actor.world.dialogue.scene, scene)
    finish(actor)
    assert.ok(actor.world.has('depart'))
    assert.ok(actor.restore(actor.save()))
    assert.equal(
      actor.world.npcs.some((n) => n.id === 'last'),
      false,
    )
  }
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, createArena } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'

// 录制在波次时钟上的方向与确认输入，不读取弹体或修改角色坐标。
const keyFor = (i, t) => {
  const keys = new Set(['ok'])
  if (i === 0) {
    if ((t >= 1.91 && t < 2.19) || (t >= 4.02 && t < 4.3)) keys.add('left')
    if ((t >= 2.64 && t < 2.92) || (t >= 4.86 && t < 5.14)) keys.add('right')
  }
  if (i === 1) {
    const order = ['left', 'up', 'right', 'down', 'down', 'right', 'up', 'left', 'up', 'down']
    const index = Math.min(order.length - 1, Math.max(0, Math.floor((t - 0.55) / 0.64)))
    keys.add(order[index])
    if (t > 5.49 && t < 5.66) {
      keys.clear()
      keys.add('right')
    }
  }
  if (i === 2) {
    const v = t - 0.12
    if (v >= 0 && v % 1.16 > 0.22 && v % 1.16 < 0.49)
      keys.add(Math.floor(v / 1.16) % 2 ? 'left' : 'right')
  }
  return keys
}

const none = new Set()
const ok = new Set(['ok'])
test('暗战三种波次可在不同刷新率下无伤完成，净化后要走近才能计分', () => {
  const b = new Game(project).encounter('angler')
  const result = []
  for (const hz of [30, 60, 120, 144]) {
    for (const [i, wave] of b.spec.waves.entries()) {
      const a = createArena(wave(i, b.combat), b.combat),
        events = {}
      for (let j = 0; a.remaining; j++) {
        assert.ok(j < 10 * hz)
        a.update(1 / hz, keyFor(i, j / hz))
        for (const { kind } of a.contacts) events[kind] = (events[kind] ?? 0) + 1
      }
      assert.equal(events.hit, undefined)
      if (i === 0) assert.ok(events.purify > events.pickup && events.pickup >= 8)
      if (i === 1) assert.equal(events.perfect + events.guard, 12)
      if (i === 2) assert.ok(events.pickup >= 5)
      if (hz === 30) result[i] = { events, tp: a.tp }
      else assert.deepEqual({ events, tp: a.tp }, result[i])
    }
  }
})

function story() {
  const game = new Game(project)
  assert.ok(game.world.travel('vault', { x: 561, y: 325 }))
  for (let i = 0; i < 4; i++) game.step(0, none, i === 3 ? new Set(['right', 'ok']) : ok)
  assert.match(game.world.dialogue.text, /响了三声/)
  game.step(0, none, ok)
  assert.equal(game.world.dialogue.scene, 'undertow')
  game.step(0, none, ok)
  assert.equal(game.world.encounter, 'angler')
  const copy = new Game(project)
  assert.ok(copy.restore(game.save()))
  assert.equal(copy.battle.combat.darkness, true)
  return copy
}

const knock = [1, 0, 1],
  fight = [0, 0],
  chorus = [1, 0, 3],
  spare = [4, 0],
  frost = [2, 1, 0]
function round(g, ...actions) {
  const b = g.battle
  for (const id of actions.flat()) {
    const option = b.options.findIndex((o) => !o.disabled && o.id === id)
    assert.ok(option >= 0, b.stage + ' ' + id + ' ' + b.options.map((o) => o.text))
    b.choose(option)
  }
  while (b.stage === 'timing') g.step(b.timing.next.at - b.timing.time, none, ok)
  assert.equal(b.stage, 'log')
  g.step(0, none, ok)
  for (let i = 0; i < 5 && b.stage === 'speech'; i++) g.step(0.18, none, ok)
  if (b.stage === 'won') return
  assert.equal(b.stage, 'wave')
  const index = b.intents[0].wave
  for (let i = 0; i < 600 && b.stage === 'wave'; i++) g.step(1 / 60, keyFor(index, b.arena.time), none)
  assert.equal(b.stage, 'command')
  assert.equal(b.lastWave.counts.hit, 0)
}

for (const path of ['lantern', 'fishbone', 'icedLamp']) {
  test('从钟塔支线进入、读档、结算与一次性奖励 ' + path, () => {
    const g = story()
    if (path === 'lantern') {
      round(g, knock, knock, knock)
      assert.equal(g.battle.combat.enemies[0].mercy, 42)
      round(g, chorus)
      assert.equal(g.battle.combat.enemies[0].mercy, 78)
      round(g, knock, knock, spare)
    } else {
      for (let i = 0; i < 4; i++) round(g, fight, fight, fight)
      assert.ok(g.battle.combat.enemies[0].hp <= 40)
      if (path === 'icedLamp') round(g, [5], frost, [5])
      else round(g, fight, fight, fight)
    }
    assert.equal(g.battle.stage, 'won')
    assert.equal(g.world.has('fished'), false)
    g.step(0, none, ok)
    assert.ok(g.world.has('fished') && g.world.has(path))
    assert.equal(g.world.has('icedLamp'), path === 'icedLamp')
    assert.equal(g.world.has('lantern'), path === 'lantern')
    assert.equal(g.gear[4], 1)
    assert.equal(g.gold, project.gold + 45)
    for (let i = 0; i < 3; i++) g.step(0, none, ok)
    assert.equal(g.world.dialogue.choices.length, 2)
    g.step(0, none, new Set(['right', 'ok']))
    assert.match(g.world.dialogue.text, path === 'lantern' ? /小鱼/ : /倒影/)
    assert.equal(g.gear[4], 1)
  })
}

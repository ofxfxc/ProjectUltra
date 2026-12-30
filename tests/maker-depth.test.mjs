/** @file 四个房间实际步进。拒战、承诺、升桥、改预报与结局分别保存。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { styles } from '../src/player/index.ts'
import { assertProject } from '../src/author/index.ts'
import { issue } from '../src/maker/files.ts'
import { weatherBelow } from '../src/maker/examples/depth.ts'
import { readDraft, languages } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { weatherIn } from '../src/maker/project/weather.ts'
import { wire } from '../src/maker/project/signals.ts'
import { off, ok, defend, spare, act, attack, turn } from './one-act.mjs'

function go(g, key, steps = 270) {
  const held = new Set([key])
  for (let i = 0; i < steps; i++) g.step(1 / 60, held, off)
}
const tap = (g) => g.step(1 / 60, off, ok)
const has = (g, key) => g.world.has(wire(key))
const music = (g) =>
  styles.score.resolve(g.events, { track: 'world' }, { game: g, scene: 'world' }).track
const reload = (g) => {
  assert.ok(g.restore(JSON.parse(JSON.stringify(g.save()))))
}
function speak(g, id, picks = []) {
  const w = g.world
  assert.equal(w.nearby?.id, 'prop-' + id, JSON.stringify(w.hero))
  tap(g)
  const seen = []
  for (let i = 0; i < 30 && w.dialogue && !g.battle; i++) {
    seen.push(w.dialogue.text)
    if (w.dialogue.choices?.length) assert.ok(w.selectChoice(picks.shift() ?? 0))
    tap(g)
  }
  assert.deepEqual(picks, [])
  return seen
}
function door(g, key, id, next) {
  go(g, key)
  speak(g, id)
  assert.equal(g.world.room.id, next)
  assert.ok(!g.world.obstacle(g.world.hero))
}
const start = (lang) => {
  const d = weatherBelow(lang)
  assert.equal(issue(d), undefined)
  const project = makeGame(readDraft(JSON.parse(JSON.stringify(d))))
  assertProject(project)
  const g = new Game(project)
  assert.equal(g.world.room.id, 'pier')
  assert.equal(music(g), 'quiet')
  return g
}

for (const lang of languages)
  for (const peaceful of [true, false]) {
    test(lang + ' · ' + (peaceful ? '答应接伞并修改预报' : '不许诺，折断纸翼，晴夜带伞回家'), () => {
      const g = start(lang),
        w = g.world
      speak(g, 'phone', peaceful ? [0, 0] : [1, 1])
      assert.equal(has(g, 'H'), peaceful)
      assert.ok(has(g, 'A'))
      reload(g)
      door(g, 'right', 'east0', 'room-gallery')
      assert.equal(w.hero.x, 166)
      assert.equal(has(g, 'B'), false)
      door(g, 'right', 'east1', 'room-balloons')
      assert.equal(has(g, 'B'), true)
      go(g, 'right')
      assert.ok(w.hero.x <= 322)
      const talk = speak(g, 'swift', [1])
      assert.equal(talk.length, peaceful ? 4 : 3)
      assert.equal(g.battle, undefined)
      assert.equal(w.has('done'), false)
      reload(g)
      speak(g, 'swift', [0])
      const b = g.battle
      assert.equal(b.stage, 'command')
      if (peaceful) {
        turn(g, act(0), defend)
        assert.ok(b.menu.offsets)
        turn(g, act(1), spare)
      } else {
        turn(g, attack, attack)
        assert.equal(b.menu.reverse, true)
        assert.deepEqual(b.menu.locked, ['attack'])
        turn(g, defend, defend)
        assert.equal(b.menu.locked, undefined)
        for (let i = 0; i < 6 && b.stage === 'command'; i++) turn(g, attack, attack)
      }
      assert.equal(b.stage, 'won')
      tap(g)
      assert.ok(!w.dialogue)
      assert.equal(w.has('safe'), peaceful)
      assert.equal(w.has('quiet'), !peaceful)
      assert.equal(has(g, 'G'), !peaceful)
      reload(g)
      assert.ok(w.npcs.some((n) => n.id === (peaceful ? 'prop-perch' : 'prop-fold')))
      assert.ok(!w.npcs.some((n) => n.id === 'prop-swift'))
      door(g, 'right', 'east2', 'room-laundry')
      go(g, 'right')
      speak(g, 'red', [1])
      assert.equal(has(g, 'E'), peaceful)
      assert.equal(has(g, 'D'), false)
      speak(g, 'red', [0])
      assert.equal(has(g, 'D'), true)
      reload(g)
      assert.ok(w.npcs.some((n) => n.id === 'prop-cord'))
      assert.ok(!w.npcs.some((n) => n.id === 'prop-red'))
      door(g, 'left', 'west3', 'room-balloons')
      assert.equal(weatherIn(w).state.kind, peaceful ? 'rain' : 'clear')
      door(g, 'left', 'west2', 'room-gallery')
      assert.equal(has(g, 'B'), true)
      door(g, 'left', 'west1', 'pier')
      for (let i = 0; i < 155 && w.hero.x > 391; i++) go(g, 'left', 1)
      const lines = speak(g, 'phone')
      assert.ok(lines.at(-1).includes(weatherBelow(lang).lines[lang][peaceful ? 'safe' : 'quiet']))
      assert.equal(has(g, 'F'), true)
      reload(g)
      assert.equal(music(g), peaceful ? 'world' : 'off')
      assert.equal(speak(g, 'phone').length, 1)
      assert.deepEqual(g.diagnostics.issues, [])
      g.dispose()
    })
  }

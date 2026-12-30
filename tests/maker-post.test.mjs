/** @file 短篇验收。只走公开输入、战斗指令和地图交互，不直接设置开关。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { returnPost } from '../src/maker/examples/post.ts'
import { postText } from '../src/maker/examples/post-lines.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { wire } from '../src/maker/project/signals.ts'
import { languages, readDraft } from '../src/maker/project/draft.ts'
import { issue } from '../src/maker/files.ts'
import { defend, attack, act, spare, off, ok, readEnding, turn } from './one-act.mjs'

function move(g, direction, until) {
  const key = new Set([direction])
  for (let i = 0; i < 250; i++) {
    if (until(g.world.hero)) return
    g.step(1 / 60, key, off)
  }
  assert.fail(direction + JSON.stringify(g.world.hero))
}
function frames(g, n) {
  for (let i = 0; i < n; i++) g.step(1 / 60, off, off)
}
function enter(lang, bike = false) {
  const d = returnPost(lang)
  assert.equal(issue(d), undefined)
  assert.deepEqual(readDraft(JSON.parse(JSON.stringify(d))), d)
  const g = new Game(makeGame(d))
  assert.ok(!g.world.has(wire('A')))
  move(g, 'up', (p) => p.y <= 260)
  assert.ok(g.world.has(wire('A')))
  if (bike) {
    move(g, 'left', (p) => p.x <= 156)
    assert.equal(g.world.nearby.id, 'prop-bike')
    g.step(1 / 60, off, ok)
    assert.equal(g.world.dialogue.text, postText.atBike[lang])
    frames(g, 20)
    assert.ok(g.world.has(wire('B')))
    g.step(1 / 60, off, ok)
    move(g, 'right', (p) => p.x >= 383)
    move(g, 'up', (p) => p.y <= 254)
  }
  assert.equal(g.world.nearby.id, 'guide')
  g.step(1 / 60, off, ok)
  for (let t = 0; t < 8 && !g.battle; t++) g.step(1 / 60, off, ok)
  assert.equal(g.battle.stage, 'command')
  return g
}
function point(g, n) {
  const b = g.battle
  b.step(1 / 60, off, ok)
  assert.equal(b.stage, 'target')
  for (let i = 0; i < n; i++) b.step(1 / 60, off, off)
  b.step(1 / 60, off, new Set(['back']))
  assert.equal(b.stage, 'command')
  return b.combat.agents[0].memory.get(wire('F'))
}

for (const tag of languages) {
  test(tag + ' · 邮戳出现前或出现后收手，选招不同。剧情胜利后能走到对应的邮筒，读档保持', () => {
    for (const waited of [false, true]) {
      const g = enter(tag),
        b = g.battle
      assert.equal(point(g, waited ? 18 : 2), waited)
      assert.equal(turn(g, act(0), defend), waited ? 'rule-2' : 'rule-4')
      assert.equal(b.combat.enemies[0].hp, 143)
      assert.equal(g.world.has(wire('F')), false)
      turn(g, act(1), spare)
      assert.equal(b.stage, 'won')
      g.step(0.01, off, ok)
      readEnding(g, 'safe')
      assert.equal(g.world.has(wire('F')), waited)
      move(g, 'right', (p) => p.x >= 602)
      const name = waited ? 'prop-letter' : 'prop-empty'
      assert.equal(g.world.nearby.id, name)
      assert.ok(g.restore(g.save()))
      assert.equal(g.world.nearby.id, name)
      g.step(1 / 60, off, ok)
      assert.equal(g.world.dialogue.text, (waited ? postText.letter : postText.empty)[tag])
      assert.deepEqual(g.diagnostics.issues, [])
      g.dispose()
    }
  })
}
test('先按旧车铃会改变第一轮台词。真正出手时，即使已经看到地址也优先回应受击', () => {
  const g = enter('zh-CN', true)
  assert.equal(turn(g, defend, defend), 'rule-3')
  assert.ok(point(g, 22))
  assert.equal(turn(g, attack, attack), 'rule-1')
  assert.ok(g.battle.combat.enemies[0].hp < 143)
  for (let i = 0; i < 5 && !g.battle.finished; i++) turn(g, attack, attack)
  g.step(0.01, off, ok)
  readEnding(g, 'quiet')
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

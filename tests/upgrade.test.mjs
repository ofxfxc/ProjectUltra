/** @file 两个存档从 v0.6.1 公开单页的设置面板导出。保留旧输入，随新版项目一起回归。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
import { nightEdition } from '../src/example/relay/edition.ts'
import adventure from './saves/v0.6.1-adventure.json' with { type: 'json' }
import nightline from './saves/v0.6.1-nightline.json' with { type: 'json' }

const snapshot = (game) => JSON.parse(JSON.stringify(game.save()))
function load(source, saved, other) {
  const game = new Game(source)
  const original = structuredClone(saved)
  assert.ok(game.restore(saved))
  assert.deepEqual(snapshot(game), original)
  assert.ok(!game.restore(other))
  assert.deepEqual(snapshot(game), original)
  assert.deepEqual(saved, original)
  return game
}

test('v0.6.1 本篇存档从星灯码头续行，新加的船牌能进折潮岬，仍属本篇', () => {
  const game = load(project, adventure, nightline)
  assert.ok(game.world.interact('sailboard'))
  game.step(1 / 60, new Set(), new Set(['ok']))
  assert.equal(game.world.room.id, 'tidefold')
  const after = snapshot(game)
  assert.equal(after.project, adventure.project)
  const next = new Game(project)
  assert.ok(next.restore(after))
  assert.equal(next.world.room.id, 'tidefold')
})

test('v0.6.1 夜间回线保留已读值班簿的分支和邮差巡逻进度，之后才推进模拟', () => {
  const game = load(nightEdition(project), nightline, adventure)
  assert.ok(game.world.has('relay.read'))
  assert.equal(game.world.nearby?.id, 'ledger')
  game.step(1 / 60, new Set(), new Set())
  const step = snapshot(game).world.agents[0]
  assert.equal(step.id, 'courier')
  assert.equal(step.state, 'patrol')
  assert.ok(step.walk > nightline.world.agents[0].walk)
  assert.notEqual(step.x, nightline.world.agents[0].x)
})

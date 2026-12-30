/** @file 走真实路线见到摊主。地形、战斗、结局和掉落只通过公开入口触发。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Game, WaveRun } from '../src/engine/index.ts'
import { gardenId } from '../src/kit/index.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { languages, readDraft } from '../src/maker/project/draft.ts'
import { wire } from '../src/maker/project/signals.ts'
import { opened } from '../src/maker/project/fixtures.ts'
import { bowlOfMoonlight } from '../src/maker/examples/moon.ts'
import { original, demonstration } from '../src/maker/example.ts'
import { defend, attack, act, spare, off, ok, readEnding, turn } from './one-act.mjs'

const art = (g, x, y) => g.world.tiles.get('ground', x, y)
const has = (g, id) => g.world.npcs.some((p) => p.id === 'prop-' + id)
function walk(g, key, done) {
  const held = new Set([key])
  for (let i = 0; i < 300; i++) {
    if (done(g.world.hero)) return
    g.step(1 / 60, held, off)
  }
  assert.fail(key + ': ' + JSON.stringify(g.world.hero))
}

function visit(locale, route) {
  const d = bowlOfMoonlight(locale)
  assert.deepEqual(readDraft(JSON.parse(JSON.stringify(d))), d)
  const g = new Game(makeGame(d))
  assert.equal(g.world.nearby?.id, 'prop-market')
  assert.equal(art(g, 7, 9), gardenId('pool', true))
  assert.equal(art(g, 24, 9), gardenId('pool', true))
  const west = route === 'A'
  if (route.includes('A')) walk(g, 'left', (p) => p.x <= 180)
  if (route.includes('B')) walk(g, 'right', (p) => p.x >= 588)
  for (const [channel, x] of [
    ['A', 7],
    ['B', 24],
  ]) {
    assert.equal(g.world.has(wire(channel)), route.includes(channel))
    assert.equal(art(g, x, 9), route.includes(channel) ? gardenId('wood') : gardenId('pool', true))
  }
  assert.ok(g.restore(g.save()))
  walk(g, 'up', (p) => p.y <= 142)
  walk(g, west ? 'right' : 'left', (p) => (west ? p.x >= 382 : p.x <= 386))
  assert.equal(g.world.nearby?.id, 'guide')
  for (let i = 0; i < 10 && !g.battle; i++) g.step(1 / 60, off, ok)
  assert.ok(g.battle?.story)
  return g
}

test('单灯与双灯。地图开路改变敌人第一回合，双灯只有在胜利后才会出现回程路', () => {
  for (const locale of languages)
    for (const route of ['A', 'B', 'AB']) {
      const g = visit(locale, route)
      assert.equal(turn(g, act(0), defend), { A: 'rule-4', B: 'rule-5', AB: 'rule-2' }[route])
      assert.equal(g.world.has(wire('C')), false)
      assert.equal(art(g, 14, 9), gardenId('deep', true))
      turn(g, act(1), spare)
      assert.equal(g.battle.stage, 'won')
      g.step(1 / 60, off, ok)
      assert.equal(g.world.has(wire('C')), route === 'AB')
      readEnding(g, 'safe')
      assert.ok(has(g, 'kettle'))
      assert.equal(art(g, 10, 4), gardenId('bloom'))
      assert.equal(has(g, 'bowl'), route === 'AB')
      assert.equal(art(g, 14, 9), route === 'AB' ? gardenId('glass') : gardenId('deep', true))
      if (route === 'AB') {
        walk(g, 'down', (p) => p.y >= 236)
        assert.equal(g.world.nearby?.id, 'prop-bowl')
        g.step(1 / 60, off, ok)
        assert.equal(g.world.dialogue?.text, g.i18n.t('prop-bowl'))
        g.step(1 / 60, off, ok)
        walk(g, 'down', (p) => p.y >= 324)
      }
      assert.deepEqual(g.diagnostics.issues, [])
      g.dispose()
    }
})

test('双灯下伤害反应优先。击败后没有额外玻璃路和茶箱，碎片留在原地', () => {
  const g = visit('zh-CN', 'AB')
  assert.equal(turn(g, attack, attack), 'rule-1')
  assert.ok(g.battle.menu.reverse)
  for (let i = 0; i < 5 && !g.battle.finished; i++) turn(g, attack, attack)
  assert.equal(g.battle.stage, 'won')
  g.step(1 / 60, off, ok)
  readEnding(g, 'quiet')
  assert.ok(g.restore(g.save()))
  assert.ok(!has(g, 'kettle') && !has(g, 'bowl') && has(g, 'chip'))
  assert.equal(art(g, 10, 4), gardenId('slate'))
  assert.equal(art(g, 14, 9), gardenId('deep', true))
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('夜市开箱在两侧点亮地砖，未捡的掉落过档，带走后存取不会再刷', () => {
  const g = visit('ja', 'A')
  assert.equal(turn(g, defend, defend), 'rule-3')
  turn(g, act(0), defend)
  turn(g, act(1), spare)
  g.step(1 / 60, off, ok)
  readEnding(g, 'safe')
  assert.ok(!has(g, 'tip'))
  assert.ok(g.world.interact('prop-kettle'))
  const count = g.bag[0].count
  const parcel = g.world.entity('prop-kettle-prize')
  assert.deepEqual({ x: parcel.x, y: parcel.y }, { x: 204, y: 112 })
  assert.ok(g.world.navigation.reachable(g.world.hero, parcel))
  assert.ok(g.restore(g.save()))
  assert.ok(g.world.has(opened('prop-kettle')))
  assert.ok(has(g, 'tip') && has(g, 'kettle-prize'))
  assert.equal(art(g, 21, 6), gardenId('light'))
  assert.ok(g.world.interact('prop-kettle-prize'))
  assert.ok(g.world.interact('prop-tip'))
  assert.ok(g.restore(g.save()))
  assert.ok(!has(g, 'tip') && !has(g, 'kettle-prize'))
  assert.equal(g.bag[0].count, count + 2)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('四波示范逐帧重放。作者改过任一速度后不再推荐旧示范', () => {
  const d = bowlOfMoonlight(),
    p = makeGame(d)
  for (const [i, w] of d.waves.entries()) {
    assert.ok(original(w))
    assert.ok(!original({ ...w, speed: w.speed + 1 }))
    const run = WaveRun.replay(p, demonstration(p, i, w))
    while (!run.done) run.step()
    assert.equal(run.hits, 0)
    assert.equal(run.verified, true)
    run.dispose()
  }
})

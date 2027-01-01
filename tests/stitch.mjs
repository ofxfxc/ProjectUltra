/** @file 从关门前的裁缝店出发。只用玩家输入、原生交易、行动提交和正式存读档往返。 */
import assert from 'node:assert/strict'
import { stitch } from '../src/maker/examples/stitch/index.ts'
import { loadDraft, tick, tap, say, move, use, has, visible, score } from './walk.mjs'
import { act, spare } from './one-act.mjs'
import { at, round } from './crew-turn.mjs'

export function openShop(locale = 'zh-CN') {
  const g = loadDraft(stitch(locale))
  tick(g, 68)
  assert.equal(say(g).length, 3)
  assert.ok(has(g, 'A'))
  assert.equal(score(g).bpm, 106)
  return g
}

export function sew(g) {
  const keys = (...list) => list.forEach((k) => tick(g, 1, k))
  move(g, 208)
  tick(g, 5)
  move(g, 384)
  move(g, 280, 'y')
  assert.equal(g.world.nearby?.id, 'prop-counter')
  tap(g)
  tick(g, 4)
  assert.equal(say(g).length, 1)
  tick(g, 1)
  assert.equal(g.world.shop, 'shop-7')
  keys('down', 'down', 'down', 'ok', 'ok')
  for (let i = 0; !g.world.has('store/shop-7/inch') && i < 27; i++) tap(g)
  assert.ok(g.world.has('store/shop-7/inch'))
  let commits = 0
  const stop = g.events.on('store:result', ({ data }) => {
    if (data.stage === 'commit' && data.success) commits++
  })
  keys('back', 'up', 'ok')
  // 各语言的确认页数不同，等实际收据再离店。
  for (let i = 0; i < 16 && !commits; i++) tap(g)
  stop()
  assert.equal(commits, 1)
  for (let i = 0; g.world.shop && i < 5; i++) tick(g, 1, 'back')
  tick(g, 5)
  assert.equal(g.world.shop, undefined)
  assert.ok(has(g, 'C') && has(g, 'E') && !has(g, 'F'))
  assert.ok(g.equip(0, 0, 'armor'))
  tick(g, 3)
  assert.ok(has(g, 'F'))
  move(g, 335, 'y')
}

export function visit(g) {
  move(g, 549)
  use(g, 'inch')
  assert.ok(has(g, 'B'))
}

export function stairs(g) {
  move(g, 672)
  move(g, 247, 'y')
  assert.equal(g.world.nearby?.id, 'prop-stairs')
  tap(g)
  tick(g, 90)
  assert.equal(g.world.room.id, 'room-mill')
  assert.equal(has(g, 'D'), has(g, 'F'))
}
export function cross(g) {
  if (!has(g, 'D')) {
    move(g, 212)
    use(g, 'plate')
    tick(g, 140)
  }
  assert.ok(has(g, 'D'))
  move(g, 510)
  say(g)
  tick(g, 50)
  assert.equal(g.battle?.stage, 'command')
  assert.equal(score(g).bpm, 156)
}
export function fitting(locale, wish = false) {
  const g = openShop(locale)
  if (wish) visit(g)
  stairs(g)
  cross(g)
  return g
}
export function done(g) {
  for (let i = 0; i < 150 && g.battle; i++) tap(g)
  tick(g, 50)
  assert.equal(g.battle, undefined)
  assert.ok(has(g, 'G'))
  assert.ok(!visible(g, 'spool') && !visible(g, 'fin'))
  assert.equal(score(g).bpm, 84)
  assert.deepEqual(g.diagnostics.issues, [])
}
export function truce(g) {
  const b = g.battle,
    c = b.combat
  assert.deepEqual(round(g, act(0), at(act(0))), ['free'])
  assert.deepEqual(b.menu.locked, ['attack'])
  assert.deepEqual(
    c.agents.map((a) => a.lastMove),
    ['rule-4', 'rule-4'],
  )
  assert.deepEqual(
    c.enemies.map((a) => a.mercy),
    [45, 52],
  )
  assert.deepEqual(round(g, act(1), at(act(1))), [])
  assert.deepEqual(
    c.enemies.map((a) => a.mercy),
    [100, 100],
  )
  assert.equal(b.menu.locked, undefined)
  round(g, spare, at(spare))
  done(g)
  assert.ok(!has(g, 'H') && has(g, 'M') && has(g, 'N'))
  assert.ok(visible(g, 'spoolafter') && visible(g, 'finafter'))
}
export function up(g) {
  move(g, 688)
  move(g, 225, 'y')
  assert.equal(g.world.nearby?.id, 'prop-up')
  tap(g)
  tick(g, 80)
  assert.equal(g.world.room.id, 'room-roof')
  assert.ok(!has(g, 'P'))
  move(g, 422)
  assert.equal(g.world.nearby?.id, 'prop-lookout')
}

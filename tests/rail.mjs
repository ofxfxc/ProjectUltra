/** @file 共用的车站行走段。所有推进只使用真实按键、对象互动和存档恢复。 */
import { styles } from '../src/player/index.ts'
import assert from 'node:assert/strict'
import { further } from '../src/maker/examples/rail/index.ts'
import { tap, tick, move, use, say, loadDraft, has } from './walk.mjs'
export const aboard = (g) => has(g, 'F')
export const visible = (g, id) => g.world.npcs.find((n) => n.id === 'prop-' + id)
export function arrival(tag = 'zh-CN') {
  const g = loadDraft(further(tag))
  tick(g, 68)
  assert.equal(say(g).length, 3)
  assert.ok(has(g, 'A'))
  return g
}
export function reachDoor(g, wait = true) {
  move(g, 164)
  move(g, 270, 'y')
  assert.equal(use(g, 'hold', wait ? 0 : 1).length, 4)
}
export function board(g) {
  assert.equal(g.world.nearby?.id, 'prop-board')
  tap(g)
  tick(g, 75)
  assert.equal(g.world.room.id, 'room-cabin')
}
export function ride(tag = 'zh-CN', wait = true) {
  const g = arrival(tag)
  reachDoor(g, wait)
  tick(g, 462)
  board(g)
  return g
}

/** @brief 请求与演出页相同的运行时配乐。 */
export function score(game) {
  const battle = game.battle,
    scene = battle ? 'battle' : 'world'
  return styles.score.resolve(game.events, { track: scene }, { game, battle, scene }).track
}

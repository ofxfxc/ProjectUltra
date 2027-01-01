/** @file 多房间剧本试玩。保存时通过真实存档编解码，交互时只向当前焦点发出一次确定。 */
import { styles } from '../src/player/index.ts'
import assert from 'node:assert/strict'
import { Game, worldCamera } from '../src/engine/index.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { wire } from '../src/maker/project/signals.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { issue } from '../src/maker/files.ts'
import { assertProject } from '../src/author/index.ts'
import { ok, off } from './one-act.mjs'

const tap = (g) => g.step(1 / 60, off, ok)
const has = (g, k) => g.world.has(wire(k))
const reload = (g) => assert.ok(g.restore(JSON.parse(JSON.stringify(g.save()))))
const eye = (g) => worldCamera(g.world).director.current
function tick(g, n = 1, key) {
  for (let i = 0; i < n; i++) g.step(1 / 60, off, !i && key ? new Set([key]) : off)
}
function move(g, to, axis = 'x') {
  const w = g.world,
    r = Math.sign(to - w.hero[axis])
  const held = new Set([axis === 'x' ? (r > 0 ? 'right' : 'left') : r > 0 ? 'down' : 'up'])
  for (let j = 0; j < 380 && !w.dialogue && r * (to - w.hero[axis]) > 1; j++) g.step(1 / 60, held, off)
  tick(g)
}
function say(g, ...picks) {
  const w = g.world,
    heard = []
  for (let i = 0; i < 48 && w.dialogue && !g.battle; i++) {
    const d = w.dialogue
    heard.push(g.i18n.resolve(d.text))
    if (d.choices?.length) assert.ok(w.selectChoice(picks.shift() ?? 0))
    tap(g)
  }
  assert.ok(!w.dialogue || g.battle)
  assert.deepEqual(picks, [])
  return heard
}
function use(g, id, ...picks) {
  assert.equal(
    g.world.nearby?.id,
    'prop-' + id,
    JSON.stringify(g.world.hero) + ' near ' + g.world.nearby?.id,
  )
  tap(g)
  return say(g, ...picks)
}
function loadDraft(d) {
  assert.equal(issue(d), undefined)
  const project = makeGame(readDraft(JSON.parse(JSON.stringify(d))))
  assertProject(project)
  return new Game(project)
}

export { tap, has, reload, eye, tick, move, say, use, loadDraft }

export const visible = (g, id) => g.world.npcs.find((n) => n.id === 'prop-' + id)
/** @brief 请求与演出页相同的运行时配乐。 */
export function score(game) {
  const battle = game.battle,
    scene = battle ? 'battle' : 'world'
  return styles.score.resolve(game.events, { track: scene }, { game, battle, scene }).track
}

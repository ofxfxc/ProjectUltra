/** @file 配乐变换与主题独立，可按房间、战斗、实例和插件叠加。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { styles } from '../src/player/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { makeGame } from '../src/maker/project/game.ts'

const score = (game, scene = 'world', track = scene) =>
  styles.score.resolve(game.events, { track }, { game, scene }).track

test('主题、房间与插件按优先级协作。释放后不影响下一次播放', () => {
  const source = makeGame(fresh()),
    g = new Game(source),
    second = new Game(source)
  const room = g.world.scene
  styles.score.patch(room, (p, { scene }) => (scene === 'world' ? { track: 'quiet' } : p), -8)
  assert.equal(score(g), 'quiet')
  assert.equal(score(g, 'battle'), 'battle')
  assert.equal(score(second), 'world')
  const live = room.fork()
  const loop = { buffer: { duration: 1, sampleRate: 48000 }, loopStart: 0.2, loopEnd: 0.5 }
  styles.score.patch(live, (p) => (p.track === 'quiet' ? { track: loop } : p))
  assert.deepEqual(score(g), loop)
  const reset = styles.score.patch(live, () => ({ track: 'off' }), 5)
  assert.equal(score(g), 'off')
  reset()
  assert.deepEqual(score(g), loop)
  live.dispose()
  assert.equal(score(g), 'quiet')
  room.dispose()
  assert.equal(score(g, 'world', 'boss'), 'boss')
  g.dispose()
  second.dispose()
})
test('无效曲目和错误区间都回退到上一层，问题归到提供规则的插件', () => {
  const g = new Game(makeGame(fresh()))
  const s = g.world.scene
  styles.score.patch(s, () => ({ track: 'quiet' }))
  styles.score.patch(s, () => ({ track: 'constructor' }), 2)
  styles.score.patch(s, () => ({ track: { buffer: { duration: 4, sampleRate: 48000 }, loopEnd: 5 } }), 3)
  assert.equal(score(g), 'quiet')
  assert.ok(g.diagnostics.issues.length >= 1)
  g.dispose()
})

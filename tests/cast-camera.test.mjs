import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, Projection } from '../src/engine/index.ts'
import { styles } from '../src/player/index.ts'
import { collectCast, screenFacing, inFront } from '../src/kit/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { freshLens } from '../src/maker/project/lens/model.ts'

test('视角旋转后，地图的前后关系与队员面向取自观察点', () => {
  const at = { x: 288, y: 252, dir: 'up', walk: -1 }
  const front = { x: 288, y: 270 }
  for (const [yaw, dir] of [
    [0, 'up'],
    [90, 'left'],
    [180, 'down'],
    [-90, 'right'],
  ]) {
    const camera = new Projection({ yaw: (yaw * Math.PI) / 180, tilt: 0.71, perspective: 1 / 970 })
    assert.equal(screenFacing(camera, at), dir)
    if (!yaw || yaw === 180) assert.equal(inFront(camera, at, front), !yaw)
  }
  const c = new Projection({ yaw: Math.PI / 2 })
  assert.ok(inFront(c, at, { x: 278, y: 252 }))
  assert.ok(!inFront(c, at, { x: 298, y: 252 }))
})
test('试站位不会写回坐标。非法步态停用对应画笔并保留上层结果', () => {
  const d = fresh()
  d.lens = freshLens()
  const game = new Game(makeGame(d))
  const camera = new Projection({ yaw: Math.PI, tilt: 0.63 })
  const read = () =>
    collectCast({}, game, 0, {}, camera).find((i) => i.who.kind === 'walker' && !i.who.index)
  const at = { ...game.world.hero }
  assert.notEqual(read().who.actor.dir, at.dir)
  const move = styles.walker.patch(game.scope, (a) => ({ ...a, x: a.x + 22 }), 1)
  assert.equal(read().x, at.x + 22)
  styles.walker.patch(game.scope, (a) => ({ ...a, x: NaN }), 2)
  assert.equal(read().x, at.x + 22)
  assert.equal(read().x, at.x + 22)
  assert.equal(game.diagnostics.issues.length, 1)
  assert.deepEqual(game.world.hero, at)
  move()
  assert.equal(read().x, at.x)
  game.dispose()
  assert.equal(styles.walker.active(game.events), false)
})

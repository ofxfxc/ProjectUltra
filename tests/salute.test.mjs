import test from 'node:test'
import assert from 'node:assert/strict'
import salute from '../addons/salute.mjs'
import { Game } from '../src/engine/index.ts'
import { pluginKit } from '../src/player/index.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { returnPost } from '../src/maker/examples/post.ts'

function enter() {
  const game = new Game(makeGame(returnPost()))
  const tracks = []
  game.events.on('animation:play', ({ data }) => tracks.push(data.track), {
    target: 'ultra/salute/guide',
  })
  game.plugins.install(salute(pluginKit()))
  const off = new Set()
  function move(n, direction) {
    const key = direction ? new Set([direction]) : off
    for (let i = 0; i < n; i++) game.step(1 / 60, key, off)
  }
  function end() {
    assert.deepEqual(game.diagnostics.issues, [])
    game.dispose()
    assert.ok(tracks.every((track) => track.scope.disposed))
  }
  return { game, tracks, move, end }
}
test('问候插件只在持续相遇时抬手一次。走出视野、说话会立即让出画笔', () => {
  const { game, tracks, move, end } = enter()
  move(100)
  move(9, 'up')
  assert.equal(tracks.length, 0)
  move(18, 'up')
  assert.equal(tracks.length, 1)
  assert.equal(tracks[0].name, 'victory')
  assert.ok(!tracks[0].scope.disposed)
  move(30, 'down')
  assert.ok(tracks[0].scope.disposed)
  move(30, 'up')
  assert.equal(tracks.length, 2)
  game.world.interact('guide')
  assert.ok(tracks[1].scope.disposed)
  end()
})
test('问候可被剧本拦截、改动作或热卸载。仍在视野内时不重播', () => {
  const { game, tracks, move, end } = enter()
  const cancel = game.events.on('user:salute', (e) => e.cancel())
  move(26, 'up')
  assert.equal(tracks.length, 0)
  cancel()
  game.events.on('user:salute', ({ data }) => {
    data.clip = 'guard'
  })
  move(26, 'down')
  move(26, 'up')
  move(160)
  assert.equal(tracks.length, 1)
  assert.equal(tracks[0].name, 'guard')
  assert.ok(tracks[0].scope.disposed)
  move(26, 'down')
  move(26, 'up')
  assert.equal(tracks.length, 2)
  game.plugins.uninstall('ultra/salute')
  assert.ok(tracks[1].scope.disposed)
  move(26, 'down')
  move(26, 'up')
  assert.equal(tracks.length, 2)
  end()
})

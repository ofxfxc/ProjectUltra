import test from 'node:test'
import assert from 'node:assert/strict'
import { EventBus, EventScope, Game } from '../src/engine/index.ts'
import { reviseSprite } from '../src/author/index.ts'
import { applyArt, layers, bindSpriteTrack } from '../src/player/index.ts'
import { project } from '../src/example/project.ts'
import { library } from './art-helper.mjs'

const art = library()
const asset = art.sources[0].asset
const cell = (x, cue) => ({ duration: 0.1, cue, value: { w: 1, h: 1, x, y: 0 } })
const sheet = reviseSprite(asset, {
  clips: {
    ...asset.clips,
    deliver: { frames: [cell(1, 'take'), cell(2, 'give'), cell(3, 'seal')] },
    vanish: { frames: [cell(3, 'fade')] },
    wave: { frames: [cell(0), cell(1), cell(2)], pingPong: true, repeat: 'loop' },
  },
})
const spec = { id: 'post', initial: 'deliver', slots: ['npc/guide', 'portrait/guide'] }

test('每次模拟步只推进一次，地图和对话肖像共用标记。释放后回落到原画，不重播标记', (t) => {
  const game = new Game(project),
    scope = game.world.scene
  const old = globalThis.document
  t.after(() => {
    game.dispose()
    if (!old) delete globalThis.document
    else globalThis.document = old
  })
  const draws = [],
    stack = [],
    coords = [],
    c = {
      globalAlpha: 1,
      save() {
        stack.push(this.globalAlpha)
      },
      restore() {
        this.globalAlpha = stack.pop()
      },
      translate(x, y) {
        coords.push([x, y])
      },
      scale() {},
      rotate() {},
      drawImage(_, col) {
        draws.push([col, Math.round(this.globalAlpha * 100)])
      },
      createImageData(w, h) {
        return { data: new Uint8Array(w * h * 4) }
      },
      putImageData() {},
    }
  globalThis.document = { createElement: () => ({ getContext: () => c }) }
  const cues = []
  const pick = bindSpriteTrack(scope, sheet, {
    ...spec,
    phases: ['world'],
    finish: 'release',
    transform: (name, i) => (name === 'deliver' ? { x: i * 10, opacity: 1 - 0.4 * i } : {}),
  })
  scope.on('animation:cue', ({ data }) => cues.push(data.cue), { target: 'post' })
  applyArt(scope, { ...art, bindings: { 'npc/guide': { source: 'art-1', aliases: { idle: '高兴' } } } })
  const step = (phase, dt) => game.events.emit('simulation:step', { phase, dt, time: 123 }, phase)
  const view = { c, game, time: 56 }
  const draw = () => {
    const base = () => draws.push('fallback')
    layers.npc.draw(game.events, { ...view, npc: { id: 'guide', x: 19, y: 51 } }, base)
    layers.sprite.draw(
      game.events,
      { ...view, place: 'portrait', key: 'guide', x: 25, y: 31, speaking: true },
      base,
    )
  }
  step('world', 0.05)
  draw()
  draw()
  assert.deepEqual(draws, [
    [1, 80],
    [1, 80],
    [1, 80],
    [1, 80],
  ])
  assert.deepEqual(cues, ['take'])
  assert.deepEqual(coords[0], [24, 51])
  step('battle', 0.3)
  assert.equal(pick.frame, 0)
  step('world', 0.08)
  const saved = pick.save()
  draw()
  assert.deepEqual(draws.at(-1), [2, 48])
  step('world', 0.29)
  assert.deepEqual(cues, ['take', 'give', 'seal'])
  assert.ok(pick.done)
  draw()
  assert.deepEqual(draws.slice(-2), [[3, 100], 'fallback'])
  pick.restore(saved)
  draw()
  assert.deepEqual(cues, ['take', 'give', 'seal'])
  assert.deepEqual(draws.at(-1), [2, 48])
  pick.play('wave')
  pick.step(0.32)
  draw()
  assert.deepEqual(draws.at(-1), [1, 100])
  assert.equal(stack.length, 0)
  game.world.travel('cape')
  assert.ok(pick.scope.disposed)
  assert.ok(!layers.npc.active(game.events))
  assert.deepEqual(game.diagnostics.issues, [])
})
test('可在标记处切到另一段演出，操控替换、队列与暂停均走现有轨道的拦截器', () => {
  const scope = new EventScope(new EventBus(), 'test')
  const track = bindSpriteTrack(scope, sheet, spec),
    seen = []
  scope.on('animation:cue', ({ data }) => {
    seen.push(data.cue)
    if (data.cue === 'give') track.play('vanish')
  })
  scope.on('animation:before', (e) => {
    if (e.data.to === 'idle') e.data.to = 'wave'
  })
  track.speed = 0
  track.step(4)
  assert.deepEqual(seen, [])
  track.speed = 1
  track.step(0.5)
  assert.deepEqual(seen, ['take', 'give', 'fade'])
  assert.ok(track.done)
  assert.ok(track.play('idle'))
  assert.equal(track.name, 'wave')
  track.queue('vanish')
  track.step(0.45)
  assert.equal(track.name, 'vanish')
  scope.dispose()
})
test('坏的图集轨不会留下图层或时钟', () => {
  const scope = new EventScope(new EventBus(), 'test')
  for (const patch of [
    { slots: [] },
    { slots: 'bad' },
    { priority: NaN },
    { initial: 'missing' },
    { style: { anchor: { x: 0 } } },
    { transform: () => ({ scale: 0 }) },
    { transform: async () => ({ x: 77 }) },
  ]) {
    assert.throws(() => bindSpriteTrack(scope, sheet, { ...spec, ...patch }))
    assert.ok(!layers.sprite.active(scope.events))
  }
  scope.dispose()
})

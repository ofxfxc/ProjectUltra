import test from 'node:test'
import assert from 'node:assert/strict'
import { backdrop } from '../src/kit/field/backdrop.ts'
import { Scenery } from '../src/kit/field/scenery.ts'
import { Projection } from '../src/engine/index.ts'
import { PixelStage } from '../src/player/index.ts'
const card = (name, offset = 0) => ({
  id: name,
  item: { alpha: 0.5, stamp: name },
  bounds: { x: 0, y: 0, w: 8, h: 8 },
  face: { at: { x: offset, y: 0, z: 1 }, across: { x: 4, y: 0, z: 0 }, down: { x: 0, y: 4, z: 1 } },
})
const stamp = (i) => i.stamp

test('有一个不透明度、命中标识、图案帧、顺序或变换不同就不能沿用舞台。动态面仍一起逐帧绘制', () => {
  const a = card('a'),
    b = card('b', 2)
  const key = (pair) => backdrop(3, pair, stamp).key
  const v = key([a, b])
  assert.ok(backdrop(3, [a, b], stamp).bake)
  assert.equal(v, key(structuredClone([a, b])))
  assert.notEqual(v, key([b, a]))
  assert.notEqual(v, key([a, card('b', 3)]))
  assert.notEqual(v, key([a, { ...b, id: 'z' }]))
  assert.notEqual(v, key([a, { ...b, item: { ...b.item, alpha: 1 } }]))
  assert.notEqual(v, key([a, { ...b, item: { ...b.item, stamp: 'q' } }]))
  assert.notEqual(v, key([a, { ...b, bounds: { ...b.bounds, x: 4 } }]))
  assert.notEqual(v, backdrop('3', [a, b], stamp).key)
  assert.equal(backdrop(NaN, [a, b], stamp).key, undefined)
  assert.equal(backdrop(undefined, [a, b], stamp).bake, false)
  assert.equal(backdrop(3, [a, b]).bake, false)
  const plan = backdrop(3, [a, b], (i) => (i === a.item ? undefined : i.stamp))
  assert.deepEqual(plan.versions, [undefined, 'b'])
  assert.equal(plan.bake, false)
  assert.equal(plan.key, key([]))
})

test('布景与地板缓存一起恢复深度和命中。撤掉布景后清除旧命中', () => {
  const cache = new Scenery()
  const screen = new PixelStage(8, 8, 1)
  const eye = new Projection({ x: 4, y: 4, cx: 4, cy: 4 })
  const image = { width: 8, height: 8, pixels: new Uint32Array(64).fill(0xffffffff) }
  let draws = 0
  const draw = (panels) => {
    const floor = cache.sample('deck', () => image)
    const plan = backdrop('stage', panels, stamp)
    cache.project(screen, eye, undefined, floor, plan.key, () => {
      draws++
      if (plan.bake) for (const panel of panels) screen.surface(panel.face, image, panel.id)
    })
  }
  const p = card('lantern')
  draw([p])
  draw([p])
  const expected = screen.pick(1, 1)
  assert.equal(expected.id, 'lantern')
  screen.begin(eye)
  draw([p])
  assert.equal(draws, 2)
  assert.deepEqual(screen.pick(1, 1), expected)
  draw([])
  assert.equal(screen.pick(1, 1).id, 'field/floor')
  assert.equal(draws, 3)
})

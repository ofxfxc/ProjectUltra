import test from 'node:test'
import assert from 'node:assert/strict'
import { Projection } from '../src/engine/index.ts'
import { PixelStage } from '../src/player/index.ts'
import { Scenery } from '../src/kit/field/scenery.ts'
test('静止镜头只复用地形，演员和拾取结果不残留。转动与换图时重新光栅化', () => {
  const store = new Scenery()
  const stage = new PixelStage(8, 8, 1)
  let draws = 0,
    builds = 0
  function frame(terrain, build, zoom = 1, background) {
    const camera = new Projection({ x: 4, y: 4, cx: 4, cy: 4, zoom })
    const img = store.sample(terrain, () => {
      draws++
      return { width: 8, height: 8, pixels: new Uint32Array(64).fill(0xff010203) }
    })
    store.project(stage, camera, background, img, build, () => {
      builds++
      stage.box({ x: 1, y: 1, z: 0 }, { x: 2, y: 2, z: 5 }, 0x125678, 'gate')
    })
  }
  frame('path', 0)
  frame('path', 0)
  const before = stage.pixels.slice()
  stage.box({ x: 0, y: 0, z: 6 }, { x: 4, y: 4, z: 4 }, 0xabcdef, 'visitor')
  assert.equal(stage.pick(2, 2).id, 'visitor')
  frame('path', 0)
  assert.deepEqual(stage.pixels, before)
  assert.equal(stage.pick(2, 2).id, 'gate')
  assert.equal(stage.pick(6, 6).id, 'field/floor')
  assert.deepEqual([draws, builds], [1, 2])
  frame('path', 0, 1.3)
  frame('path', 1, 1.3)
  frame('path', 1, 1.3)
  assert.deepEqual([draws, builds], [1, 4])
  frame('path', 1, 1.3, 0x112233)
  frame('mud', 1, 1.3, 0x112233)
  frame('mud', 1, 1.3, 0x112233)
  assert.deepEqual([draws, builds], [2, 6])
  frame('mud', undefined)
  frame('mud', undefined)
  frame(undefined, 1)
  frame(undefined, 1)
  assert.deepEqual([draws, builds], [4, 10])
})
test('画笔报错会清除失败的缓存，下一帧可以恢复', () => {
  const store = new Scenery()
  const stage = new PixelStage(8, 8, 1)
  const camera = new Projection({ x: 4, y: 4, cx: 4, cy: 4 })
  const sample = () =>
    store.sample(0, () => ({ width: 8, height: 8, pixels: new Uint32Array(64).fill(0xffffffff) }))
  const original = sample()
  assert.throws(() =>
    store.sample(1, () => {
      throw Error('broken')
    }),
  )
  assert.notEqual(sample(), original)
  const render = (build) => store.project(stage, camera, undefined, sample(), 1, build)
  render(() => {})
  assert.throws(() =>
    render(() => {
      throw Error('broken')
    }),
  )
  let calls = 0
  render(() => calls++)
  render(() => calls++)
  assert.equal(calls, 1)
})

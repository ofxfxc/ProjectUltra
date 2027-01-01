/** @file 贴地循环只保留已复现的合成帧。变化范围由像素本身决定。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scenery } from '../src/kit/field/scenery.ts'
import { Projection } from '../src/engine/view/projection.ts'
import { PixelStage } from '../src/player/space/stage.ts'

function sampleFrame(key, width = 19, height = 11) {
  const pixels = new Uint32Array(width * height).fill(0xdefedcba)
  if (key === 1) return { width, height, pixels }
  // 两侧、行尾、整行、消失的部分和只有一级 alpha 的像素。
  pixels[0] = 0x01010101
  pixels[width - 1] = 0xff000000
  pixels[width] = 0
  pixels[width * 3 - 1] = 0
  pixels[width * height - 1] = 0x80000000
  pixels.fill(0xffffffff, width * 6, width * 7)
  return { width, height, pixels }
}

test('相同地板上重复出现的动态物件保留透明、命中、旋转时的深度和原始快照', () => {
  const field = new Scenery()
  const view = new PixelStage(19, 11, 1)
  const reference = new PixelStage(19, 11, 1)
  let draws = 0
  const images = []
  for (let t = 0; t < 24; t++) {
    const key = t % 2 ? 1 : '1'
    const image = field.sample(
      key,
      () => {
        draws++
        return sampleFrame(key)
      },
      'pond',
    )
    images.push([key, image])
    const camera = new Projection({
      x: 9.5,
      y: 5.5,
      cx: 9.5,
      cy: 5.5,
      yaw: t < 10 ? 0 : t * 0.13,
      tilt: t < 15 ? 0 : 0.48,
    })
    field.project(view, camera, undefined, image, 1, () => {})
    new Scenery().project(reference, camera, undefined, sampleFrame(key), 1, () => {})
    assert.deepEqual(view.pixels, reference.pixels)
    for (let y = 0; y < 11; y++)
      for (let x = 0; x < 19; x++) assert.deepEqual(view.pick(x, y), reference.pick(x, y))
  }
  assert.equal(draws, 4)
  for (const [key, image] of images) assert.deepEqual(image, sampleFrame(key))
})

test('新地面、无版本的画笔和失败绘制使旧循环失效', () => {
  const field = new Scenery()
  let calls = 0
  const draw = (key, group) =>
    field.sample(
      key,
      () => {
        calls++
        return sampleFrame(key)
      },
      group,
    )
  for (const k of [1, 2, 1, 2, 1, 2]) draw(k, 'a')
  assert.equal(calls, 4)
  draw(3, 'b')
  draw(1, 'b')
  assert.equal(calls, 6)
  for (const k of [2, 1, 2, 1, 2]) draw(k, 'b')
  assert.equal(calls, 9)
  draw(undefined, 'b')
  draw(undefined, 'b')
  draw(1, 'b')
  assert.equal(calls, 12)
  for (const k of [2, 1, 2, 1, 2]) draw(k, 'b')
  assert.equal(calls, 15)
  assert.throws(
    () =>
      field.sample(
        3,
        () => {
          throw Error('paint')
        },
        'b',
      ),
    /paint/,
  )
  draw(1, 'b')
  assert.equal(calls, 16)
  for (const k of [2, 1, 2, 1, 2]) draw(k, undefined)
  assert.equal(calls, 21)
})

test('只保留有限的近期键，超预算的切换仍然按原始顺序绘制', () => {
  const field = new Scenery()
  let calls = 0
  const draw = (key, fn = sampleFrame) =>
    field.sample(
      key,
      () => {
        calls++
        return fn(key)
      },
      0,
    )
  for (const k of [1, 2, 1, 2, 1, 2]) draw(k)
  for (let key = 3; key < 29; key++) draw(key)
  for (const k of [1, 2, 1, 2]) draw(k)
  assert.equal(calls, 34)
  const large = () => sampleFrame(1, 1024, 512)
  const flipped = () => ({ width: 1024, height: 512, pixels: new Uint32Array(1024 * 512) })
  let painted = 0
  const big = new Scenery()
  for (let t = 0; t < 8; t++) {
    const frame = big.sample(
      t % 2,
      () => {
        painted++
        return t % 2 ? flipped() : large()
      },
      'large',
    )
    assert.equal(frame.pixels[0], t % 2 ? 0 : 0xdefedcba)
  }
  assert.equal(painted, 6)
})

test('逐行差异与完整绘制逐字一致，第一行、最后一行、单列和不同画幅均可处理', () => {
  for (const [width, height] of [
    [1, 1],
    [1, 25],
    [3, 8],
    [31, 1],
    [37, 17],
    [48, 35],
  ]) {
    const field = new Scenery()
    const draw = (v) => {
      const pixels = Uint32Array.from(
        { length: width * height },
        (_, i) => ((v * 4171 + i) % 7 ? (v * 11 + i * 61) * 3769 : 0) >>> 0,
      )
      return { width, height, pixels }
    }
    let count = 0
    for (let i = 0; i < 60; i++) {
      const key = i % 9
      const sample = field.sample(
        key,
        () => {
          count++
          return draw(key)
        },
        'test',
      )
      assert.deepEqual(sample, draw(key))
    }
    assert.equal(count, 18)
  }
})

test('底图版本独立于动画帧键，切换组不会命中同名帧。重建的图像彼此独立', () => {
  const field = new Scenery()
  let calls = 0
  const use = (group, key = 0) =>
    field.sample(
      key,
      () => {
        calls++
        return sampleFrame(group)
      },
      group,
    )
  const prior = use(1)
  const fresh = use('1')
  assert.notDeepEqual(prior, fresh)
  assert.equal(calls, 2)
  use('1', 1)
  const basis = use('1')
  basis.pixels.fill(0)
  use('1', 1)
  const result = use('1')
  assert.deepEqual(result, sampleFrame('1'))
  result.pixels.fill(0)
  use('1', 1)
  assert.deepEqual(use('1'), sampleFrame('1'))
  assert.equal(calls, 5)
})

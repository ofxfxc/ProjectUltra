/** @file 对照完整纹理验证裁边图集。四周放置实心彩色邻格，越界取样会直接造成像素或命中差异。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Projection } from '../src/engine/index.ts'
import { PixelStage, PixelModel } from '../src/player/index.ts'

const point = (x, y, z = 0) => ({ x, y, z })
const quad = { at: point(-16, -10), across: point(32, 0), down: point(0, 20) }
function texture(width, height, offset = 0) {
  const pixels = new Uint32Array(
    new ArrayBuffer(width * height * 4 + 2 * offset),
    offset,
    width * height,
  )
  return { width, height, pixels }
}
const crop = { x: 2, y: 1, w: 7, h: 4, trim: { x: 3, y: 4, w: 15, h: 10 } }
const full = texture(crop.trim.w, crop.trim.h)
const atlas = texture(11, 7, 12)
atlas.pixels.fill(0xff32ff01)
for (let y = 0; y < crop.h; y++)
  for (let x = 0; x < crop.w; x++) {
    const rgba = Uint8Array.of(24 * x, 42 * y, 178, [0, 1, 76, 200, 255][(y * 3 + x) % 5])
    const pixel = new Uint32Array(rgba.buffer)[0]
    atlas.pixels[(y + crop.y) * atlas.width + x + crop.x] = pixel
    full.pixels[(y + crop.trim.y) * full.width + x + crop.trim.x] = pixel
  }
const eye = (patch = {}) => new Projection({ x: 0, y: 0, z: 0, cx: 20, cy: 16, ...patch })
function equal(a, b) {
  assert.deepEqual(a.pixels, b.pixels)
  for (let y = 0; y < a.height; y += a.pixel)
    for (let x = 0; x < a.width; x += a.pixel) assert.deepEqual(a.pick(x, y), b.pick(x, y))
  for (const key of ['base', 'actor', 'wall'])
    assert.deepEqual(a.visibleBounds(key), b.visibleBounds(key))
}
function check(draw) {
  let hits = 0
  for (const px of [1, 2, 4]) {
    const a = new PixelStage(40, 32, px),
      b = new PixelStage(40, 32, px)
    for (let i = 0; i < 12; i++) {
      const c = eye(
        i % 3 === 0
          ? {}
          : {
              zoom: 0.72 + i * 0.05,
              yaw: i * 0.23,
              tilt: 0.42,
              roll: -0.33,
              perspective: i % 2 === 0 ? 0.008 : 0,
            },
      )
      for (const stage of [a, b]) {
        stage.begin(c, 0x162436)
        stage.box(point(-13, -7, -5), point(15, 15, 5), 0x3377aa, 'base')
        draw(stage, stage === a ? full : atlas, stage === a ? undefined : crop, i)
      }
      equal(a, b)
      if (a.visibleBounds('actor') || a.visibleBounds('wall')) hits++
    }
  }
  assert.ok(hits > 12, '对照须命中实际纹理')
}
test('裁边角色帧与未裁切原图共用同一脚底点，镜像、直立和遮挡时保持一致', () => {
  check((stage, image, source, i) => {
    stage.sprite(point((i % 4) * 4 - 3, 3, 2), image, 'actor', {
      source,
      scale: 1.8 + (i % 4) * 0.35,
      flip: i % 2 === 0,
      anchorX: i % 3 ? 0.5 : 0.15,
      anchorY: i % 2 ? 0.8 : 0.5,
      opacity: i % 4 ? 0.66 : undefined,
      cutoff: i % 3 ? 1 : 100,
      upright: i % 3 > 0,
      overlay: i === 10,
      through: i % 2 ? 'base' : undefined,
      depthAt: i % 5 ? point(0, 3, 0) : undefined,
    })
  })
})

test('裁边纹理平铺时保留透明间隙，正视缓存与透视交点一致', () => {
  check((stage, image, source, i) => {
    const surface =
      i % 3 === 0 ? quad : { ...quad, across: point(32, 3, i - 4), down: point(-4, 20, -1) }
    stage.surface(surface, image, 'wall', {
      source,
      repeatX: i % 2 ? 1.5 : 2,
      repeatY: i % 3 ? 2.25 : 1,
      cutoff: 1,
      opacity: i % 2 ? 0.5 : undefined,
    })
  })
})

test('模型在收录材质时复制原始画幅，避免后续编辑改变已记录坐标', () => {
  const source = structuredClone(crop)
  const model = new PixelModel((s) => s.surface(quad, atlas, 'wall', { source }))
  source.trim.x = 10
  source.trim.w = 0
  source.x = -1
  const a = new PixelStage(40, 32, 1),
    b = new PixelStage(40, 32, 1)
  for (const s of [a, b]) s.begin(eye())
  model.draw(a)
  b.surface(quad, full, 'wall')
  assert.ok(a.visibleBounds('wall'))
  equal(a, b)
})

test('即时贴图、精灵和模型都拒绝无效裁片与超出原始帧的偏移', () => {
  const stage = new PixelStage(40, 32, 1)
  stage.begin(eye())
  for (const trim of [
    null,
    false,
    {},
    ...[
      { x: 9 },
      { x: -1 },
      { y: 7 },
      { y: -1 },
      { y: 0.5 },
      { w: 0 },
      { h: NaN },
      { w: Infinity },
      { x: NaN },
      { w: 5000, h: 2000 },
    ].map((p) => ({ ...crop.trim, ...p })),
  ]) {
    const source = { ...crop, trim }
    assert.throws(() => stage.sprite(point(0, 0), atlas, 'actor', { source }), RangeError)
    assert.throws(() => stage.surface(quad, atlas, 'wall', { source }), RangeError)
    assert.throws(() => new PixelModel((s) => s.surface(quad, atlas, 'wall', { source })), RangeError)
  }
})

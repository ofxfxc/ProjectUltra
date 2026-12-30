import test from 'node:test'
import assert from 'node:assert/strict'
import { Projection } from '../src/engine/index.ts'
import { PixelStage, pixelTexture } from '../src/player/index.ts'

const pt = (x, y, z = 0) => ({ x, y, z })
const board = { at: pt(0, 0), across: pt(80, 0), down: pt(0, 48) }
const tex = pixelTexture(
  ['abcde', 'fghij', 'klmno', 'pqrst'],
  Object.fromEntries(Array.from('abcdefghijklmnopqrst', (k, i) => [k, i * 1000 + 11])),
)
const near = (a, b) => assert.ok(Math.abs(a - b) < 2e-7, a + ' vs ' + b)

for (const pixel of [1, 2, 4]) {
  test('逐像素从屏幕反求地面，深度、拾取和透视校正采样一致，采样边长 ' + pixel, () => {
    const s = new PixelStage(80, 48, pixel)
    for (const tilt of [0, 0.45, 1.02, 1.32])
      for (const perspective of [0, 0.006, 0.022, 0.044]) {
        const eye = new Projection({
          x: 39.1,
          y: 21.13,
          z: 1.7,
          cx: 41,
          cy: 22.91,
          tilt,
          yaw: 0.33,
          roll: 0.12,
          zoom: 0.97,
          perspective,
        })
        s.begin(eye)
        s.surface(board, tex, 'floor')
        let count = 0
        for (let y = pixel / 2; y < 48; y += pixel)
          for (let x = pixel / 2; x < 80; x += pixel) {
            const target = eye.unproject({ x, y })
            const hit = s.pick(x, y)
            if (!target || target.x < 0 || target.x >= 80 || target.y < 0 || target.y >= 48) {
              assert.equal(hit, undefined)
              continue
            }
            assert.equal(hit?.id, 'floor')
            near(hit.world.x, target.x)
            near(hit.world.y, target.y)
            near(hit.world.z, 0)
            const index = (Math.floor(y / pixel) * 80) / pixel + Math.floor(x / pixel)
            assert.equal(
              s.pixels[index],
              tex.pixels[Math.floor(target.y / 12) * 5 + Math.floor(target.x / 16)],
            )
            count++
          }
        assert.ok(count > 12)
      }
  })
}

test('贴图可以旋转成墙、靠近镜头并穿过近面，透明洞保留里面的可点物件', () => {
  const s = new PixelStage(80, 48, 1)
  const eye = new Projection({ x: 40, y: 22, cx: 40, cy: 24, tilt: Math.PI / 2, perspective: 1 / 48 })
  const wall = { at: pt(0, 22, 24), across: pt(80, 0), down: pt(0, 0, -48) }
  const hole = pixelTexture(['.ab.'], { a: 0, b: 0xc011ae })
  s.begin(eye)
  s.surface(wall, tex, 'mural')
  s.surface({ ...wall, at: pt(0, 24, 24) }, hole, 'window')
  assert.equal(s.pick(5, 23)?.id, 'mural')
  assert.equal(s.pick(28, 23)?.id, 'window')
  near(s.pick(28, 23).world.y, 24)
  s.surface({ ...wall, at: pt(-2, 1, 7), across: pt(85, 108, 0) }, tex, 'curtain')
  let n = 0
  for (let x = 0; x < 80; x++) {
    const hit = s.pick(x, 24)
    if (hit?.id === 'curtain') {
      const { world: p } = hit
      near(p.y, 1 + ((p.x + 2) / 85) * 108)
      near(eye.project(p).x, x + 0.5)
      n++
    }
  }
  assert.ok(n > 8)
})
test('图集裁片、平铺和镜像保持整像素，浓度门限以 RGBA 的字节偏移计算', () => {
  const stage = new PixelStage(8, 4, 1)
  const bytes = new Uint8Array(8 + 16)
  bytes.set([1, 2, 3, 255, 4, 5, 6, 200, 7, 8, 9, 210, 20, 21, 22, 255], 8)
  const atlas = { width: 4, height: 1, pixels: new Uint32Array(bytes.buffer, 8) }
  const tile = { at: pt(8, 0), across: pt(-8, 0), down: pt(0, 4) }
  stage.surface(tile, atlas, 'ribbon', { source: { x: 1, y: 0, w: 2, h: 1 }, repeatX: 2, cutoff: 205 })
  for (let x = 0; x < 8; x++) {
    assert.equal(stage.pick(x, 2)?.id, x % 4 < 2 ? 'ribbon' : undefined)
    assert.equal(stage.pixels[x], x % 4 < 2 ? atlas.pixels[2] : 0)
  }
})
test('纹理和实体相交部分由深度决定。侧面、零面积和损坏的裁片不会留下脏像素', () => {
  const stage = new PixelStage(80, 48, 1)
  stage.box(pt(10, 0, 1), pt(30, 44, 3), 0x88ff8a, 'piece')
  stage.surface(board, tex, 'floor')
  const wall = { ...board, down: pt(0, 0, 10) }
  stage.surface(wall, tex, 'wall')
  assert.equal(stage.pick(10, 12)?.id, 'piece')
  assert.equal(stage.pick(45, 12)?.id, 'floor')
  const before = stage.pixels.slice()
  for (const style of [
    { source: { x: 2, y: 0, w: 4, h: 3 } },
    { repeatY: Infinity },
    { repeatX: 0 },
    { cutoff: 0 },
  ])
    assert.throws(() => stage.surface(board, tex, 'bad', style), RangeError)
  for (const down of [pt(3, 0), pt(NaN, 0, 2), pt(0, Infinity)])
    assert.throws(() => stage.surface({ ...board, down }, tex), RangeError)
  assert.deepEqual(stage.pixels, before)
})

test('768×432 原稿以二倍和三倍像素缩小，整图、分片、平铺在每一个图素边界上都给出相同答案', () => {
  const texture = {
    width: 768,
    height: 432,
    pixels: new Uint32Array(768 * 432).map((_, i) => 0xff000000 + i),
  }
  for (const size of [1, 2, 3, 4]) {
    const stage = new PixelStage(768, 432, size)
    const down = pt(0, 432)
    stage.surface({ at: pt(0, 0), across: pt(768, 0), down }, texture)
    for (let i = 0; i < stage.pixels.length; i++) {
      const x = i % (768 / size),
        y = Math.floor(i / (768 / size))
      assert.equal(
        stage.pixels[i],
        texture.pixels[Math.floor((y + 0.5) * size) * 768 + Math.floor((x + 0.5) * size)],
      )
    }
    const tiled = stage.pixels.slice()
    stage.begin(stage.camera)
    for (let x = 0; x < 768; x += 192) {
      stage.surface({ at: pt(x, 0), across: pt(192, 0), down }, texture, undefined, {
        source: { x, y: 0, w: 192, h: 432 },
      })
    }
    assert.deepEqual(stage.pixels, tiled)
    stage.begin(stage.camera)
    stage.surface({ at: pt(0, 0), across: pt(768, 0), down }, texture, undefined, {
      repeatX: 4,
      source: { x: 0, y: 0, w: 192, h: 432 },
    })
    for (let i = 0; i < stage.pixels.length; i++) {
      const x = i % (768 / size)
      assert.equal(stage.pixels[i], tiled[i - x + (x % (192 / size))])
    }
  }
})

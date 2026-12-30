import test from 'node:test'
import assert from 'node:assert/strict'
import { Projection, Transform3 } from '../src/engine/index.ts'
import { PixelStage, PixelModel, pixelTexture } from '../src/player/index.ts'

const pt = (x, y, z = 0) => ({ x, y, z })
const origin = pt(-8, -8, -8),
  size = pt(16, 16, 16)
const chart = pixelTexture(['ab', 'cd'], { a: 0xd57673, b: 0xe1da6b, c: 0x199c81, d: 0xaee3f1 })
const lens = { x: 0, y: 0, z: 0, cx: 16, cy: 16 }

test('同一张像素图贴在六面时，逐面转正都不镜像或倒立。实例换材质与直接绘制相同', () => {
  const model = new PixelModel((b) => b.box(origin, size, 0x999999, 'home'))
  const box = new PixelStage(32, 32, 1)
  const instance = new PixelStage(32, 32, 1)
  for (const [tilt, yaw] of [
    [0, 0],
    [1, 0],
    [1, 1],
    [1, 2],
    [1, 3],
    [2, 0],
  ]) {
    const camera = new Projection({ ...lens, tilt: (tilt * Math.PI) / 2, yaw: (yaw * Math.PI) / 2 })
    box.begin(camera)
    instance.begin(camera)
    box.box(origin, size, { top: { texture: chart } }, 'home')
    model.draw(instance, { material: () => ({ texture: chart }) })
    assert.deepEqual(box.pixels, instance.pixels)
    for (let n = 0; n < 4; n++) {
      const x = 11 + (n % 2) * 8,
        y = 11 + (n >> 1) * 8
      assert.equal(box.pixels[y * 32 + x], chart.pixels[n], tilt + '/' + yaw + '/' + n)
      assert.equal(box.pick(x, y).id, 'home')
    }
  }
})
test('实例在透视中保留裁片、平铺和拾取。更改外部参数不污染模型，允许换帧和隐藏', () => {
  const at = pt(-8, -8),
    across = pt(16, 0),
    down = pt(0, 16)
  const clip = { x: 0, y: 1, w: 2, h: 1 }
  const pose = new Transform3({ rotation: { x: 0.6, y: 0.4, z: -0.54 }, scale: 0.93, x: 2, y: -1 })
  const camera = new Projection({ ...lens, perspective: 1 / 47, tilt: 0.63, yaw: 0.5 })
  const model = new PixelModel((b) => {
    b.surface({ at, across, down }, chart, 'post', { source: clip, repeatX: 2 })
  })
  const ref = new PixelStage(32, 32, 1)
  const stage = new PixelStage(32, 32, 1)
  const p = pose.apply(at)
  const edge = (q) => pt(q.x - p.x, q.y - p.y, q.z - p.z)
  ref.begin(camera)
  ref.surface(
    { at: p, across: edge(pose.apply(pt(8, -8))), down: edge(pose.apply(pt(-8, 8))) },
    chart,
    'post',
    { source: clip, repeatX: 2 },
  )
  at.y = 400
  clip.y = 0
  stage.begin(camera)
  model.draw(stage, { transform: pose })
  assert.deepEqual(stage.pixels, ref.pixels)
  assert.equal(stage.pick(16, 16).id, 'post')
  stage.begin(camera)
  model.draw(stage, { transform: pose, id: 'actor', material: () => 0xff0000 })
  assert.equal(stage.pick(16, 16).id, 'actor')
  assert.notDeepEqual(stage.pixels, ref.pixels)
  stage.begin(camera)
  model.draw(stage, { material: () => null })
  assert.equal(stage.pick(16, 16), undefined)
})
test('建模就拒绝坏裁片及退化贴图，避免移动相机之后才暴露问题', () => {
  assert.throws(
    () => new PixelModel((b) => b.box(origin, size, { top: 2, back: { texture: chart, repeatX: 0 } })),
    /重复/,
  )
  assert.throws(
    () => new PixelModel((b) => b.surface({ at: origin, across: size, down: size }, chart)),
    /不平行/,
  )
})

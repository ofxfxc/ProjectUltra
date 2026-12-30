/** @file 用没有背面剔除的逐面绘制核对变换后模型的像素、深度和拾取名。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Projection, Transform3 } from '../src/engine/index.ts'
import { PixelStage, PixelModel } from '../src/player/index.ts'
const vertices = [
  { x: -10, y: -4, z: -8 },
  { x: 10, y: -4, z: -8 },
  { x: 10, y: 4, z: -8 },
  { x: -10, y: 4, z: -8 },
  { x: -10, y: -4, z: 8 },
  { x: 10, y: -4, z: 8 },
  { x: 10, y: 4, z: 8 },
  { x: -10, y: 4, z: 8 },
]
const paint = { top: 66, bottom: 11, back: 22, front: 33, left: 44, right: 55 }
const sides = [
  [0, 1, 2, 3],
  [0, 1, 5, 4],
  [3, 2, 6, 7],
  [0, 3, 7, 4],
  [1, 2, 6, 5],
  [4, 5, 6, 7],
]
const lens = { x: 0, y: 0, z: 0, cx: 28, cy: 19, yaw: 0.38, tilt: 0.68, roll: -0.6 }
const portal = new PixelModel((s) => s.box(vertices[0], { x: 20, y: 8, z: 16 }, paint, 'panel'))
test('不同视角下旋转盒体与六个展开面产生完全相同的像素，并恢复交点在模型上的位置', () => {
  const actual = new PixelStage(56, 38, 2),
    ref = new PixelStage(56, 38, 2)
  let hits = 0
  for (const perspective of [0, 0.005, 0.05, 1 / 11])
    for (let i = 0; i < 12; i++) {
      const camera = new Projection({ ...lens, perspective })
      const transform = new Transform3({
        x: 1,
        y: 2,
        z: -1,
        rotation: { x: 0.1 * i, y: -0.22 * i, z: 0.8 * i },
        scale: 0.51 + i * 0.082,
      })
      actual.begin(camera)
      ref.begin(camera)
      portal.draw(actual, { transform })
      const points = vertices.map((v) => transform.apply(v))
      sides.forEach((side, j) =>
        ref.face(
          side.map((k) => points[k]),
          11 * (j + 1),
          'panel',
        ),
      )
      assert.deepEqual(actual.pixels, ref.pixels)
      for (let y = 0; y < 38; y += 2)
        for (let x = 0; x < 56; x += 2) {
          const hit = actual.pick(x, y)
          assert.deepEqual(hit, ref.pick(x, y))
          if (!hit) continue
          const p = transform.inverse(hit.world)
          assert.ok(
            Math.min(
              Math.abs(Math.abs(p.x) - 10),
              Math.abs(Math.abs(p.y) - 4),
              Math.abs(Math.abs(p.z) - 8),
            ) < 1e-6,
          )
          hits++
        }
    }
  assert.ok(hits > 1000)
})
test('多个实例、父子关节、换色与过滤部件独立，源点修改和后续绘制不污染旧模型', () => {
  const face = [
    { x: -3, y: -3 },
    { x: 3, y: -3 },
    { x: 3, y: 3 },
    { x: -3, y: 3 },
  ]
  const image = new PixelModel((s) => {
    s.face(face, 88, 'shape')
    s.face(
      face.map((v) => ({ ...v, z: 3 })),
      99,
      'light',
    )
  })
  face[0].x = 100
  const c = new PixelStage(56, 38, 1)
  c.begin(new Projection({ x: 0, y: 0, cx: 0, cy: 0 }))
  const root = new Transform3({ x: 14, y: 14, scale: 2, rotation: { z: Math.PI / 2 } })
  const changed = (rgb, id) => (id === 'light' ? null : rgb + 1)
  image.draw(c, { transform: root, color: changed })
  image.draw(c, { transform: root.child({ y: -12 }), id: 'other' })
  assert.equal(c.pick(16, 13).id, 'shape')
  assert.equal(c.pick(16, 13).depth, 0)
  assert.equal(c.pick(39, 13).id, 'other')
  assert.equal(c.pick(39, 13).depth, 6)
  assert.notEqual(c.pixels[16 + 13 * 56], c.pixels[39 + 13 * 56])
  assert.throws(() => image.draw(c, { color: () => -1 }), /颜色/)
})
test('模型造型只在同步构造时接收命令，并拒绝坏顶点、坏颜色和无体积的盒子', () => {
  const a = { x: 1, y: 1, z: 1 }
  let captured
  new PixelModel((s) => {
    captured = s
  })
  assert.throws(() => captured.box(a, a, 33), /同步/)
  assert.throws(() => new PixelModel((s) => s.face([a, a, { x: 0, y: Infinity }], 0)), /顶点/)
  assert.throws(() => new PixelModel((s) => s.face([a, a], 0)), /三个/)
  assert.throws(() => new PixelModel((s) => s.box(a, { ...a, x: 0 }, 0)), /正/)
  assert.throws(() => new PixelModel((s) => s.box(a, a, 0xffffffff)), /颜色/)
  assert.throws(() => new PixelModel(async () => {}))
})

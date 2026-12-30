/** @file 取景范围的短路径与完整凸多边形裁剪逐一对照。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Projection } from '../src/engine/index.ts'
import { extent } from '../src/player/space/extent.ts'
import { surfaceCorners } from '../src/player/space/surface.ts'

test('完全可见与在同侧屏幕外的贴图不分配裁剪路径，跨近面继续精确裁剪', () => {
  const cam = new Projection({ x: 50, y: 50, cx: 50, cy: 50, perspective: 0.01 })
  const poly = cam.polygon.bind(cam)
  let clips = 0
  cam.polygon = (...args) => {
    clips++
    return poly(...args)
  }
  const face = (x, z = 0) =>
    surfaceCorners({ at: { x, y: 30, z }, across: { x: 40, y: 0, z: 0 }, down: { x: 0, y: 20, z: -z } })
  assert.deepEqual(extent(cam, face(25), 50, 50, 2), { start: 15, end: 25, left: 12, rightEdge: 33 })
  assert.equal(extent(cam, face(160), 50, 50, 2), undefined)
  assert.equal(clips, 0)
  assert.ok(extent(cam, face(-11), 50, 50, 2))
  assert.ok(extent(cam, face(25, 112), 50, 50, 2))
  assert.equal(clips, 2)
})

test('四千组旋转、景深、缩放、斜面与不同分辨率的贴图范围等同完整裁剪', () => {
  for (let n = 1; n <= 4000; n++) {
    const eye = new Projection({
      x: 128,
      y: 72,
      cx: 128 + 40 * Math.sin(n),
      cy: 72 + 52 * Math.cos(n * 0.79),
      yaw: n * 0.19,
      tilt: n * 0.17,
      roll: Math.cos(n),
      perspective: (n % 11) / 440,
      zoom: 0.57 + (n % 7) / 4,
    })
    const vertices = surfaceCorners({
      at: { x: ((n * 53) % 396) - 80, y: ((n * 19) % 247) - 55, z: (n % 107) - 6 },
      across: { x: 48, y: 0, z: 0 },
      down: { x: 10, y: 18, z: 52 * Math.sin(n * 0.12) },
    })
    const pixel = [1, 2, 4][n % 3]
    const points = eye.polygon(vertices, { x: 0, y: 0, w: 256, h: 144 })
    const actual = extent(eye, vertices, 256 / pixel, 144 / pixel, pixel)
    if (!points.length) {
      assert.equal(actual, undefined)
      continue
    }
    const xs = points.map((p) => p.x / pixel),
      ys = points.map((p) => p.y / pixel)
    assert.deepEqual(
      actual,
      {
        left: Math.max(0, Math.floor(Math.min(...xs))),
        rightEdge: Math.min(256 / pixel, Math.ceil(Math.max(...xs))),
        start: Math.max(0, Math.floor(Math.min(...ys))),
        end: Math.min(144 / pixel, Math.ceil(Math.max(...ys))),
      },
      'trial ' + n,
    )
  }
})

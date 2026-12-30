import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Projection, flatView } from '../src/engine/index.ts'
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' vs ' + b)
const same = (a, b) => {
  for (const axis of ['x', 'y', 'z']) near(a[axis], b[axis])
}
const origin = { x: 0, y: 0, z: 0, cx: 0, cy: 0 }
test('零配置复用原地图像素。正侧面看向 Y 轴，焦平面与地平线平行时不误拾取', () => {
  const normal = new Projection()
  assert.deepEqual(normal.project({ x: -10, y: 134 }), { x: -10, y: 134, depth: 0, scale: 1 })
  assert.deepEqual(normal.unproject({ x: 600, y: 90 }), { x: 600, y: 90, z: 0 })
  const side = new Projection({ ...origin, tilt: Math.PI / 2 })
  const p = { x: 80, y: 125, z: 22 }
  const v = side.project(p)
  near(v.x, 80)
  near(v.y, -22)
  near(v.depth, 125)
  assert.equal(side.unproject(v), undefined)
  same(side.unproject(v, 'y', 125), p)
  const lateral = new Projection({ ...origin, yaw: Math.PI / 2, tilt: Math.PI / 2 })
  same(lateral.unproject(lateral.project(p), 'x', 80), p)
  assert.ok(Object.isFrozen(normal.pose))
  assert.ok(Object.isFrozen(flatView))
})
test('旋转、滚转、缩放和透视投影均可反算。每次只反投到相交角最大的轴面', () => {
  for (let i = 0; i < 1500; i++) {
    const p = {
      x: 327 + 195 * Math.sin(i * 17),
      y: 182 + 100 * Math.cos(i * 113),
      z: 97 * Math.cos(i * 53),
    }
    const lens = new Projection({
      x: 310,
      y: 180,
      z: 40,
      cx: 271,
      cy: 179,
      zoom: 0.7 + (i % 17) / 8,
      yaw: i * 0.3,
      tilt: i * 0.133,
      roll: i * 0.13,
      perspective: i % 2 ? 1 / 449 : 0,
    })
    const q = lens.project(p)
    const ray = lens.ray(q)
    const key = ['x', 'y', 'z'].sort((a, b) => Math.abs(ray.dir[b]) - Math.abs(ray.dir[a]))[0]
    same(lens.unproject(q, key, p[key]), p)
    for (const axis of ['x', 'y', 'z']) near(ray.origin[axis] + q.depth * ray.dir[axis], p[axis])
  }
})
test('视口裁剪先在三维空间进行。跨近面的面仍可见，不会镜像到另一侧', () => {
  const lens = new Projection({ ...origin, cx: 100, cy: 100, perspective: 0.01 })
  const rect = { x: 0, y: 0, w: 200, h: 200 }
  const polygon = [
    { x: -45, y: 10, z: 10 },
    { x: 45, y: 10, z: 10 },
    { x: 45, y: -15, z: 112 },
    { x: -45, y: -15, z: 112 },
  ]
  assert.equal(lens.project(polygon.at(-1)), undefined)
  assert.equal(lens.unproject({ x: 100, y: 100 }, 'z', 99), undefined)
  assert.deepEqual(
    lens.polygon(
      polygon.map((p) => ({ ...p, z: 101 })),
      rect,
    ),
    [],
  )
  assert.deepEqual(
    lens.polygon(
      polygon.map((p) => ({ ...p, x: 130 })),
      rect,
    ),
    [],
  )
  const points = lens.polygon(polygon, rect)
  assert.ok(points.length >= 4)
  for (const v of points) {
    assert.ok(v.x >= -1e-6 && v.y >= -1e-6 && v.x <= 200 + 1e-6 && v.y <= 200 + 1e-6)
    assert.ok(v.scale > 0 && v.scale <= 32 + 1e-7)
  }
  assert.ok(lens.polygon(polygon).some((p) => Math.abs(p.depth - 96.875) < 1e-6))
})
test('坏参数不进入投影。近大远小，正交与透视的过渡可连续取值', () => {
  for (const p of [{ zoom: 0 }, { yaw: Infinity }, { perspective: -1 }, { z: NaN }])
    assert.throws(() => new Projection(p))
  let last = 1
  for (let i = 0; i <= 120; i++) {
    const lens = new Projection({ ...origin, perspective: i / 120 / 900 })
    const q = lens.project({ x: 54, y: 10, z: 330 })
    assert.ok(q.scale >= last)
    assert.ok(q.scale - last < 0.01)
    assert.ok(q.scale >= lens.project({ x: 54, y: 10, z: -320 }).scale)
    last = q.scale
    assert.equal(lens.project({ x: NaN, y: 0 }), undefined)
  }
})

test('批绘顶点复用同一槽，与完整多边形每个顶点逐位相等。拒绝越界值时保持上一笔数据', () => {
  const slot = { x: 1, y: 2, depth: 3, scale: 4 }
  const points = [
    { x: 0, y: 50, z: 8 },
    { x: 120, y: 12 },
    { x: 52, y: 78, z: -28 },
  ]
  for (let i = 0; i < 36; i++) {
    const view = new Projection({
      ...origin,
      zoom: 1.4,
      tilt: i / 30,
      yaw: i / 28,
      roll: i * 0.2,
      perspective: i / (37 * 260),
    })
    const expected = view.polygon(points)
    for (const [j, p] of points.entries()) {
      assert.ok(view.projectInto(p, slot))
      assert.deepEqual(slot, expected[j])
    }
  }
  const near = new Projection({ ...origin, perspective: 1 / 16 })
  const before = { ...slot }
  for (const p of [
    { x: 0, y: 0, z: 16 },
    { x: 2, y: NaN },
    { x: Infinity, y: -1 },
  ]) {
    assert.equal(near.projectInto(p, slot), false)
    assert.deepEqual(slot, before)
  }
})

test('在透视和旋转镜头中沿屏幕方向行走，按世界距离保持速度，退化视角不产生瞬移', () => {
  for (const tilt of [0, 0.75, 1.13, 2.2])
    for (const yaw of [-0.73, 0, 0.26, Math.PI / 2])
      for (const roll of [0, 0.62]) {
        const eye = new Projection({ tilt, yaw, roll, perspective: 1 / 890 })
        for (const at of [
          { x: 599, y: 111 },
          { x: 88, y: 388, z: 34 },
        ]) {
          for (const v of [
            { x: 0, y: 1 },
            { x: 0, y: -1 },
            { x: 1, y: 0 },
            { x: 90, y: -90 },
          ]) {
            const p = eye.groundDirection(at, v)
            near(Math.hypot(p.x, p.y), Math.hypot(v.x, v.y))
            const a = eye.project(at),
              b = eye.project({ ...at, x: at.x + p.x / 60, y: at.y + p.y / 60 })
            near((b.x - a.x) * v.y, (b.y - a.y) * v.x)
            assert.ok((b.x - a.x) * v.x + (b.y - a.y) * v.y > 0)
          }
        }
      }
  assert.equal(new Projection({ tilt: Math.PI / 2 }).groundDirection(origin, { x: 1, y: 0 }), undefined)
  assert.equal(new Projection().groundDirection(origin, { x: 1, y: Infinity }), undefined)
  assert.deepEqual(new Projection().groundDirection(origin, { x: 0, y: 0 }), { x: 0, y: 0 })
})

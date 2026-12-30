import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Transform3 } from '../src/engine/index.ts'
const close = (a, b) => {
  for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(a[k] - b[k]) < 1e-8, JSON.stringify([a, b]))
}
test('共用门轴的部件继承平移、旋转与缩放。拾取世界交点能还原局部位置', () => {
  const door = new Transform3({
    x: 16,
    y: 42,
    z: 6,
    rotation: { z: Math.PI / 2 },
    pivot: { x: 4, y: 2 },
    scale: 2,
  })
  close(door.apply({ x: 4, y: 2 }), { x: 20, y: 44, z: 6 })
  close(door.apply({ x: 8, y: 2 }), { x: 20, y: 52, z: 6 })
  const lamp = door.child({ x: 8, y: 2, rotation: { x: Math.PI / 2 }, scale: 0.5 })
  close(lamp.apply({ x: 0, y: 0, z: 3 }), { x: 23, y: 52, z: 6 })
  close(lamp.inverse({ x: 23, y: 52, z: 6 }), { x: 0, y: 0, z: 3 })
  close(lamp.rotate({ x: 0, y: 0, z: 1 }), { x: 1, y: 0, z: 0 })
  assert.ok(Object.isFrozen(lamp))
})
test('多轴嵌套与依次变换等价，槽可以原地复用，方向与点分别往返', () => {
  for (let n = 0; n < 30; n++) {
    const make = (v) => ({
      x: v,
      y: -v * 1.5,
      z: 80,
      rotation: { x: v, y: v * 0.45, z: -0.7 * v },
      scale: 0.3 + v,
      pivot: { x: 31, y: 5, z: -8 },
    })
    const a = new Transform3(make(n / 8)),
      b = new Transform3(make(n / 4))
    const ab = a.child(make(n / 4))
    const p = { x: 12, y: 29, z: -16 }
    close(ab.apply(p), a.apply(b.apply(p)))
    const out = { ...p }
    assert.equal(ab.apply(out, out), out)
    close(ab.inverse(out, out), p)
    close(ab.unrotate(ab.rotate(p)), p)
  }
})
test('不可逆姿势在构造时拒绝', () => {
  for (const spec of [
    { scale: 0 },
    { scale: -1 },
    { scale: Number.MIN_VALUE },
    { rotation: { z: Infinity } },
    { pivot: { x: 1, y: NaN } },
    { z: NaN },
  ]) {
    assert.throws(() => new Transform3(spec), RangeError)
  }
})

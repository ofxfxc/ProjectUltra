/** @file 心形反馈、调试判定与子弹前后层分开，不把描边当成受击区。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Arena } from '../src/engine/index.ts'
import { drawArena, heartShield } from '../src/player/index.ts'

function testField() {
  const a = new Arena({ box: { left: 200, right: 500, top: 10, bottom: 250 }, duration: 6 })
  a.emit({ x: a.x + 16, y: a.y, dx: 0, dy: 0, radius: 4, damage: 1 })
  a.update(1 / 60, new Set())
  assert.equal(a.graze.count, 1)
  return a
}
test('空心像素护盾有双峰、凹口与尖端，默认不画碰撞圆。弹体在护盾前、灵魂后', () => {
  const a = testField(),
    rects = [],
    layers = [],
    radii = []
  const c = new Proxy(
    {
      fillRect(x, y, w, h) {
        if (h === 2) for (let i = 0; i < w; i += 2) rects.push([x + i, y])
      },
      arc(x, y, r) {
        radii.push(r)
      },
    },
    {
      get(o, k) {
        return o[k] ?? (() => {})
      },
    },
  )
  heartShield(c, a, '#fff', 1)
  const xs = (y) => [...new Set(rects.filter((p) => p[1] === y).map((p) => p[0]))]
  assert.ok(xs(-15).includes(-9) && xs(-15).includes(7))
  assert.ok(!xs(-15).includes(-1))
  assert.ok(xs(-9).includes(-1))
  assert.deepEqual(xs(13), [-1])
  assert.deepEqual(xs(-5), [-17, 15])
  const opts = {
    drawGraze() {
      layers.push('shell')
    },
    drawBullet() {
      layers.push('bullet')
      return true
    },
    drawContact(_c, e) {
      layers.push(e.kind)
      return true
    },
    drawSoul() {
      layers.push('heart')
    },
  }
  drawArena(c, a, opts)
  assert.deepEqual(layers, ['shell', 'bullet', 'graze', 'heart'])
  assert.deepEqual(radii, [])
  layers.length = 0
  drawArena(c, a, { ...opts, hitboxes: true, drawGraze: false })
  assert.deepEqual(layers, ['bullet', 'graze', 'heart'])
  assert.deepEqual(radii.slice(-2), [a.radius + a.graze.radius, a.radius])
  assert.equal(a.graze.count, 1)
  assert.equal(a.tp, 2)
})

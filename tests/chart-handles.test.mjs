/** @file 旋转后的屏幕手柄必须与引擎解算同一位置，拖动中重播不改变正在使用的坐标系。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Arena } from '../src/engine/index.ts'
import { newCue } from '../src/maker/project/chart/model.ts'
import { guides, nearest } from '../src/maker/editor/chart/handles.ts'
const make = (rotation = 0) =>
  new Arena({ duration: 6, box: { left: 200, right: 400, top: 20, bottom: 120 }, rotation })
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' != ' + b)

test('旋转框从屏幕拖发射起点、角度和移动终点，捕获时固定坐标系', () => {
  const a = make(Math.PI / 2)
  const fire = { ...newCue('fire', []), end: { x: 90, y: 100 } }
  const { grips } = guides(fire, a)
  const at = nearest(grips, { x: 351, y: 70 }, 8)
  assert.equal(at.key, 'start')
  assert.equal(nearest(grips, { x: 20, y: 30 }, 8), undefined)
  const c = structuredClone(fire)
  a.reshape({ rotation: 0 }, 0)
  at.write(c, { x: 340, y: 90 }, false)
  assert.deepEqual([c.x, c.y], [60, 10])
  grips[1].write(c, { x: 350, y: 125 }, true)
  close(c.angle, 0)
  grips[2].write(c, { x: 300, y: 116 }, true)
  assert.deepEqual(c.end, { x: 75, y: 50 })
})
test('触发点相对坐标，原有瞄准偏角可独立调整', () => {
  const f = { ...newCue('fire', []), x: 50, y: 50, angle: 15, anchor: 'contact', aim: 'heading' }
  const { grips } = guides(f, make(), { x: 250, y: 80, angle: Math.PI / 2, id: 10 })
  const c = structuredClone(f)
  grips[0].write(c, { x: 230, y: 70 }, false)
  assert.deepEqual([c.x, c.y], [40, 40])
  grips[1].write(c, { x: 300, y: 80 }, false)
  close(c.angle, -90)
})
test('变形途中提前拖动目标多边形。尺寸按新框本地坐标限幅', () => {
  const f = { ...newCue('frame', []), sides: 5, cx: 300, cy: 110, rotation: 90 }
  const { grips, outline } = guides(f, make())
  assert.equal(outline.length, 5)
  const c = structuredClone(f)
  grips[0].write(c, { x: 22, y: 203 }, true)
  assert.deepEqual([c.cx, c.cy], [96, 200])
  grips[1].write(c, { x: 268, y: 170 }, false)
  assert.deepEqual([c.w, c.h], [120, 64])
})

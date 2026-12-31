/** @file 调试圈与角色实际接触条件一致，查看时不改行程。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { World, npcContactRadius } from '../src/engine/index.ts'
import { drawFieldGeometry } from '../src/player/geometry.ts'
function trace(w) {
  const marks = { arc: [], rect: [], fillText: [] }
  const c = new Proxy(
    {},
    {
      get:
        (_c, k) =>
        (...args) =>
          marks[k]?.push?.(args),
    },
  )
  drawFieldGeometry(c, w)
  return marks
}
const observer = {
  id: 'smith',
  x: 120,
  y: 90,
  name: '铁匠',
  lines: [{ text: '等一下。' }],
  passable: false,
  body: { x: -20, y: 4, w: 35, h: 15 },
  patrol: { chase: { radius: 80, contact: false } },
}
test('调试图显示扩张后的非对称碰撞盒，追击默认 22 像素，可单独打开显式接触', () => {
  const factory = (npc) => new World([{ id: 'dock', npcs: [npc], spawn: { x: 190, y: 190 } }])
  const w = factory(observer)
  const out = trace(w)
  assert.ok(out.rect.some((r) => r.join() === '93.5,91.5,49,21'))
  assert.ok(!out.arc.some((a) => a[2] === 22))
  assert.equal(npcContactRadius(observer), 0)
  const active = { ...observer, patrol: { chase: { radius: 80 } } }
  assert.equal(npcContactRadius(active), 22)
  assert.ok(trace(factory(active)).arc.some((a) => a[2] === 22))
  assert.equal(npcContactRadius({ ...observer, touch: 16 }), 16)
  const next = factory({ ...observer, touch: 16 })
  assert.ok(trace(next).arc.some((a) => a[2] === 16))
  next.orderNpc('smith', { mode: 'path', contact: false, points: [{ x: 300, y: 102 }] })
  const before = structuredClone(next.agent('smith'))
  const stage = trace(next)
  assert.ok(!stage.arc.some((a) => a[2] === 16))
  assert.ok(stage.arc.some((a) => a[0] === 300 && a[2] === 4))
  assert.ok(stage.fillText.some(([v]) => v.includes('moving')))
  assert.deepEqual(next.agent('smith'), before)
})

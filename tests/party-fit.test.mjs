/** @file 队员原画占区。按实际槽位测试整列缩放、胜利跳跃留白与临时样式。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, spriteGrid } from '../src/engine/index.ts'
import { applyArt, costumeBounds, partyAnchor, partyPlacement, styles } from '../src/player/index.ts'
import { createSpriteAsset } from '../src/author/index.ts'

function paint(height) {
  const size = { w: 12, h: height, columns: 1 }
  return createSpriteAsset(
    { width: 12, height, data: new Uint8Array(48 * height).fill(255) },
    { idle: spriteGrid(size, [0], 1) },
  )
}
function company(n) {
  return new Encounter(
    { enemies: [{ name: 'Inspector', hp: 15, acts: [] }], waves: [() => ({})] },
    Array.from({ length: n }, (_, i) => ({
      id: 'p' + i,
      hp: 30,
      attack: 12,
      name: 'P' + i,
      skills: [],
    })),
  )
}
test('换装保留脚底顺序，高个子在上中下任一行时挥击与胜利跳跃都留出顶边', () => {
  const asset = paint(110)
  for (let n = 1; n <= 6; n++) {
    const b = company(n)
    for (let i = 0; i < n; i++) {
      const base = partyAnchor(n, i)
      assert.deepEqual(partyPlacement(b, i), base)
      const slot = 'party/p' + i
      const detach = applyArt(b.scope, {
        format: 'ultra.art/1',
        sources: [{ id: 'tall', name: 'Tall', asset }],
        bindings: { [slot]: { source: 'tall', scale: 2 } },
      })
      const p = partyPlacement(b, i),
        bounds = costumeBounds(b.events, slot, 'party')
      assert.ok(p.y + (bounds.y - 12) * p.scale >= 3.99)
      const column = Math.floor(i / 3) * 3
      for (let j = column; j < Math.min(column + 3, n); j++) {
        const next = partyPlacement(b, j)
        assert.equal(next.scale, p.scale)
        if (j > column) assert.ok(next.y > partyPlacement(b, j - 1).y)
      }
      const stop = styles.party.patch(b.scope, () => ({ x: 135, y: 74, scale: 1.6 }))
      assert.deepEqual(partyPlacement(b, i), { x: 135, y: 74, scale: 1.6 })
      stop()
      assert.deepEqual(partyPlacement(b, i), p)
      detach()
      assert.deepEqual(partyPlacement(b, i), base)
    }
    b.dispose()
  }
})

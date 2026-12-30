/** @file 小矩形穷举。与逐格四邻域独立比较，覆盖孤岛、洞中岛和单行窄路。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { tileContour } from '../src/kit/index.ts'
test('逐格四邻域与合并边界严格一致，不重叠、不穿过空白、不重复采样', () => {
  for (let code = 0; code < 4096; code++) {
    const hole = (x, y) => x < 0 || x > 3 || y < 0 || y > 2 || !!(code & (1 << (4 * y + x)))
    let samples = 0
    const { holes, edges } = tileContour(4, 3, (x, y) => {
      samples++
      return hole(x, y)
    })
    assert.equal(samples, 12)
    const actual = new Set(),
      want = new Set()
    for (const { x, y, w, h } of holes) {
      assert.equal(h, 1)
      for (let n = 0; n < w; n++) actual.add([x + n, y, 'hole'].join())
    }
    for (const { x, y, side, span } of edges) {
      const horizontal = side === 'north' || side === 'south'
      for (let n = 0; n < span; n++) {
        const id = [x + (horizontal ? n : 0), y + (horizontal ? 0 : n), side].join()
        assert.ok(!actual.has(id))
        actual.add(id)
      }
    }
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 4; x++) {
        if (hole(x, y)) {
          want.add([x, y, 'hole'].join())
          continue
        }
        if (hole(x, y - 1)) want.add([x, y, 'north'].join())
        if (hole(x, y + 1)) want.add([x, y + 1, 'south'].join())
        if (hole(x - 1, y)) want.add([x, y, 'west'].join())
        if (hole(x + 1, y)) want.add([x + 1, y, 'east'].join())
      }
    assert.deepEqual(actual, want)
  }
})
test('大块连续土地只需四条边。空场没有侧边。无效尺寸拒绝采样', () => {
  assert.equal(tileContour(32, 18, () => false).edges.length, 4)
  const result = tileContour(32, 18, () => true)
  assert.equal(result.edges.length, 0)
  assert.equal(result.holes.length, 18)
  for (const n of [-1, NaN, 2.5, 0, Infinity])
    assert.throws(() => tileContour(n, 1, () => true), RangeError)
})

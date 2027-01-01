/** @file 交互中心跟随实体走，贴图、阻挡和通行出口各自使用独立坐标。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { interactionPoint } from '../src/engine/index.ts'
import { gardenId } from '../src/kit/index.ts'
import { covered, suggestCenter } from '../src/maker/editor/sensor.ts'
import { originalMap } from '../src/maker/project/placement.ts'
import { newPiece, readPieces } from '../src/maker/project/pieces.ts'
import { fixture } from '../src/maker/project/fixtures.ts'
import { blankGround, cols, rows } from '../src/maker/project/ground.ts'
import { destinations } from '../src/maker/project/passage.ts'
const normal = { matches: () => false }
function example() {
  const ground = blankGround(),
    map = { ...originalMap(), guide: false, ground, spawn: { x: 48, y: 326 } }
  const p = newPiece('prop-bell', { x: 312, y: 264 }, 'talk')
  return { map, ground, p }
}
test('格角按封闭墙边计算，开门以后的同一坐标不再报警，脚底不动', () => {
  const { p, map, ground } = example(),
    i = 10 * cols + 12
  ground.base[i] = gardenId('wall', true)
  assert.equal(covered(map, p, normal), true)
  ground.layers.D = ground.base.map((_, n) => (n === i ? gardenId('slate') : 0))
  assert.equal(covered(map, p, { matches: (k) => k === 'D' }), false)
  p.useOffset = { x: 0, y: 1 }
  assert.equal(covered(map, p, normal), false)
  p.useOffset = { x: 0, y: -432 }
  assert.equal(covered(map, p, normal), true)
  assert.deepEqual([p.x, p.y], [312, 264])
})
test('建议格心避开隔墙后的近点和自身占地，没有通路时不挪动交互圈', () => {
  const { p, map, ground } = example()
  for (let j = 0; j < rows; j++) ground.base[j * cols + 12] = gardenId('deep', true)
  p.body = { x: -64, y: -40, w: 48, h: 78 }
  const next = suggestCenter(map, p, normal)
  assert.ok(next.x < 288)
  assert.equal(next.x % 24, 12)
  assert.equal(next.y % 24, 12)
  assert.ok(next.x <= 241 || Math.abs(next.y - 264) >= 41)
  assert.equal(p.useOffset, undefined)
  ground.base.fill(gardenId('wall', true))
  assert.equal(suggestCenter(map, p, normal), undefined)
})
test('整型偏移经工程解析进入运行时的副本，门前落点相对真实触发区', () => {
  const { p, map } = example()
  p.sensor = 'touch'
  p.useOffset = { x: 41, y: -28 }
  const [saved] = readPieces([p], map)
  const n = fixture(saved)
  saved.useOffset.y++
  assert.deepEqual(interactionPoint(n), { x: 353, y: 236 })
  assert.deepEqual(destinations({ map, pieces: [p] }, { anchor: p.id, facing: 'down' }).next().value, {
    x: 353,
    y: 236 + p.reach + 12,
  })
  for (const v of [1, null, {}, { x: -769, y: 1 }, { x: 0, y: 432.1 }, { x: 0, y: NaN }]) {
    assert.throws(() => readPieces([{ ...p, useOffset: v }], map), /useOffset/)
  }
})

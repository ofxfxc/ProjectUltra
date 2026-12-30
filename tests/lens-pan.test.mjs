/** @file 镜头模式中物件仍是普通 NPC。暂用其他行为后恢复布景参数。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { freshLens } from '../src/maker/project/lens/model.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { freshScroll, scrollLimits } from '../src/maker/project/lens/panorama.ts'
import { wardrobeBounds } from '../src/maker/project/lens/bounds.ts'
import { Projection } from '../src/engine/index.ts'

function plan() {
  const d = fresh()
  d.lens = freshLens()
  const cloud = newPiece('prop-sky', { x: 320, y: 334 }, 'idle')
  cloud.solid = false
  cloud.plane = 'front'
  cloud.scroll = { ...freshScroll(), x: 48, y: 32, driftX: -17, width: 368, turn: 736 }
  d.pieces = [cloud]
  return d
}

test('视差图层以稳定编号查找。恢复交互后按地图坐标显示，切回布景时回到原设置', () => {
  const d = readDraft(plan())
  const p = d.pieces[0]
  const values = () =>
    wardrobeBounds(undefined, d.pieces)({ who: { kind: 'npc', npc: { id: p.id } } }, new Projection())
      .parallax
  const result = values()
  assert.deepEqual(result, {
    factor: { x: 0.48, y: 0.32 },
    velocity: { x: -17, y: 0 },
    repeat: { x: 368, y: 0 },
    turn: 736,
    tilt: 0,
    front: true,
  })
  p.act = 'talk'
  assert.equal(values(), undefined)
  p.act = 'idle'
  p.solid = true
  assert.equal(values(), undefined)
  p.solid = false
  assert.deepEqual(values(), result)
  p.plane = 'floor'
  assert.equal(values().front, false)
})
test('视差图层的边界值可以随草稿保存。越界输入分别定位', () => {
  const d = plan(),
    s = d.pieces[0].scroll
  for (const [k, [lo, hi]] of Object.entries(scrollLimits)) {
    for (const n of [lo, hi]) {
      s[k] = n
      assert.equal(readDraft(d).pieces[0].scroll[k], n)
    }
    for (const n of [lo - 1, hi + 1, NaN, Infinity, 0.5, '24']) {
      s[k] = n
      assert.throws(() => readDraft(d), new RegExp('scroll.' + k))
    }
    s[k] = 0
  }
})

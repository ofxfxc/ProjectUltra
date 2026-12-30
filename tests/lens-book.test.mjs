import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, advanceTime, worldCamera } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { freshLens, maxShots } from '../src/maker/project/lens/model.ts'
import { LensBook } from '../src/maker/editor/lens/book.ts'
import { drawZone, previewCamera } from '../src/maker/editor/lens/geometry.ts'

test('局部镜头历史独立。拖动可以撤销，换位保持标识，不把条件机位误设成出发视角', () => {
  const plan = freshLens()
  const book = new LensBook(plan)
  book.select(1)
  book.patch({ tilt: 23 }, 'bar')
  book.patch({ tilt: 45 }, 'bar')
  assert.ok(book.undo())
  assert.equal(book.shot.tilt, 36)
  assert.equal(book.canUndo, false)
  assert.ok(book.undo(true))
  assert.equal(book.shot.tilt, 45)
  assert.equal(plan.shots[1].tilt, 36)
  book.patch({ when: 'D', lock: true, unless: true })
  assert.equal(book.move(-1), false)
  assert.equal(book.move(1), true)
  assert.equal(book.shot.id, 'view-1')
  assert.ok(book.add())
  assert.equal(book.shot.id, 'view-3')
  book.patch({ when: undefined })
  assert.equal(book.shot.lock, undefined)
  assert.equal(book.shot.unless, undefined)
  assert.ok(book.remove())
  assert.equal(book.shot.id, 'view-1')
  assert.ok(book.move(-1))
  book.select(0)
  assert.equal(book.remove(), false)
  assert.equal(book.move(1), false)
  assert.throws(() => book.patch({ zone: { x: 0, y: 0, w: 18, h: 20 } }))
  assert.equal(book.gated, false)
  for (let n = book.shots.length; n < maxShots; n++) assert.ok(book.add(false))
  assert.ok(!book.add())
  assert.equal(new Set(book.shots.map((s) => s.id)).size, maxShots)
})
test('从下往上画区域和点击右下角不越界', () => {
  assert.deepEqual(drawZone({ x: 47, y: 58 }, { x: 21, y: -81 }), { x: 0, y: 0, w: 48, h: 72 })
  assert.deepEqual(drawZone({ x: 768, y: 432 }, { x: 862, y: 556 }), { x: 744, y: 408, w: 24, h: 24 })
})
test('拖动取景器时间条得到的镜头和运行中使用的镜头一致，包含跟随、缓动与正交透视切换', () => {
  for (const ease of ['in', 'out', 'smooth', 'linear', 'hold']) {
    const d = fresh(),
      plan = (d.lens = freshLens())
    const [a, b] = plan.shots.slice(1)
    b.ease = ease
    b.cx = 260
    b.cy = 334
    const g = new Game(makeGame(d)),
      view = worldCamera(g.world)
    assert.ok(view.director.select(a.id, true))
    assert.ok(view.director.select(b.id))
    for (let i = 0; i <= 8; i++) {
      if (i) advanceTime(g.events, b.duration / 8000, 'world')
      const pose = previewCamera(a, b, i / 8, g.world.hero).pose
      for (const k of Object.keys(pose)) {
        assert.ok(Math.abs(pose[k] - view.projection().pose[k]) < 1e-8, k + ' / ' + i + ' / ' + ease)
      }
    }
    g.dispose()
  }
})

test('落点可独立于地图焦点移动，老剧本默认屏幕居中，非法值不改变镜头簿', () => {
  const plan = freshLens()
  const s = plan.shots[0]
  delete s.cx
  delete s.cy
  const book = new LensBook(plan)
  book.select(0)
  assert.equal(book.shot.cx, 384)
  assert.equal(book.shot.cy, 216)
  for (const change of [{ cx: -1 }, { cy: 433 }, { cy: 216.25 }, { cx: null }])
    assert.throws(() => book.patch(change))
  book.patch({ cx: 192, cy: 280, follow: 100 })
  const leader = { x: 648, y: 124 }
  const camera = previewCamera(book.shot, book.shot, 1, leader)
  const pos = camera.project(leader)
  assert.equal(pos.x, 192)
  assert.equal(pos.y, 280)
  assert.deepEqual(camera.unproject(pos), { ...leader, z: 0 })
})

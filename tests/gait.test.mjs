/** @file 骨架移动里程独立于贴图和时间。同一条路分步推进时应有同样的落脚相位。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ActorTrack, World, advanceGait, restGait } from '../src/engine/index.ts'
const step = (w, dt, ...keys) => w.step(dt, new Set(keys), new Set())
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} != ${b}`)
const spawn = { x: 100, y: 110 }

test('撞墙不计被拦住的路程，走跑不会清空脚步，角色和队员各自记录', () => {
  const w = new World([{ id: 'hall', spawn, bounds: { x: 0, y: 0, w: 100, h: 400 } }], 1)
  const a = w.hero
  step(w, 0.5, 'right', 'down')
  close(a.walkPixels, 64 / Math.SQRT2)
  assert.equal(a.x, 100)
  assert.equal(a.runPixels, 0)
  const f = w.followers[0]
  const prev = { ...f }
  step(w, 0.1, 'back', 'down')
  close(a.walkPixels, 64 / Math.SQRT2)
  close(a.runPixels, 21)
  close(a.walk, 0.6)
  const moved = w.followers[0]
  const delta = Math.hypot(moved.x - prev.x, moved.y - prev.y)
  close(
    (moved.walkPixels ?? 0) + (moved.runPixels ?? 0) - (prev.walkPixels ?? 0) - (prev.runPixels ?? 0),
    delta,
  )
  step(w, 0.5, 'right')
  assert.equal(a.walk, -1)
  assert.equal(a.walkPixels, undefined)
  assert.equal(a.runPixels, undefined)
  step(w, 0.5, 'left')
  close(a.walkPixels, 64)
})
test('自定义位移动画、减速、等候与手动重置。坏输入不会更改时钟', () => {
  const actor = { ...spawn, dir: 'left', walk: -1 }
  advanceGait(actor, 0.7, 28)
  advanceGait(actor, 0.3, 48, true)
  const before = { ...actor }
  for (const bad of [-1, Infinity, NaN]) {
    assert.throws(() => advanceGait(actor, 0.25, bad), /gait.step/)
    assert.throws(() => advanceGait(actor, bad, 1), /gait.step/)
    assert.deepEqual(actor, before)
  }
  assert.equal(actor.walkPixels, 28)
  assert.equal(actor.runPixels, 48)
  restGait(actor)
  assert.equal(actor.walk, -1)
  const clip = new ActorTrack(
    { ...spawn, dir: 'left' },
    { to: { x: 148, y: 110 }, duration: 1, pace: 'walk' },
    { to: { x: 148, y: 190 }, duration: 1, pace: 'run', ease: 'out' },
    { to: { x: 100, y: 110 }, duration: 1, pace: 'slide' },
  )
  const a = clip.sample(1.5)
  close(a.walkPixels, 48)
  close(a.runPixels, 60)
  assert.equal(clip.sample(2.5).walkPixels, undefined)
  assert.deepEqual(clip.sample(1.5), a)
})
test('巡逻存档保留路程，篡改或缺少半组里程时原子拒绝，旧档仍可走动', () => {
  const w = new World([
    {
      id: 'pier',
      spawn,
      npcs: [
        {
          id: 'bell',
          name: '钟',
          x: 200,
          y: 100,
          patrol: { speed: 40, waypoints: [{ x: 400, y: 100 }] },
        },
      ],
    },
  ])
  step(w, 0.5)
  const saved = w.save()
  const a = w.agent('bell')
  close(a.walkPixels, 20)
  for (const v of [-1, 1e400, '1', null, undefined]) {
    const alt = structuredClone(saved)
    alt.agents[0].walkPixels = v
    assert.equal(w.restore(alt), false)
    assert.deepEqual(w.save(), saved)
  }
  step(w, 0.5)
  assert.ok(w.restore(saved))
  close(w.agent('bell').walkPixels, 20)
  delete saved.agents[0].walkPixels
  delete saved.agents[0].runPixels
  assert.ok(w.restore(saved))
  step(w, 0.5)
  close(w.agent('bell').walkPixels, 20)
})

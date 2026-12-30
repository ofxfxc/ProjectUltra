import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../src/maker/defaults.ts'
import { addRoom } from '../src/maker/editor/rooms.ts'
import { spareWire } from '../src/maker/editor/court.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { readLens } from '../src/maker/project/lens/read.ts'
import { freshLens, flatShot } from '../src/maker/project/lens/model.ts'

test('镜头、区域和凸起图块随房间复制。借用的剧情通道不能被编辑器自动占用', () => {
  const d = fresh()
  assert.equal(readDraft(d).lens, undefined)
  d.lens = freshLens()
  d.lens.shots.push({
    ...flatShot('focus'),
    zone: { x: 100, y: 200, w: 440, h: 220 },
    when: 'H',
    unless: true,
    lock: true,
  })
  assert.equal(spareWire(d), 'G')
  const id = addRoom(d, 'pier', 'copy')
  const other = d.rooms.find((r) => r.id === id)
  other.lens.shots[3].zone.x = 0
  other.lens.relief.rail = 42
  assert.equal(d.lens.shots[3].zone.x, 100)
  assert.equal(d.lens.relief.rail, 18)
  const loaded = readDraft(JSON.parse(JSON.stringify(d)))
  assert.deepEqual(loaded.lens, d.lens)
  assert.deepEqual(loaded.rooms.find((r) => r.id === id).lens, other.lens)
})
test('破损镜头、重复标识和无法离开的默认项在导入时定位到字段', () => {
  const p = freshLens()
  for (const invalid of [
    { pixel: 4 },
    { pixel: 1.1 },
    { sky: 'red' },
    { horizon: '#001234ab' },
    { relief: { rail: -1 } },
    { relief: { fake: 1 } },
    { shots: [] },
    { shots: [p.shots[0], p.shots[0]] },
    { screenWalk: 'no' },
    { controls: 2 },
  ]) {
    assert.throws(() => readLens({ ...p, ...invalid }), /lens\./)
  }
  for (const bad of [
    { distance: 1 },
    { zoom: NaN },
    { tilt: 89 },
    { ease: 'custom' },
    { id: '!' },
    { when: 'A' },
    { lock: true },
    { unless: true },
    { zone: { x: 100, y: 100, w: 700, h: 24 } },
  ]) {
    assert.throws(() => readLens({ ...p, shots: [{ ...p.shots[0], ...bad }] }), /lens\.shots\.0/)
  }
})

import { Game, advanceTime, worldCamera } from '../src/engine/index.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { send } from '../src/maker/project/signals.ts'
const off = new Set()
test('剧本中手动过渡读档不中断，双条件抢镜由房间作用域独立管理', () => {
  const d = fresh()
  d.lens = freshLens()
  d.lens.shots.push({
    ...flatShot('alarm'),
    zone: { x: 0, y: 0, w: 768, h: 432 },
    when: 'C',
    lock: true,
    follow: 100,
    zoom: 145,
  })
  const other = addRoom(d, 'pier', 'blank')
  const g = new Game(makeGame(readDraft(d))),
    w = g.world
  const view = worldCamera(w)
  assert.equal(view?.director.current, 'view-0')
  g.step(1 / 60, off, new Set(['view']))
  assert.equal(view.director.current, 'view-1')
  advanceTime(g.events, 0.35, 'world')
  const half = view.projection().pose
  assert.ok(Math.abs(half.tilt - Math.PI / 10) < 1e-7)
  const snapshot = g.save()
  assert.equal(send(w, 'C', 'on'), true)
  assert.equal(view.director.current, 'alarm')
  assert.ok(!view.cycle())
  advanceTime(g.events, 1, 'world')
  assert.equal(view.projection().pose.y, w.hero.y)
  assert.ok(w.travel(other, d.rooms[0].map.spawn))
  assert.equal(worldCamera(w), undefined)
  assert.equal(view.scope.disposed, true)
  assert.ok(g.restore(snapshot))
  const next = worldCamera(g.world)
  assert.equal(next.director.current, 'view-1')
  assert.deepEqual(next.projection().pose, half)
  advanceTime(g.events, 0.35, 'world')
  assert.equal(next.projection().pose.tilt, Math.PI / 5)
  assert.deepEqual(g.events.diagnostics.issues, [])
})

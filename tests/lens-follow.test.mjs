/** @file 通过真实镜头和存储验证角色切换、目标离场和复制。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, worldCamera, advanceTime } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { send } from '../src/maker/project/signals.ts'
import { addRoom } from '../src/maker/editor/rooms.ts'
import { freshLens } from '../src/maker/project/lens/model.ts'
import { freshTrack, lookAt } from '../src/maker/project/lens/track.ts'
import { PreviewAim } from '../src/maker/editor/lens/aim.ts'
import { previewCamera } from '../src/maker/editor/lens/geometry.ts'
import { subject } from '../src/maker/project/lens/aim.ts'
const off = new Set()
const pose = (g) => worldCamera(g.world).projection().pose
const row = (g) => worldCamera(g.world).director
const load = (d) => new Game(makeGame(readDraft(d)))
function stage() {
  const d = fresh()
  d.map.guide = false
  const actor = newPiece('prop-actor', { x: 540, y: 352 }, 'drop')
  actor.show = 'off'
  actor.watch = 'E'
  d.pieces = [actor]
  d.lens = freshLens()
  for (const shot of d.lens.shots) shot.follow = 100
  d.lens.shots[1].track = freshTrack(actor.id)
  d.lens.shots[2].track = { ...freshTrack('$party'), marginX: 20, lead: 14, halfLife: 200 }
  return d
}
test('从跟随领队切到物件，中途切到队伍中心。中断与读档均无跳切', () => {
  const d = stage()
  const g = load(d)
  const x = g.world.hero.x
  assert.equal(pose(g).x, x)
  row(g).select('view-1')
  assert.equal(pose(g).x, x)
  advanceTime(g.events, 0.35, 'world')
  assert.equal(pose(g).x, (x + 540) / 2)
  const p = pose(g)
  row(g).select('view-2')
  assert.deepEqual(pose(g), p)
  for (let n = 0; n < 8; n++) g.step(1 / 60, new Set(['left']), off)
  const s = g.save()
  const halfway = pose(g)
  for (let n = 0; n < 24; n++) g.step(1 / 60, new Set(['left']), off)
  const later = pose(g)
  assert.notEqual(later.x, halfway.x)
  assert.ok(g.restore(s))
  assert.deepEqual(pose(g), halfway)
  for (let n = 0; n < 24; n++) g.step(1 / 60, new Set(['left']), off)
  assert.deepEqual(pose(g), later)
  assert.equal(subject(g.world, '$ally1').x, g.world.followers[0].x)
  assert.equal(subject(g.world, '$party').x, (g.world.hero.x + g.world.followers[0].x) / 2)
  assert.deepEqual(g.events.diagnostics.issues, [])
  g.dispose()
})
test('跟拍对象暂时隐藏时，可以留在原位、返回队长或回到固定焦点。重新出现后恢复', () => {
  for (const lost of ['hold', 'hero', 'frame']) {
    const d = stage()
    d.lens.shots[1].track.lost = lost
    const g = load(d)
    row(g).select('view-1', true)
    assert.equal(pose(g).x, 540)
    send(g.world, 'E', 'on')
    g.step(1 / 60, off, off)
    assert.equal(pose(g).x, lost === 'hold' ? 540 : lost === 'frame' ? 384 : g.world.hero.x)
    send(g.world, 'E', 'off')
    g.step(1 / 60, off, off)
    assert.equal(pose(g).x, 540)
    let calls = 0
    g.scope.on('camera:aim', (e) => {
      calls++
      if (e.data.subject === 'prop-actor') e.data.point.x = 438
    })
    g.step(1 / 60, off, off)
    assert.equal(pose(g).x, 438)
    assert.equal(pose(g).x, 438)
    assert.equal(calls, 1)
    g.dispose()
  }
})
test('镜头复制重连箱子和掉落物。越界、无效编号和误填字段精确报错', () => {
  const d = stage()
  d.lens.shots[0].track = freshTrack('prop-actor-prize')
  const id = addRoom(d, 'pier', 'copy')
  const room = readDraft(d).rooms.find((r) => r.id === id)
  const target = room.pieces[0].id
  assert.notEqual(target, 'prop-actor')
  assert.equal(room.lens.shots[0].track.actor, target + '-prize')
  assert.equal(room.lens.shots[1].track.actor, target)
  assert.deepEqual(lookAt({ x: 1, y: 0, dir: 'left' }, 7), { x: -6, y: 0, z: 0 })
  for (const [k, v] of [
    ['actor', '?'],
    ['lead', -193],
    ['marginX', 385],
    ['marginY', 2.5],
    ['halfLife', -1],
    ['lost', 'none'],
  ]) {
    const draft = structuredClone(d)
    draft.lens.shots[0].track[k] = v
    assert.throws(() => readDraft(draft), new RegExp('lens.shots.0.track.' + k))
  }
})

test('取景器使用真实的物件和队伍焦点。试站位不会改变存档或让物件跟着玩家走', () => {
  const d = stage(),
    g = load(d)
  const w = g.world,
    [a, b] = d.lens.shots.slice(1)
  const trial = new PreviewAim()
  row(g).select(a.id, true)
  row(g).select(b.id)
  const stand = { x: w.hero.x, y: w.hero.y }
  for (let n = 0; n <= 14; n++) {
    if (n) advanceTime(g.events, 0.05, 'world')
    const frame = trial.frame(w, stand, a, b, n * 50)
    const prediction = previewCamera(a, b, n / 14, frame.from, frame.to).pose
    for (const key of Object.keys(prediction))
      assert.ok(Math.abs(prediction[key] - pose(g)[key]) < 1e-8, key + ' / ' + n)
  }
  const save = g.save()
  const p = trial.frame(w, stand, a, b, 710)
  stand.x += 10
  assert.deepEqual(trial.frame(w, stand, a, b, 730), p)
  stand.x += 90
  const q = trial.frame(w, stand, a, b, 830)
  assert.equal(q.from.x, 540)
  assert.equal(q.goal.x, p.goal.x + 80)
  assert.ok(q.to.x > p.to.x && q.to.x < q.goal.x && q.settling)
  const r = trial.frame(w, stand, a, b, 930)
  assert.ok(Math.abs(r.to.x - p.to.x - 40) < 1e-8)
  assert.deepEqual(g.save(), save)
  g.dispose()
})

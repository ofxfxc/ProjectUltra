/** @file 不依赖绘制的表情时序、播放取消和读档。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Game } from '../src/engine/index.ts'
import { styles } from '../src/player/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { newRule } from '../src/maker/project/logic/model.ts'
import { newGesture, gestureFrame, bodyMoves, signs } from '../src/maker/project/logic/gesture.ts'
import { gestureAt, react } from '../src/maker/project/logic/acting.ts'
import { markerOwner } from '../src/maker/project/stride.ts'
import { wire } from '../src/maker/project/signals.ts'
const empty = new Set()
function step(g, n = 1) {
  for (let i = 0; i < n; i++) g.step(1 / 60, empty, empty)
}
function project(at = 40) {
  const d = fresh()
  const start = {
    ...newRule([]),
    tests: [{ type: 'always' }],
    actions: ['$hero', 'guide'].map((actor) => ({
      ...newGesture(actor),
      phase: 'enter',
      at,
      sign: actor === 'guide' ? 'heart' : 'notice',
      duration: 1000,
      cue: '交班',
    })),
  }
  const second = {
    ...newRule([start]),
    tests: [{ type: 'heard', actor: 'guide', topic: 'cue.交班', within: 100 }],
    actions: [
      { type: 'wire', phase: 'enter', write: 'toggle', channel: 'B' },
      { ...newGesture('$ally1'), phase: 'enter', sign: 'cloud', move: 'bow' },
    ],
  }
  d.logic = [start, second]
  return readDraft(d)
}
const pose = (g) =>
  styles.depth.resolve(
    g.events,
    { plane: 0, alpha: 1, y: 120 },
    { game: g, time: 0, kind: 'walker', index: 0, actor: g.world.hero },
  )
test('表情与动作独立配对，多次重画不发事件。按动作百分比发标记并从动作中途恢复', () => {
  const g = new Game(makeGame(project()))
  const hits = []
  g.events.on('animation:cue', ({ data: d }) => {
    if (d.cue === '交班') hits.push(markerOwner(d.track.id))
  })
  step(g, 16)
  const save = g.save()
  const part = pose(g)
  assert.equal(part.marks[0].id, 'notice')
  assert.ok(part.pose.dy < 0)
  for (let i = 0; i < 32; i++) assert.deepEqual(pose(g), part)
  assert.deepEqual(hits, [])
  step(g, 12)
  assert.ok(g.world.has(wire('B')))
  assert.equal(gestureAt(g.world, '$ally1').sign, 'cloud')
  assert.deepEqual(hits, ['$hero', 'guide'])
  g.restore(save)
  assert.deepEqual(pose(g), part)
  assert.ok(!g.world.has(wire('B')))
  step(g, 12)
  assert.deepEqual(hits, ['$hero', 'guide', '$hero', 'guide'])
  const after = g.save()
  g.restore(after)
  step(g, 76)
  assert.ok(g.world.has(wire('B')))
  assert.equal(hits.length, 4)
  assert.equal(gestureAt(g.world, '$hero'), undefined)
  assert.ok(!pose(g).marks)
  g.dispose()
})
test('拦截动作保持旧轨道。改写后只新轨继续，旧标记和其他人的动作各有归属', () => {
  const g = new Game(makeGame(project(100)))
  const got = []
  g.events.on('animation:cue', ({ data: d }) => got.push([markerOwner(d.track.id), d.cue]))
  step(g, 4)
  const cancel = g.events.on('animation:before', (e) => e.cancel())
  const order = { ...newGesture(), sign: 'idea', at: 0, cue: '一闪' }
  assert.equal(react(g.world, order), false)
  assert.equal(pose(g).marks[0].id, 'notice')
  cancel()
  assert.ok(react(g.world, order))
  assert.equal(pose(g).marks[0].id, 'idea')
  assert.equal(react(g.world, newGesture('stray')), false)
  assert.equal(react(g.world, newGesture('prop-missing')), false)
  step(g, 3)
  assert.deepEqual(got, [['$hero', '一闪']])
  step(g, 58)
  assert.deepEqual(got, [
    ['$hero', '一闪'],
    ['guide', '交班'],
  ])
  assert.equal(gestureAt(g.world, '$hero'), undefined)
  g.dispose()
})
test('表情和姿势每一种组合都能继承脚底偏移和已有标记。损坏的动作及无效标记无法导入', () => {
  const base = { pose: { dx: 8, dy: 7, scaleX: -1, pivotX: 20 }, marks: [{ id: 'extra' }] }
  for (const sign of signs)
    for (const move of bodyMoves) {
      const a = { ...newGesture(), strength: 200, sign, move }
      for (let n = 0; n <= 60; n++) {
        const v = gestureFrame(a, n / 60, base)
        assert.equal(v.marks[0].id, 'extra')
        assert.equal(v.pose.pivotX, 20)
        assert.ok(Object.values(v.pose).every(Number.isFinite))
        assert.equal(v.marks.length, sign === 'none' ? 1 : 2)
      }
    }
  for (const invalid of [
    { sign: '?A' },
    { duration: 20 },
    { strength: 300 },
    { move: null },
    { cue: '<script>' },
    { height: -9 },
    { at: 101 },
  ]) {
    const d = project()
    Object.assign(d.logic[0].actions[0], invalid)
    assert.throws(() => readDraft(d))
  }
})

/** @file 用逐帧序列反算不同筛选方式，避免把初值、未到达的帧或相邻路线混在一起。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { fields } from '../tools/tour/plan.ts'
import { timeline } from '../tools/tour/timeline/build.mjs'
import { track, intervalTable } from '../tools/tour/timeline/trace.ts'
import { select } from '../tools/tour/timeline/select.ts'

const state = {
  ...Object.fromEntries(fields.map((k) => [k, ''])),
  stage: 'title',
  room: 'start',
  paused: 'false',
}
const summary = { id: '01', frames: 8, status: 'failed', shots: [], title: '=1+2', movie: false }
const log = {
  html: 'f'.repeat(64),
  frame: 8,
  changes: [
    { frame: 0, state },
    { frame: 1, state: { ...state, stage: 'map' } },
    { frame: 3, state: { ...state, stage: 'map', room: 'pier' } },
    { frame: 4, state: { ...state, stage: 'map', room: 'pier', paused: 'true' } },
    { frame: 6, state: { ...state, stage: 'map', room: 'pier' } },
    { frame: 7, state: { ...state, stage: 'wave', room: 'pier' } },
    { frame: 8, state: { ...state, stage: 'wave', room: '@harbor' } },
  ],
}
const first = track(0, summary, log)
const second = track(8, { ...summary, id: '02', status: 'observed' }, log)
const tracks = [first, second]

test('只统计实际渲染帧。首帧覆盖开机状态，结束帧和空记录不越界', () => {
  assert.deepEqual(
    first.intervals.map((r) => [r.from, r.to]),
    [
      [1, 2],
      [3, 3],
      [4, 5],
      [6, 6],
      [7, 7],
      [8, 8],
    ],
  )
  const empty = track(8, { ...summary, frames: 0 }, { frame: 0, changes: [{ frame: 0, state }] })
  assert.deepEqual(empty.intervals, [])
  assert.equal(select([empty], 'stage', {}).total, 0)
  const late = track(0, summary, { frame: 8, changes: [log.changes[0], log.changes.at(-1)] })
  assert.deepEqual(
    late.intervals.map((r) => [r.state.stage, r.from, r.to]),
    [
      ['title', 1, 7],
      ['wave', 8, 8],
    ],
  )
})
test('按当前标记连接相邻区间。暂停造成的间隙和路线边界都应保留', () => {
  const a = select(tracks, 'stage', { paused: new Set(['false']) })
  assert.deepEqual(
    [...a.values],
    [
      ['map', 8],
      ['wave', 4],
    ],
  )
  assert.equal(a.total, 12)
  assert.deepEqual(
    a.periods.map((x) => [x.track.id, x.from, x.to]),
    [
      ['01', 1, 3],
      ['01', 6, 6],
      ['01', 7, 8],
      ['02', 1, 3],
      ['02', 6, 6],
      ['02', 7, 8],
    ],
  )
  assert.equal(select(tracks, 'language', {}).periods.length, 2)
  const b = select(tracks, 'room', { stage: new Set(['map', 'wave']), room: new Set(['pier', 'other']) })
  assert.equal(b.total, 10)
  assert.deepEqual(
    [...b.values],
    [
      ['start', 4],
      ['pier', 10],
      ['@harbor', 2],
      ['other', 0],
    ],
  )
  assert.equal(select(tracks, 'room', { room: new Set(['other']) }).total, 0)
  assert.equal(select(tracks, 'room', { room: new Set() }).total, 16)
})
test('按多列筛选的每一帧均对应独立展开的结果，保留空值与未设置的差别', () => {
  const all = tracks.flatMap((r) =>
    Array.from({ length: 8 }, (_, idx) => ({
      id: r.id,
      frame: idx + 1,
      state: log.changes.findLast((e) => e.frame <= idx + 1).state,
    })),
  )
  for (const axis of fields)
    for (const stage of [[], ['map'], ['wave'], ['map', 'wave']])
      for (const pause of [[], ['false'], ['true']])
        for (const room of [[], ['pier'], ['@harbor', 'start'], ['']]) {
          const result = select(tracks, axis, {
            stage: new Set(stage),
            paused: new Set(pause),
            room: new Set(room),
          })
          const choose = (a, s) => !a.length || a.includes(s)
          const expected = all
            .filter(
              ({ state: s }) =>
                choose(stage, s.stage) && choose(pause, s.paused) && choose(room, s.room),
            )
            .map(({ id, frame, state }) => [id, frame, state[axis]])
          const actual = result.periods.flatMap((x) =>
            Array.from({ length: x.to - x.from + 1 }, (_, i) => [x.track.id, x.from + i, x.value]),
          )
          assert.deepEqual(actual, expected)
          assert.equal(result.total, expected.length)
        }
})
test('生成顺序时间码和安全表格文本，报告不包含游戏输入、存档或外部程序', async () => {
  const csv = intervalTable(tracks)
  assert.ok(csv.includes("'=1+2") && csv.includes("'@harbor"))
  assert.ok(csv.includes('"02","observed","\'=1+2","1","2","2","00:00:00","00:00:08"'))
  const tape = timeline(log.html)
  tape.append({ ...summary, title: '</script><img src=bad>' }, { ...log, extra: 'for-test-only' })
  assert.throws(() => tape.append(summary, { ...log, html: 'b'.repeat(64) }), /摘要/)
  const out = new Map()
  await tape.write((name, s) => out.set(name, s))
  assert.equal(out.size, 2)
  const page = out.get('timeline.html')
  assert.ok(page.includes('MIT License'))
  assert.ok(!page.includes('for-test-only') && !page.includes('<img src=bad>'))
  assert.equal(out.get('timeline.csv').split('\r\n').length, 8)
})
test('帧号非法或顺序有误时中止，避免生成误导性总数', () => {
  for (const frame of [-1, 0, 3, 4.3, 9, NaN])
    assert.throws(
      () => track(0, summary, { ...log, changes: [...log.changes.slice(0, 3), { frame, state }] }),
      /序号/,
    )
  assert.throws(() => track(0, summary, { ...log, frame: 0 }), /不一致/)
  assert.throws(() => track(0, summary, { ...log, changes: [] }), /不一致/)
  assert.throws(() => track(0, { ...summary, id: '../' }, log), /不一致/)
})

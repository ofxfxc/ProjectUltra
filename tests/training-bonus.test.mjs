/** @file 便携路线先复核作者，再用本地实际队伍计分。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { WaveRun } from '../src/engine/index.ts'
import { reviewWave } from '../src/author/index.ts'
import { further } from '../src/maker/examples/rail/index.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { trainingBonus } from '../src/maker/practice-team.ts'
import { inspectTake, recordingFile, routeFile, Takes } from '../src/maker/recording.ts'

function first() {
  const d = further()
  const run = new WaveRun(makeGame(d), 'dusk', 0)
  try {
    while (!run.done) run.step(new Set(run.frames < 9 ? ['up'] : []))
    const take = inspectTake(d, 0, run.tape())
    assert.equal(take.status, 'clear')
    return { d, take, share: JSON.parse(routeFile(d.waves[0], take)) }
  } finally {
    run.dispose()
  }
}

test('五次擦弹的车站路线重算为四次，成绩和逐帧接触来自本地。变更队伍会隐藏旧录像', () => {
  const { d, take, share } = first()
  assert.deepEqual(share.bonus, [0.1, 0.15, 0])
  assert.doesNotMatch(JSON.stringify(share), /铃羽|微光|crew|spells|member/)
  const store = new Takes()
  store.keep(take)
  d.crew.members[2].name.en = 'New name'
  assert.equal(store.get(d, 0), take)
  d.crew.members[0].reach = 0
  d.crew.members[2].tp = 0
  assert.equal(store.get(d, 0), undefined)
  const copy = inspectTake(d, 0, share)
  assert.equal(copy.status, 'clear')
  assert.deepEqual(copy.original, { grazes: 5, hits: 0, tp: 13, frames: take.tape.frames })
  assert.equal(copy.tape.result.grazes, 4)
  assert.equal(copy.cues.filter((c) => c.kind === 'graze').length, 4)
  assert.ok(copy.tape.frames > share.frames)
  assert.deepEqual(copy.bonus, [0, 0, 0])
  const check = reviewWave(makeGame(d), JSON.parse(recordingFile(copy)))
  assert.ok(check.complete && check.verified)
  assert.equal(inspectTake(d, 0, JSON.parse(recordingFile(take))), 'record.drift')
  store.keep(copy)
  assert.equal(store.get(d, 0), copy)
  const again = JSON.parse(routeFile(d.waves[0], copy))
  delete again.bonus
  assert.equal(inspectTake(d, 0, again).status, 'clear')
  d.crew.members[0].reach = 10
  d.crew.members[2].tp = 15
  assert.equal(store.get(d, 0), take)
  const back = inspectTake(d, 0, again)
  assert.equal(back.tape.result.grazes, 5)
  assert.equal(back.tape.frames, share.frames)
  assert.deepEqual(back.tape.runs, take.tape.runs)
})

test('来源加成只允许三个受限数，原记录错误也不能转成新的有效记录', () => {
  const { d, share } = first()
  d.crew.members[0].time = 10
  for (const bonus of [
    null,
    [],
    [-1, 2, 3],
    [0, Infinity, 0],
    ['0', 0, 0],
    { reach: 0 },
    [0, 0, 0, 0],
  ]) {
    assert.equal(inspectTake(d, 0, { ...share, bonus }), 'record.invalid')
  }
  for (const change of [
    { bonus: [0, 0, 0] },
    { result: { ...share.result, hits: 1 } },
    { frames: share.frames + 1 },
  ]) {
    assert.ok(['record.drift', 'record.invalid'].includes(inspectTake(d, 0, { ...share, ...change })))
  }
  d.crew.members[0].tp = 200
  d.crew.members[1].tp = 200
  d.crew.members[2].tp = -100
  assert.deepEqual(trainingBonus(d), [0.1, 2, 0.1])
  d.crew.count = 1
  d.crew.members[0].tp = -100
  assert.deepEqual(trainingBonus(d), [0.1, -1, 0.1])
})

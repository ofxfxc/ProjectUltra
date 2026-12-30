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

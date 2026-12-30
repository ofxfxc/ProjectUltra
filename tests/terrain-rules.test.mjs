/** @file 确认条件叠加、单批改格、事务拦截和绑定寿命。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { World, EventScope, bindTiles } from '../src/engine/index.ts'

function world() {
  const pier = {
    id: 'pier',
    spawn: { x: 2, y: 90 },
    tiles: [
      {
        id: 'floor',
        tileWidth: 20,
        tileHeight: 20,
        cols: 4,
        rows: 1,
        data: [1, 2, 3, 4],
        solid: [2, 3, 9],
      },
      { id: 'mark', tileWidth: 20, tileHeight: 20, cols: 4, rows: 1 },
    ],
  }
  return new World([pier, { id: 'stop', spawn: { x: 32, y: 42 } }])
}
const cell = (col, value, layer = 'floor') => ({ layer, col, row: 0, value })
const read = (w) => [0, 1, 2, 3].map((i) => w.tiles.get('floor', i, 0))
const rules = [
  { requires: 'lift', edits: [cell(1, 0), cell(2, 0), cell(2, 5, 'mark')] },
  { when: { variable: 'wind', min: 2 }, edits: [cell(2, 9), cell(2, 8, 'mark')] },
  { requires: 'dry', edits: [cell(2, undefined)] },
]

test('多层按顺序覆盖、条件退出恢复下层，最终撤回到原图，不写多余快照', () => {
  const w = world()
  const log = []
  const before = w.scene.size
  w.scene.on('tile:change', ({ data }) => log.push(data.changes.map((c) => c.value)))
  const binding = bindTiles(w.scene, w, rules)
  assert.deepEqual(w.room.solids, [{ x: 20, y: 0, w: 40, h: 20 }])
  w.record({ set: 'lift' })
  assert.deepEqual(read(w), [1, 0, 0, 4])
  assert.deepEqual(w.room.solids, [])
  w.record({ set: 'unrelated' })
  assert.deepEqual(log, [[0, 0, 5]])
  w.record({ add: { wind: 2 } })
  assert.equal(w.tiles.get('mark', 2, 0), 8)
  assert.deepEqual(read(w), [1, 0, 9, 4])
  w.record({ set: 'dry' })
  assert.deepEqual(read(w), [1, 0, 3, 4])
  w.record({ clear: 'dry', add: { wind: -1 } })
  assert.deepEqual(read(w), [1, 0, 0, 4])
  w.record({ clear: 'lift' })
  assert.deepEqual(log, [[0, 0, 5], [9, 8], [3], [0, 5], [2, 3, 0]])
  assert.equal(w.save().tiles, undefined)
  binding.dispose()
  binding.dispose()
  assert.equal(w.scene.size, before + 1)
  assert.ok(binding.disposed)
  w.record({ set: 'lift' })
  assert.deepEqual(read(w), [1, 2, 3, 4])
})

test('拦截时保留未提交的整批目标，手动刷新只重试一次，强制刷新可覆盖外部手改', () => {
  const w = world()
  const binding = bindTiles(w.scene, w, rules)
  let cancelled = 0
  const release = w.scene.on('tile:before', (e) => {
    cancelled++
    e.cancel()
  })
  w.record({ set: 'lift' })
  assert.deepEqual(read(w), [1, 2, 3, 4])
  assert.equal(w.tiles.get('mark', 2, 0), 0)
  assert.equal(cancelled, 1)
  assert.ok(binding.pending)
  release()
  binding.refresh()
  assert.equal(binding.pending, false)
  assert.deepEqual(read(w), [1, 0, 0, 4])
  w.tiles.paint([cell(1, 7)])
  w.record({ add: { wind: 2 } })
  assert.deepEqual(read(w), [1, 7, 9, 4])
  binding.refresh()
  assert.deepEqual(read(w), [1, 7, 9, 4])
  binding.refresh(true)
  assert.deepEqual(read(w), [1, 0, 9, 4])
})

test('脚本可换触发来源，恢复存档和离场各自清理，旧控制器不能修改新板', () => {
  const w = world()
  const context = new EventScope(w.events, 'fixture')
  const controller = bindTiles(context, w, rules, { on: ['user:night'] })
  w.record({ set: 'lift' })
  assert.deepEqual(read(w), [1, 2, 3, 4])
  w.events.emit('user:night', null)
  assert.deepEqual(read(w), [1, 0, 0, 4])
  const saved = JSON.parse(JSON.stringify(w.save()))
  assert.ok(w.restore(saved))
  assert.ok(controller.disposed)
  assert.equal(context.size, 0)
  w.record({ clear: 'lift' })
  controller.refresh(true)
  assert.deepEqual(read(w), [1, 0, 0, 4])
  const rebound = bindTiles(context, w, rules)
  assert.deepEqual(read(w), [1, 2, 3, 4])
  assert.ok(w.travel('stop'))
  assert.ok(rebound.disposed)
  assert.equal(context.size, 0)
  assert.ok(w.travel('pier'))
  const last = bindTiles(context, w, rules)
  context.dispose()
  assert.ok(last.disposed)
})

test('改格后又改变条件时，第二批等待第一批提交，校验失败不挂接事件', () => {
  const w = world()
  const count = w.scene.size
  assert.throws(() => bindTiles(w.scene, w, [{ edits: [cell(-1, 0)] }]), /无效图块/)
  assert.equal(w.scene.size, count)
  let n = 0
  w.scene.on('tile:change', () => {
    if (++n === 1) w.record({ add: { wind: 2 } })
  })
  const control = bindTiles(w.scene, w, rules)
  w.record({ set: 'lift' })
  assert.equal(n, 2)
  assert.equal(control.pending, false)
  assert.deepEqual(read(w), [1, 0, 9, 4])
  assert.deepEqual(w.events.diagnostics.issues, [])
})

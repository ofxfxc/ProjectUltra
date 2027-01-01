/** @file 导出的存档可在另一个宿主读入，导入过程不写槽位或修改偏好。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, writeSaveFile, readSaveFile, saveFileLimit } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
function play(t, p = project) {
  const game = new Game(p)
  t.after(() => game.dispose())
  return game
}
test('断开存储也能备份当前进度。导入第二台设备，直至手动保存都不写档', (t) => {
  const a = play(t),
    b = play(t)
  a.world.record({ set: 'ferry' })
  const doc = writeSaveFile(a)
  assert.equal(doc.state, 'ready')
  assert.deepEqual(JSON.parse(doc.json), JSON.parse(JSON.stringify(a.save())))
  const disk = []
  b.checkpoints.connect({ slots: 3, read: (n) => disk[n] ?? null, write: (n, v) => (disk[n] = v) })
  assert.deepEqual(writeSaveFile(b, 1), { state: 'unavailable' })
  const next = readSaveFile(b, '\uFEFF' + doc.json)
  assert.equal(next.state, 'ready')
  assert.deepEqual(
    next.info.hp,
    a.party.map((h) => h.hp),
  )
  assert.throws(() => next.info.hp[0]++, TypeError)
  assert.equal(b.world.has('ferry'), false)
  assert.equal(next.load({ game: a, restore: () => true }), 'stale')
  assert.equal(next.load(), 'loaded')
  assert.equal(next.load(), 'stale')
  assert.equal(b.world.has('ferry'), true)
  assert.deepEqual(disk, [])
  assert.equal(b.checkpoints.save('dock', 1), 'saved')
  b.world.record({ set: 'flight' })
  const old = writeSaveFile(b, 1)
  assert.equal(old.json, disk[1])
  assert.ok(!old.json.includes('flight') && writeSaveFile(b).json.includes('flight'))
})
test('预览不执行迁移。确认时可取消，嵌套请求失败，不向事件观察者提供存档体', (t) => {
  let calls = 0
  const v = play(t),
    g = play(t, {
      ...project,
      migrations: [
        ...(project.migrations ?? []),
        (s) => {
          calls++
          s.world.flags.push('newRule')
        },
      ],
    })
  const file = readSaveFile(g, writeSaveFile(v).json)
  assert.equal(file.state, 'ready')
  assert.equal(calls, 0)
  const trace = []
  const off = g.scope.on('checkpoint:transfer', (e) => {
    trace.push([e.target, Object.keys(e.data).sort(), file.load(), writeSaveFile(g).state])
    e.cancel()
  })
  assert.equal(file.load(), 'cancelled')
  assert.equal(writeSaveFile(g).state, 'cancelled')
  assert.deepEqual(trace, [
    ['import', ['action', 'game'], 'busy', 'busy'],
    ['export', ['action', 'game', 'slot'], 'busy', 'busy'],
  ])
  assert.equal(calls, 0)
  off()
  let restores = 0
  assert.equal(
    file.load({
      game: g,
      restore: (s) => {
        restores++
        return g.restore(s)
      },
    }),
    'loaded',
  )
  assert.equal(restores, 1)
  assert.equal(calls, 1)
  assert.ok(g.world.has('newRule'))
})
test('拒绝其他作品、未来修订和超大文件，换场或销毁后丢弃预览', (t) => {
  const g = play(t)
  const state = g.save()
  const check = (x) => readSaveFile(g, JSON.stringify({ ...state, ...x }))
  for (const [bad, want] of [
    [{ project: 'other' }, 'project'],
    [{ version: 2 }, 'version'],
    [{ revision: null }, 'invalid'],
    [{ revision: state.revision + 1 }, 'version'],
    [{ hp: ['4'] }, 'invalid'],
    [{ campaign: { gold: { toString: '5' } } }, 'invalid'],
  ])
    assert.equal(check(bad).state, want)
  for (const text of ['{', 'null', '[]', '', {}, null])
    assert.equal(readSaveFile(g, text).state, 'invalid')
  assert.equal(readSaveFile(g, '星'.repeat(Math.ceil(saveFileLimit / 3))).state, 'size')
  const corrupt = check({ hp: [-1] })
  assert.equal(corrupt.state, 'ready')
  assert.equal(corrupt.load(), 'invalid')
  assert.deepEqual(g.save(), state)
  const before = check({})
  assert.ok(g.restore(state))
  assert.equal(before.load(), 'stale')
  const other = check({})
  g.dispose()
  assert.equal(other.load(), 'stale')
  assert.equal(writeSaveFile(g).state, 'stale')
})

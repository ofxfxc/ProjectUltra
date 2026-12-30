/** @file 时间轴的编辑操作只产生独立、合法的剧本快照。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Arena } from '../src/engine/index.ts'
import { preset } from '../src/maker/defaults.ts'
import { ChartBook, earliest, visibleSpan, snap } from '../src/maker/editor/chart/book.ts'
import { cause, sketch, sketches } from '../src/maker/editor/chart/sketch.ts'
import { scoreWave } from '../src/maker/project/wave.ts'
import { budget, readChart } from '../src/chart/read.ts'

test('次序与触发来源使用不同身份。不能删除仍有子轨的发射器', () => {
  const b = new ChartBook()
  b.add('fire', 300)
  const root = b.row.id
  b.add('fire', 50, cause(root))
  const child = b.row.id
  b.add('mark', 0, cause(child))
  assert.equal(earliest(b.chart.cues, b.row), 1390)
  b.select(0)
  assert.equal(b.used[0].id, child)
  assert.equal(b.remove(), false)
  assert.equal(b.error, 'dependent')
  assert.deepEqual(b.parents, [])
  assert.equal(b.listen(cause(child)), false)
  assert.equal(b.error, 'cycle')
  assert.equal(b.move(1), true)
  assert.equal(b.row.id, root)
  assert.deepEqual(
    b.chart.cues.map((c) => c.when?.from),
    [root, undefined, child],
  )
  b.select(0)
  assert.equal(b.listen(), true)
  b.select(1)
  assert.equal(b.remove(), true)
  assert.equal(b.undo(), true)
  assert.equal(b.row.id, root)
  assert.equal(b.undo(true), true)
  assert.equal(b.chart.cues.length, 2)
})

test('拖动合并一次撤销，超出预算不产生坏快照，重复进入可直接定位指定轨道', () => {
  const data = sketch('bloom')
  const b = new ChartBook(data, data.cues[1].id)
  assert.equal(b.index, 1)
  assert.equal(
    b.update((c) => {
      c.count = 8
    }, 'count'),
    true,
  )
  assert.equal(
    b.update((c) => {
      c.count = 16
    }, 'count'),
    true,
  )
  assert.equal(
    b.update((c) => {
      c.repeat = 128
    }),
    false,
  )
  assert.equal(b.error, 'projectiles')
  assert.equal(b.row.count, 16)
  assert.equal(data.cues[1].count, 10)
  b.undo()
  assert.equal(b.row.count, 10)
  assert.equal(b.canUndo, false)
  b.add('copy', 0)
  assert.notEqual(b.chart.cues[1].id, b.row.id)
  assert.equal(b.row.when.from, b.chart.cues[0].id)
  assert.equal(b.canRedo, false)
  assert.equal(snap(353, 125, 999), 375)
  assert.equal(snap(949, 500, 942), 942)
  assert.equal(snap(1000, 300.5, 2000), 902)
})
for (const name of sketches)
  test('全部小谱可无脚本导入并在真实物理场播放 · ' + name, () => {
    const m = sketch(name)
    assert.deepEqual(readChart(JSON.parse(JSON.stringify(m))), m)
    assert.ok(budget(m.cues).shots <= 2048)
    for (const c of m.cues) assert.ok(visibleSpan(c) >= 0)
    const arena = new Arena(scoreWave({ ...preset('free'), chart: m })(0))
    const trace = []
    arena.scope.on('user:pier.cued', (e) => trace.push(e.target))
    arena.update(7, new Set())
    assert.equal(arena.remaining, 0)
    assert.ok(arena.emitted >= 4)
    for (const c of m.cues) assert.ok(trace.includes(c.id), c.id)
    assert.equal(arena.scope.diagnostics.issues.length, 0)
  })

test('整波替换的预演、撤销和重做一并切换初始能力。仅改时间轴时保留它', () => {
  const original = preset('guard'),
    b = new ChartBook(undefined, undefined, original)
  const imported = preset('dash')
  const plain = b.chart
  assert.ok(b.replace(plain, 0, imported))
  assert.deepEqual(b.backing, imported)
  assert.notEqual(b.backing.columns, imported.columns)
  assert.equal(b.replace(plain, 0, imported), false)
  assert.ok(b.undo())
  assert.deepEqual(b.backing, original)
  assert.ok(b.undo(true))
  assert.ok(b.add('fire', 123))
  assert.ok(b.select(0))
  assert.deepEqual(b.backing, imported)
  const edited = b.chart
  assert.equal(b.replace(plain, 0, { ...original, beat: 0 }), false)
  assert.equal(b.chart, edited)
  assert.deepEqual(b.backing, imported)
  assert.ok(b.replace(plain))
  assert.deepEqual(b.backing, imported)
  assert.ok(b.undo())
  assert.deepEqual(b.chart, edited)
})

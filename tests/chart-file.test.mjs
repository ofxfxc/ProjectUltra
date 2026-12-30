/** @file 使用公开入口交换弹幕。组合时只平移绝对时刻，子轨跟随来源。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createChart,
  newCue,
  shareChart,
  readChartFile,
  mergeCharts,
  readChart,
} from '../src/chart/index.ts'
import { glints } from '../src/maker/art/market/glints.ts'
import { notation } from '../src/maker/recording.ts'
import { preset } from '../src/maker/defaults.ts'
import { binding } from '../src/maker/editor/chart/palette.ts'

function source(id) {
  return { id, name: id, asset: glints() }
}
function burst() {
  const a = createChart(1500)
  a.credit = '桐 / MIT'
  a.grid = false
  const f = newCue('fire', [], 100)
  f.image = binding(source('lamps'))
  const m = newCue('mark', [f], 150)
  m.when = { from: f.id, on: 'age', age: 500, limit: 1, consume: false }
  a.cues = [m, f]
  return a
}
const book = { format: 'ultra.art/1', sources: [source('lamps'), source('extra')], bindings: {} }

test('文件可独立校验。仅携带使用中的图集和署名，不改变按键文件索引', () => {
  const row = burst()
  const file = shareChart(row, book)
  const info = readChartFile(JSON.parse(JSON.stringify(file)))
  assert.deepEqual(info, file)
  assert.deepEqual(
    file.sources.map((s) => s.id),
    ['lamps'],
  )
  assert.match(info.sources[0].asset.credit, /MIT/)
  assert.equal(info.chart.credit, row.credit)
  assert.equal(
    notation({ ...preset('free'), chart: row }),
    notation({ ...preset('free'), chart: { ...row, credit: '新版' } }),
  )
  row.cues[1].image.clip = 'deleted'
  assert.notEqual(info.chart.cues[1].image.clip, 'deleted')
  assert.throws(() => shareChart(row, book), /image/)
  assert.throws(() => shareChart(burst()), /image/)
  assert.throws(() => readChartFile({ ...file, sources: book.sources }), /sources/)
  assert.throws(() => readChartFile({ ...file, format: 'ultra.chart/2' }), /format/)
  assert.throws(() => readChart({ ...burst(), credit: 'a'.repeat(1025) }), /credit/)
  assert.deepEqual(readChartFile(shareChart(createChart())).sources, [])
})
test('组合时跨文件同名不会让反应轨连到旧的同名母弹，后面未重名的轨道保留原编号', () => {
  const a = burst(),
    b = burst()
  const note = newCue('mark', b.cues, 1200)
  b.cues.push(note)
  b.credit = '圆 / CC0'
  b.grid = true
  const c = mergeCharts(a, b, 1240)
  assert.deepEqual(
    c.cues.map((r) => r.id),
    ['cue-2', 'cue-1', 'cue-4', 'cue-5', 'cue-3'],
  )
  assert.equal(c.duration, 2740)
  assert.equal(c.grid, false)
  assert.equal(c.cues[2].when.from, 'cue-5')
  assert.equal(c.cues[2].at, 150)
  assert.equal(c.cues[3].at, 1340)
  assert.equal(c.cues[4].at, 2440)
  assert.equal(c.credit, a.credit + '\n' + b.credit)
  assert.equal(mergeCharts(a, a).credit, a.credit)
  assert.deepEqual(a, burst())
  assert.equal(b.cues[0].when.from, 'cue-1')
})
test('导入或合并失败不改动目标，重验动作总数、发射预算与总时长', () => {
  const a = burst()
  assert.throws(() => mergeCharts(a, a, -1), /at/)
  assert.throws(() => mergeCharts(a, a, 59000), /duration/)
  const rich = burst()
  rich.cues[1].count = 64
  rich.cues[1].repeat = 26
  assert.throws(() => mergeCharts(rich, rich), /projectiles/)
  const many = createChart()
  for (let i = 0; i < 25; i++) many.cues.push(newCue('mark', many.cues))
  assert.throws(() => mergeCharts(many, many), /cues/)
  assert.deepEqual(a, burst())
})

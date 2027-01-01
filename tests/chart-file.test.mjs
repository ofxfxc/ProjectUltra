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

test('导入先重映射图集再合谱。复用相同像素，不覆盖不同署名，超限时连临时画册也不会增加', async () => {
  const { fresh } = await import('../src/maker/defaults.ts')
  const { Palette } = await import('../src/maker/editor/chart/palette.ts')
  const { reviseSprite } = await import('../src/author/index.ts')
  const d = fresh()
  const old = reviseSprite(glints(), { credit: '另一位作者' })
  d.art = { format: 'ultra.art/1', bindings: {}, sources: [{ id: 'lamps', name: 'old', asset: old }] }
  const pal = new Palette(d)
  const a = burst()
  a.cues[0].send = { channel: 'B', write: 'on' }
  const file = shareChart(a, book)
  assert.throws(() => pal.receive(file, true, { base: a, at: 60000 }), /duration/)
  assert.equal(pal.all.length, 1)
  const next = pal.receive(file)
  assert.ok(!next.cues[0].send)
  const id = next.cues[1].image.source
  assert.notEqual(id, 'lamps')
  assert.equal(pal.all.length, 2)
  assert.equal(pal.all[0].asset.credit, '另一位作者')
  const combined = pal.receive(file, true, { base: next, at: 340 })
  assert.equal(pal.all.length, 2)
  assert.equal(combined.cues[3].image.source, id)
  assert.equal(combined.cues[2].send.channel, 'B')
  assert.equal(combined.cues[2].when.from, combined.cues[3].id)
  assert.equal(d.art.sources.length, 1)
  pal.commit(d, combined)
  assert.equal(d.art.sources.length, 2)
})

test('可选的整波文件带初始能力与八拍格。旧文件默认只含轨道，附加数据逐字段检查', () => {
  const chart = createChart()
  const base = preset('guard')
  const score = { ...structuredClone(base), chart, secret: 'private' }
  const clip = shareChart(chart),
    file = shareChart(chart, undefined, score)
  assert.equal('backing' in clip, false)
  assert.deepEqual(file.backing, base)
  score.columns[0] = '........'
  assert.notEqual(file.backing.columns[0], score.columns[0])
  const saved = readChartFile(JSON.parse(JSON.stringify(file)))
  assert.deepEqual(saved, file)
  assert.equal(saved.backing.mode, 'guard')
  assert.equal(JSON.stringify(file).includes('private'), false)
  for (const [key, value] of [
    ['mode', 'fly'],
    ['speed', 99999],
    ['damage', NaN],
    ['beat', 1],
    ['tilt', 22],
    ['columns', new Array(8)],
    ['columns', ['00000000', ...base.columns.slice(1)]],
  ]) {
    assert.throws(
      () => readChartFile({ ...file, backing: { ...base, [key]: value } }),
      new RegExp(key === 'columns' ? 'column' : key),
    )
  }
})

test('多语波名随整波文件分享。单独轨道与录像物理签名不包含标题，拒绝错向和坏编码', () => {
  const base = preset('free')
  const score = {
    ...base,
    names: { 'zh-CN': '儿时的桥', en: 'A bridge', ja: 'きみの橋', 'pt-BR': 'A ponte' },
  }
  const chart = createChart()
  const file = readChartFile(shareChart(chart, undefined, score))
  assert.deepEqual(file.backing.names, score.names)
  assert.equal(notation(score), notation(base))
  assert.ok(!('backing' in shareChart(chart)))
  assert.notEqual(file.backing.names, score.names)
  for (const names of [
    { en: 'bad\u202e' },
    { en: '\udcec' },
    { en: 124 },
    { '../p': 'str' },
    [],
    { ja: 'b'.repeat(49) },
  ])
    assert.throws(() => shareChart(chart, undefined, { ...score, names }))
})

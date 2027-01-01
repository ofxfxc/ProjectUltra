/** @file 多轮路线统计和命令行导出。输入只用合成微秒样本，避免机器快慢影响断言。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { spread, study } from '../tools/tour/study/analyze.ts'
import { collect, writeStudy } from '../tools/tour/study/build.mjs'
import { results } from '../tools/tour/study/outputs.ts'

const sha = (s) => createHash('sha256').update(String(s)).digest('hex')
const scenes = ['map', 'dialogue', 'map', 'settle'].map((stage, i) => ({
  from: [1, 3, 4, 6][i],
  stage,
  state: 'map',
  room: 'garden',
}))
const fixture = (change = {}) => ({
  format: 'ultra.timings/1',
  html: sha('A'),
  browser: '156.1',
  title: '跨桥',
  trace: sha('path'),
  locale: 'zh-CN',
  sampleUs: [16666, 16667, 25000, 25001, 30000, 30000],
  cadence: { gapUs: [0, 30001, 25000, 25001, 1, 16666], boundaries: [1, 3, 5] },
  shots: [{ frame: 3, sha256: sha('one') }],
  marks: [
    { from: 1, step: 1, keys: 'Z' },
    { from: 4, step: 2, keys: '↑' },
  ],
  scenes,
  summary: { count: 0, p95Us: 0 },
  ...change,
})
function one(before, after = before) {
  const set = study()
  set.add('before', before, sha(1))
  set.add('after', after, sha(2))
  return set.finish()
}

test('recompute nearest ranks from the samples, count strict limits and keep the first largest frame', () => {
  const sample = one(fixture()).routes[0].before[0]
  assert.deepEqual(sample.measures.callback, {
    count: 6,
    p50: 25000,
    p95: 30000,
    p99: 30000,
    max: 30000,
    peak: 5,
    long: 3,
    over: 5,
    total: 143334,
  })
  const { all, inside, cross } = sample.measures
  assert.deepEqual([all.count, all.long, all.max, all.peak, all.total], [5, 2, 30001, 2, 96669])
  assert.deepEqual([inside.count, inside.long, inside.total], [3, 2, 71668])
  assert.deepEqual(
    [cross.count, cross.long, cross.total, cross.max, cross.peak],
    [2, 0, 25001, 25000, 3],
  )
  const [map, talk, end] = sample.stages
  assert.deepEqual(
    [map.stage, map.measures.callback.count, map.measures.cross.count, map.measures.all.count],
    ['map', 4, 2, 4],
  )
  assert.deepEqual(
    [talk.stage, talk.measures.callback.peak, talk.measures.all.peak, talk.measures.inside.total],
    ['dialogue', 3, 4, 25001],
  )
  assert.equal(talk.measures.cross, undefined)
  assert.deepEqual(Object.keys(end.measures), ['callback'])
})

test('short and accelerated routes have no fictitious intervals', () => {
  const a = fixture({
    sampleUs: [0],
    cadence: { gapUs: [0], boundaries: [1] },
    scenes: scenes.slice(0, 1),
    marks: [{ from: 1, keys: 'A' }],
    shots: [],
  })
  const out = one(a)
  assert.deepEqual(Object.keys(out.routes[0].before[0].measures), ['callback'])
  assert.equal(out.routes[0].before[0].measures.callback.peak, 1)
  assert.equal(out.routes[0].shots, 0)
  assert.equal(out.paced, true)
  assert.equal(one(fixture({ cadence: undefined })).paced, false)
  const same = one(fixture({ cadence: { gapUs: Array(6).fill(0), boundaries: [1] } }))
  assert.doesNotMatch(results(same), /NaN|Infinity/)
  assert.equal(same.routes[0].before[0].measures.all.count, 5)
  assert.equal(same.routes[0].before[0].measures.cross, undefined)
})

test('median across runs retains half microseconds and leaves collection order intact', () => {
  const ns = [10, 1, 5, 4]
  assert.deepEqual(spread(ns), { min: 1, median: 4.5, max: 10 })
  assert.deepEqual(ns, [10, 1, 5, 4])
  assert.deepEqual(spread([90, 1, 50]), { min: 1, median: 50, max: 90 })
  assert.deepEqual(spread([0]), { min: 0, median: 0, max: 0 })
  assert.equal(spread([]), undefined)
})

test('pair by trace even with duplicate titles, reorder candidates and omit supplementary replay images', () => {
  const set = study()
  const x = fixture()
  const y = fixture({ trace: sha('alt') })
  const changed = [
    { frame: 4, sha256: sha('replay'), replay: true },
    { frame: 3, sha256: sha('other') },
  ]
  set.add('before', x, sha(1))
  set.add('before', y, sha(2))
  set.add('before', { ...x, shots: changed }, sha(3))
  set.add('after', { ...y, title: 'updated', html: sha('B') }, sha(4))
  set.add('after', { ...x, html: sha('B'), shots: changed }, sha(5))
  set.add('after', { ...x, html: sha('B') }, sha(6))
  const { before, after, routes } = set.finish()
  assert.equal(before, x.html)
  assert.equal(after, sha('B'))
  assert.equal(routes[0].shots, 1)
  assert.deepEqual(
    routes[0].before.map((r) => r.changed),
    [0, 1],
  )
  assert.deepEqual(
    routes[0].after.map((r) => r.changed),
    [1, 0],
  )
  assert.equal(routes[1].after[0].source, sha(4))
})

test('incomplete, mismatched, duplicated and broken records fail before a result is written', () => {
  const set = study()
  assert.throws(() => set.finish(), /没有基准/)
  const base = fixture()
  set.add('before', base, sha(1))
  assert.throws(() => set.add('before', base, sha(1)), /重复/)
  assert.throws(() => set.add('before', fixture({ html: sha('B') }), sha(2)), /玩家页/)
  assert.throws(() => set.finish(), /次数/)
  for (const patch of [
    { title: '' },
    { html: 'unknown' },
    { format: 'ultra.study/1' },
    { browser: '157' },
    { locale: 'ja' },
    { error: 'timeout' },
    { diverged: true },
    { sampleUs: [-1] },
    { sampleUs: [1.5] },
    { sampleUs: [] },
    { cadence: undefined },
    { cadence: { ...base.cadence, boundaries: [1, 4] } },
    { cadence: { ...base.cadence, gapUs: [0, 1, 2] } },
    { cadence: { ...base.cadence, boundaries: [2] } },
    { sampleUs: [Number.MAX_SAFE_INTEGER, 2, 0, 0, 0, 0] },
    { shots: [{ frame: 3, sha256: 'untrusted' }] },
    { shots: [{ frame: 9, sha256: sha('B') }] },
    { shots: [] },
    { shots: [{ frame: 2, sha256: sha(1) }] },
    { marks: [] },
    { marks: [{ from: 1, keys: 'X' }] },
    { trace: sha('unknown') },
    { scenes: [] },
    { scenes: scenes.slice(1) },
    { scenes: [scenes[0], scenes[0]] },
    { scenes: [{ ...scenes[0], stage: 'other' }, ...scenes.slice(1)] },
    { scenes: [{ ...scenes[0], room: 'other' }, ...scenes.slice(1)] },
  ])
    assert.throws(() => one(base, fixture(patch)), Error, JSON.stringify(patch))
})

test('read a directory of traces, an album or a regular file and export a self-contained inert report', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'ultra-study-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const rounds = join(root, 'old'),
    album = join(rounds, 'one'),
    before = join(album, 'timings.json'),
    after = join(root, 'current.json')
  await mkdir(album, { recursive: true })
  await mkdir(join(rounds, 'empty'))
  const title = '=2+"x"\n</script><img src=x onerror="window.x=1">'
  const input = fixture({ title })
  await writeFile(before, JSON.stringify(input))
  await writeFile(after, JSON.stringify({ ...input, html: sha('v2') }))
  const data = await collect([rounds], [after])
  assert.deepEqual(data, await collect([album], [after]))
  assert.deepEqual(data, await collect([before], [after]))
  await assert.rejects(collect([album, before], [after]), /重复/)
  await assert.rejects(collect([join(rounds, 'empty')], [after]), /没有找到/)
  const folder = await writeStudy(root, data)
  assert.deepEqual((await readdir(folder)).sort(), [
    'index.html',
    'runs.csv',
    'stages.csv',
    'study.json',
  ])
  const read = (name) => readFile(join(folder, name), 'utf8')
  const html = await read('index.html')
  assert.doesNotMatch(html, /<img src=x|onload=|SCRIPT_HASH|<!-- DATA -->|<script src=/i)
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1]
  assert.ok(
    html.includes("script-src 'sha256-" + createHash('sha256').update(script).digest('base64') + "'"),
  )
  assert.deepEqual(JSON.parse(html.match(/id="data" type="application\/json">(.*?)<\/script>/)[1]), data)
  assert.deepEqual(JSON.parse(await read('study.json')), data)
  assert.doesNotMatch(html, new RegExp(root.replace(/[.*+?^$()|[\]\\]/g, '\\$&')))
  const csv = await read('runs.csv')
  assert.equal(csv.split('\r\n').length, 10)
  assert.ok(csv.includes('"\u0027=2+""x""'))
  assert.match(await read('stages.csv'), /"dialogue","inside","1","25001"/)
  const invoke = (extra) =>
    spawnSync(
      process.execPath,
      ['tools/study.mjs', '--before=' + album, '--after=' + after, '--out=' + root, ...extra],
      { encoding: 'utf8' },
    )
  assert.equal(invoke([]).status, 0)
  assert.equal(invoke(['--befor=missing']).status, 1)
  await writeFile(after, Buffer.from([0xff]))
  await assert.rejects(collect([before], [after]), /UTF-8/)
  const bad = invoke([])
  assert.equal(bad.status, 1)
  assert.match(bad.stderr, /UTF-8/)
  assert.equal((await readdir(root)).filter((n) => n.startsWith('study-')).length, 2)
})

/** @file 按实际导出和回读的格式验证弹幕时间轴。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { gamePage, importFile } from '../src/maker/files.ts'
import {
  newCue,
  createChart,
  projectileLimit,
  eventLimit,
  cuesLimit,
  kinds,
} from '../src/maker/project/chart/model.ts'
import { readChart, budget } from '../src/maker/project/chart/read.ts'

const fire = (items = [], at = 0) => newCue('fire', items, at)
const after = (from, on = 'graze', limit = 1) => ({ from, on, age: 600, limit, consume: false })
const book = (...cues) => ({ ...createChart(), cues })
function pair() {
  const first = fire()
  const next = fire([first], 100)
  next.anchor = 'contact'
  next.aim = 'heading'
  next.when = after(first.id, 'age', 4)
  next.end = { x: -100, y: 200 }
  return { first, next }
}
test('旧谱保持原样，全部四种轨道、正向引用和事件来源能够独立回读', () => {
  const d = fresh()
  assert.deepEqual(readDraft(d).waves, d.waves)
  const { first, next } = pair()
  const rows = [next, first]
  for (const k of kinds.slice(1)) rows.push(newCue(k, rows, 1000))
  rows.at(-1).send = { channel: 'A', write: 'toggle' }
  d.waves[0].chart = book(...rows)
  rows[1].extra = 'ignored'
  const parsed = readDraft(d)
  delete rows[1].extra
  assert.deepEqual(parsed.waves, d.waves)
  assert.notEqual(parsed.waves[0].chart.cues[0].when, next.when)
  assert.notEqual(parsed.waves[0].chart.cues[0].end, next.end)
  assert.deepEqual(readChart(parsed.waves[0].chart), parsed.waves[0].chart)
})
test('断链、循环、非弹体父轨和重复标识能定位到轨道', () => {
  const { first, next } = pair()
  const bad = (rows, pattern) => assert.throws(() => readChart(book(...rows)), pattern)
  bad([first, first], /cues\[1\].id/)
  first.when = after(next.id)
  bad([first, next], /cycle/)
  delete first.when
  bad([next], /from/)
  bad([newCue('heart', []), next], /from/)
  delete next.when
  bad([first, next], /when/)
  const d = fresh()
  d.waves[0].chart = book({ ...first, warning: first.life })
  assert.throws(() => readDraft(d), /waves\[0\].chart.cues\[0\].warning/)
})
test('格式读取拒绝危险值、空洞数组、未知类型与非法多边形', () => {
  const f = fire()
  for (const extra of [
    { angle: NaN },
    { speed: Infinity },
    { title: '\n' },
    { at: 6000 },
    { at: -1 },
    { repeat: 1.4 },
    { when: [] },
    { enabled: 1 },
    { kind: 'eval' },
    { rule: 'red' },
    { end: { x: 20 } },
    { shape: 'line' },
    { size: 0 },
    { id: '../cue' },
    { title: '大'.repeat(37) },
    { anchor: 'active' },
    { interval: 0 },
  ]) {
    assert.throws(() => readChart(book({ ...f, ...extra })), RangeError)
  }
  for (const sides of [-1, 1, 2, 49])
    assert.throws(() => readChart(book({ ...newCue('frame', []), sides })), /sides/)
  for (const sides of [0, 3, 48])
    assert.doesNotThrow(() => readChart(book({ ...newCue('frame', []), sides })))
  assert.throws(() => readChart({ ...book(), cues: new Array(2) }), /cues/)
  assert.throws(() => readChart({ ...book(), cues: new Array(cuesLimit + 1) }), /cues/)
})
test('即使把概率填成零也要检查全部子弹和触发动作上限', () => {
  const { first, next } = pair()
  first.count = 16
  first.repeat = 64
  next.count = 1
  next.repeat = 32
  next.when.limit = 30
  assert.equal(budget([first, next]).events, eventLimit)
  readChart(book(first, next))
  next.chance = 0
  next.when.limit++
  assert.throws(() => readChart(book(first, next)), /events/)
  next.repeat = 1
  next.count = 8
  next.when.limit = 128
  assert.equal(budget([first, next]).shots, projectileLimit)
  readChart(book(first, next))
  next.when.limit++
  assert.throws(() => readChart(book(first, next)), /projectiles/)
})
test('单房间满配时间轴经 HTML 交换无损，名称即使包含结束标签也留在 JSON 中', () => {
  const d = fresh()
  d.waves = Array.from({ length: 12 }, () => {
    const chart = book()
    for (let i = 0; i < cuesLimit; i++)
      chart.cues.push({ ...fire(chart.cues), title: '</script>'.repeat(4), end: { x: 0, y: 100 } })
    return { ...d.waves[0], chart }
  })
  const kit = { files: { 'src/page.html': '<!-- SCRIPT -->' }, font: '', script: '', version: 'test' }
  const html = gamePage(d, kit)
  assert.ok(html.length > 256 * 1024)
  assert.equal(html.includes('</script></script>'), false)
  assert.deepEqual(importFile(html).waves, d.waves)
})

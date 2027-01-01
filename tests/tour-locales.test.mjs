/** @file 同一操作脚本的多语言核对，覆盖改写输入、错列和中断。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { align } from '../tools/tour/locales/align.ts'
import { fromFile, includes, key, sheet, toFile } from '../tools/tour/locales/marks.ts'

const html = 'c'.repeat(64)
const trial = (locale = 'fr', frames = 2) => {
  const steps = [
    { chapter: locale, until: { room: 'pier', language: locale }, limit: 6 },
    { keys: ['Z'], shot: '= A ' + locale },
  ]
  const plan = { sha256: html, locale, title: locale, steps }
  const state = { room: 'pier', language: locale }
  return {
    plan,
    run: {
      locale,
      html,
      frame: frames + 1,
      steps: [
        { index: 1, from: 1, to: frames, state },
        { index: 2, from: frames + 1, to: frames + 1, state },
      ],
      shots: [{ index: 2 }],
    },
  }
}
const compare = (target = trial('ja', 4)) => ({
  ...align(['fr', 'ja'], html, [[trial(), target]]),
  basis: 'sample',
})
test('按操作步骤对齐，保留实际语言、帧号和等待时差。语言条件的翻译不改变按键', () => {
  const data = compare()
  assert.deepEqual(
    data.rows.map((c) => [c.id, c.delayed, c.marked]),
    [
      ['01-1', true, false],
      ['01-2', false, true],
    ],
  )
  assert.equal(data.routes[0].changed, 0)
  assert.equal(data.routes[0].compared, 2)
  assert.deepEqual(
    data.rows[1].cells.map((c) => [c.frame, c.duration, c.language, c.picture]),
    [
      [3, 1, 'fr', 'screens/1-01-0002.png'],
      [5, 1, 'ja', 'screens/2-01-0002.png'],
    ],
  )
  const other = trial('ja')
  other.run.steps[1].state = { stage: 'log', language: 'en' }
  const row = compare(other).rows[0]
  assert.deepEqual(row.fields, ['stage', 'room'])
  assert.equal(row.cells[1].language, 'en')
  assert.equal(includes(row, new Map(), 'alerts'), true)
})
test('中断图不给后面的截图顶位。后续步骤记为未到达，比较数不含未执行步骤', () => {
  const other = trial('ja')
  other.run.steps = [{ ...other.run.steps[0], error: 'stopped' }]
  other.run.error = 'stopped'
  other.run.shots = [{ index: 1 }]
  const d = compare(other)
  assert.equal(d.routes[0].compared, 0)
  assert.equal(d.routes[0].stopped, true)
  assert.equal(d.rows[0].interrupted, true)
  assert.equal(d.rows[0].cells[1].picture, 'screens/2-01-0001.png')
  assert.equal(d.rows[1].cells[1].frame, undefined)
  assert.match(sheet(d, new Map()), /"skipped"/)
})
test('不同构建、重复语言、不同按键、缺少截图标记或改变条件都要拒绝', () => {
  assert.throws(() => compare(trial('pt')), /起始语言/)
  assert.throws(() => align(['ja', 'JA'], html, []), /不同/)
  const bad = trial('ja')
  bad.run.html = 'x'
  assert.throws(() => compare(bad), /版本/)
  for (const mutate of [
    (s) => (s[1].keys = ['X']),
    (s) => (s[1].shot = undefined),
    (s) => (s[0].until.room = 'end'),
    (s) => (s[0].until.language = ''),
    (s) => s[0].limit++,
    (s) => s.pop(),
  ]) {
    const t = trial('ja')
    mutate(t.plan.steps)
    assert.throws(() => compare(t), /不同/)
  }
})
test('校对表绑定报告，拒绝陌生条目和重复记录。CSV 在公式前标记文本', () => {
  const data = compare(),
    r = data.rows[1]
  const marks = new Map([[key(r, 'fr'), { result: 'fix', note: ' =10+10' }]])
  const raw = JSON.parse(toFile(data, marks))
  assert.deepEqual(fromFile(data, raw), marks)
  assert.throws(() => fromFile({ ...data, basis: 'alien' }, raw), /report/)
  for (const part of [
    { result: 'other' },
    { item: '__proto__' },
    { note: 'x'.repeat(1001) },
    { note: 3 },
  ])
    assert.throws(() => fromFile(data, { ...raw, entries: [{ ...raw.entries[0], ...part }] }), /entry/)
  assert.throws(() => fromFile(data, { ...raw, entries: raw.entries.concat(raw.entries) }), /entry/)
  assert.equal(includes(r, marks, 'fix'), true)
  assert.equal(includes(r, marks, 'todo'), true)
  const rows = sheet(data, marks, [r])
  assert.match(rows, /"'= A fr"/)
  assert.match(rows, /"'=10\+10"/)
  assert.equal(rows.split('\r\n').length, 4)
})

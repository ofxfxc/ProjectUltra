/** @file 文字指令、排版线索、帧号、失败模式和表格安全。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { WordJournal, wordSheet, combine } from '../tools/tour/words/journal.ts'
import { record } from '../tools/tour/output.mjs'
import { walk } from '../tools/tour/runner.mjs'
import { album } from '../tools/tour/report.ts'

const state = { language: 'zh-CN', room: 'lantern', stage: 'field' }
const other = { language: 'ja', room: 'bridge', stage: 'battle' }
const step = (index, from, to) => ({ index, from, to, state, step: { frames: to - from + 1 } })
const run = {
  format: 'ultra.walk/1',
  title: '<r>',
  html: '0'.repeat(64),
  locale: 'zh-CN',
  frame: 62,
  steps: [step(1, 1, 60), step(2, 61, 62)],
  shots: [],
  changes: [{ frame: 0, state }],
  state,
}
const s = ['伞', 20, 48, 16],
  t = ['下', 40, 46, 16]
test('只连接相邻单字，分隔整句、同位重绘、换行、换字号、间隔过大和反向绘制', () => {
  const input = Object.freeze([
    Object.freeze([...s]),
    t,
    ['一寸', 56, 48, 16],
    s,
    [...s],
    ['🧵', 35, 49, 16],
    ['。', 44, 69, 16],
    ['!', 63, 68, 12],
    ['。', 85, 69, 12],
    ['！', 10, 69, 12],
  ])
  assert.deepEqual(combine(input), [
    ['伞下', 20, 48, 16],
    ['伞🧵', 20, 48, 16],
  ])
  assert.deepEqual(input[0], s)
})
test('保留原文，按界面和绘制方式去重，跳过未出现的帧并在批内切换语言和地点', () => {
  const j = new WordJournal(),
    dirty = ['\u200b \n=2+"d"', 0, 0, 8]
  j.batch(
    60,
    60,
    state,
    [],
    [[s, t, s], ...Array.from({ length: 58 }, () => []), [s, t, ['伞下', 1, 8, 4]]],
  )
  j.batch(
    62,
    2,
    state,
    [
      { frame: 61, state: other },
      { frame: 62, state },
    ],
    [[s, dirty], [t]],
  )
  const data = j.report(run)
  assert.equal(data.calls, 9)
  assert.equal(data.frames, 62)
  assert.deepEqual(
    data.records.map((r) => [r.type, r.text, r.first, r.last, r.frames, r.step, r.at, r.language]),
    [
      ['draw', '伞', 1, 60, 2, 1, '00:00:00', 'zh-CN'],
      ['draw', '下', 1, 62, 3, 1, '00:00:00', 'zh-CN'],
      ['joined', '伞下', 1, 60, 2, 1, '00:00:00', 'zh-CN'],
      ['draw', '伞下', 60, 60, 1, 1, '00:00:59', 'zh-CN'],
      ['draw', '伞', 61, 61, 1, 2, '00:01:00', 'ja'],
      ['draw', dirty[0], 61, 61, 1, 2, '00:01:00', 'ja'],
    ],
  )
  assert.equal(data.records.at(-1).stage, 'battle')
  assert.equal(data.records.at(-1).room, 'bridge')
  const sheet = wordSheet(data)
  assert.equal(sheet.charCodeAt(0), 65279)
  assert.ok(sheet.includes('"\''))
  assert.ok(sheet.includes('=2+""d""'))
  assert.equal(sheet.trim().split('\n').length, 7)
})
test('表格只链接到成功导出的文件，标签与界面语言一致', () => {
  assert.doesNotMatch(album(run, '', 'en'), /words[.]csv/)
  for (const [lang, label] of [
    ['zh-CN', '画布文字核对'],
    ['en', 'Canvas text review'],
    ['ja', '描画テキストの確認'],
  ]) {
    const page = album(run, '', lang, false, undefined, true)
    assert.ok(page.includes(label))
    assert.match(page, /href="words[.]csv".*href="words[.]json"/)
    assert.ok(!page.includes('<r>'))
  }
})
test('帧错位、缺项、非有限数、超长文本和路线失败都不产生可误用的核对表', () => {
  const j = new WordJournal()
  for (const bad of [null, {}, [[]], [[], [], []]])
    assert.throws(() => j.batch(2, 2, state, [], bad), /帧号/)
  assert.throws(() => j.batch(3, 1, state, [], [[]]), /帧号/)
  for (const bad of [
    null,
    0,
    Array(2049).fill(s),
    [['a', 1, 2, Infinity]],
    [[false, 1, 1, 2]],
    [['x'.repeat(8193), 1, 2, 3]],
    Array(5).fill(['x'.repeat(8192), 0, 0, 1]),
  ]) {
    assert.throws(() => new WordJournal().batch(1, 1, state, [], [bad]), /文字数据/)
  }
  assert.throws(() => j.report(run), /未完成/)
  j.batch(1, 1, state, [], [[s]])
  assert.throws(() => j.report({ ...run, frame: 1, error: 'stop' }), /未完成/)
  assert.throws(() => j.report({ ...run, frame: 1, steps: [] }), /不在路线/)
})
test('文字采集独立运行，避免改变性能数据或音画录制', async () => {
  for (const opt of [
    { profile: true },
    { pace: true },
    { movie: true },
    { peaks: 2 },
    { limitUs: 2000 },
    { cut: {} },
  ])
    await assert.rejects(record(null, null, null, null, { ...opt, words: true }), /文字核对/)
  for (const opt of [{ capture: {} }, { movie: {} }, { timings: [] }])
    await assert.rejects(walk(null, null, null, { ...opt, words: new WordJournal() }), /文字核对/)
})

test('优先保留实际同帧的首张截图，不能用首末帧猜测消失时刻', () => {
  const j = new WordJournal()
  j.batch(1, 1, state, [], [[s, t]])
  j.batch(2, 1, state, [], [[t]])
  assert.throws(() => j.mark(1, 1), /截图/)
  j.mark(2, 1)
  j.batch(3, 1, state, [], [[s, t]])
  j.mark(3, 2)
  const data = j.report({ ...run, frame: 3 })
  assert.deepEqual(
    data.records.map((x) => [x.text, x.example]),
    [
      ['伞', 2],
      ['下', 1],
      ['伞下', 2],
    ],
  )
  assert.match(wordSheet(data), /first_shot/)
})

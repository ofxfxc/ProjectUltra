/** @file 对照国产出包词典的字面匹配、错误恢复、搜索候选与截图锚点。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { indexScript, matchScript, fragments } from '../tools/tour/words/match.ts'
import { nearest } from '../tools/tour/words/context.ts'
import { wordsPage } from '../tools/tour/words/build.mjs'
import { createHash } from 'node:crypto'

const row = (text, more = {}) => ({
  text,
  language: 'zh-CN',
  stage: 'speech',
  room: 'pier',
  type: 'joined',
  x: 12,
  y: 14,
  size: 16,
  first: 1,
  last: 2,
  ...more,
})
const book = {
  format: 'ultra.script/1',
  project: 'trial',
  text: [
    { locale: 'zh-CN', key: 'turn', plain: '  晚安。\r\n小心台阶。' },
    { locale: 'zh-CN', key: 'other', plain: '小心台阶。\n小心台阶。' },
    { locale: 'zh-CN', key: 'notice', plain: '剩余 {n} 分钟' },
    { locale: 'ja', key: 'door', plain: '入口' },
  ],
}
test('整条原样匹配优先。单行仅作线索。相同文字保留多个键，不展开变量或借用别的语言', () => {
  const index = indexScript(book)
  const line = matchScript(index, row('* 小心台阶。'))
  assert.equal(line.kind, 'line')
  assert.deepEqual(
    line.keys.map((v) => v.key),
    ['turn', 'other'],
  )
  assert.equal(matchScript(index, row(book.text[0].plain)).kind, 'exact')
  for (const text of ['剩余 1 分钟', '入口', '入口 ', '台阶。', '', '*', '　'])
    assert.equal(matchScript(index, row(text)).kind, 'other')
  assert.equal(matchScript(index, row('入口', { language: 'ja' })).kind, 'exact')
})
test('拒收错误版本、错误结构、字段溢出和过大词典', () => {
  for (const x of [
    null,
    {},
    { ...book, format: 'ultra.script/2' },
    ...[
      null,
      [],
      [1],
      [{}],
      [{ locale: 0, key: 'a', plain: 'ok' }],
      Array(50001).fill(book.text[0]),
      [{ ...book.text[0], plain: 'a'.repeat(32769) }],
    ].map((text) => ({ ...book, text })),
  ])
    assert.throws(() => indexScript(x), /script/)
})
test('折叠不丢失原记录。不同场景、基线、字号和相隔较远的字串保持独立', () => {
  const first = row('早上'),
    next = row('早上好', { first: 4, last: 9 })
  const hidden = [first, row('茶'), row('⭐'), row('🧶'), row('   ')]
  const shown = [
    next,
    row('早上', { room: 'lake' }),
    row('早上', { y: 32 }),
    row('早上', { size: 10 }),
    row('早上', { type: 'draw' }),
    row('傍晚'),
    row('傍晚好', { first: 140, last: 150 }),
  ]
  const rows = Object.freeze([...hidden, ...shown])
  assert.deepEqual(fragments(rows), new Set(hidden))
  assert.equal(rows[0], first)
})
test('截图偏移带符号，同距离优先早一张，首张从一开始', () => {
  const a = [{ frame: 20 }, { frame: 30 }]
  assert.deepEqual(nearest(a, 25), { n: 1, shot: a[0], offset: -5 })
  assert.deepEqual(nearest(a, 28), { n: 2, shot: a[1], offset: 2 })
  assert.equal(nearest([], 2), undefined)
})
test('词典页只嵌入核对数据和截图编号，不引入脚本文件、原路线备注或任意外链', async () => {
  const hostile = '</script><script>alert(3)</script><!-- DATA -->$&'
  const data = { title: hostile, html: 'e'.repeat(64), records: [row(hostile)] }
  const page = await wordsPage(data, {
    locale: 'en',
    shots: [{ frame: 2, file: 'https://invalid/game', note: 'secret1', title: hostile }],
  })
  assert.doesNotMatch(page, /alert\(3\)<|secret1|https:\/\/invalid/)
  const scripts = [...page.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)]
  assert.equal(scripts.length, 2)
  assert.equal(JSON.parse(scripts[0][2]).shots[0].title, hostile)
  assert.ok(
    page.includes(
      "script-src 'sha256-" + createHash('sha256').update(scripts[1][2]).digest('base64') + "'",
    ),
  )
})

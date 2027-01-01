import test from 'node:test'
import assert from 'node:assert/strict'
import { timecode, album, tables } from '../tools/tour/report.mjs'
import { fields } from '../tools/tour/plan.ts'

test('时间码从第一帧的开始算起，跨秒和跨分钟无跳帧', () => {
  assert.deepEqual([0, 1, 60, 61, 3600, 3601].map(timecode), [
    '00:00:00',
    '00:00:00',
    '00:00:59',
    '00:01:00',
    '00:59:59',
    '01:00:00',
  ])
})

test('相册不执行作者文字，步骤表和状态表保留源位置并保护公式前缀', () => {
  const state = Object.fromEntries(fields.map((k) => [k, '']))
  state.room = '=SUM(3)'
  const title = '<i title="标注">失误</i>'
  const d = { frame: 1, state }
  const run = {
    html: 'a'.repeat(64),
    browser: '1',
    title,
    locale: 'ja',
    steps: [{ index: 1, from: 1, to: 1, state, step: { chapter: title, keys: ['Z'] } }],
    changes: [d],
    frame: 1,
    shots: [{ index: 1, frame: 1, file: '001.png', title, note: '@hello', sha256: 'b'.repeat(64) }],
  }
  const html = album(run, '')
  assert.ok(!html.includes('<i title='))
  assert.ok(html.includes('&lt;i title=&quot;标注&quot;'))
  assert.ok(html.includes('href="#c1"'))
  assert.ok(html.includes('src="screens/001.png"'))
  const { index, events } = tables(run)
  for (const table of [index, events]) {
    assert.ok(table.includes('"\'=SUM(3)"'))
    assert.equal(table.split('\r\n').length, 3)
  }
  assert.ok(index.includes('"\'@hello"'))
})

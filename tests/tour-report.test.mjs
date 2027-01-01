import test from 'node:test'
import assert from 'node:assert/strict'
import { timecode, album, tables } from '../tools/tour/report.ts'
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

import { chapters } from '../tools/tour/movie.mjs'
test('章节取实际步数，标题中的元数据分隔符保持原样', () => {
  const run = {
    title: '开场',
    frame: 90,
    steps: [
      { from: 1, step: {} },
      { from: 26, step: { chapter: '用 #1=2;' } },
      { from: 80, step: { chapter: '收工' } },
    ],
  }
  assert.deepEqual(
    chapters(run)
      .trim()
      .split('\n')
      .filter((s) => !s.startsWith('[') && !s.startsWith(';')),
    [
      'title=开场',
      'TIMEBASE=1/60',
      'START=0',
      'END=25',
      'title=开场',
      'TIMEBASE=1/60',
      'START=25',
      'END=79',
      'title=用 \\#1\\=2\\;',
      'TIMEBASE=1/60',
      'START=79',
      'END=90',
      'title=收工',
    ],
  )
})
test('相册随初始语言排版，切换说明文字不会改写原始游戏语言或脚本标题', () => {
  const log = {
    locale: 'ja',
    frame: 32,
    html: 'ab',
    title: '渡船',
    steps: [],
    shots: [],
    changes: [],
    movie: { file: 'play.mp4' },
  }
  const page = album(log, '')
  assert.match(page, /<html lang="ja">/)
  assert.match(page, /確認用データ/)
  const en = album(log, '', 'en')
  assert.match(en, /PLAYTEST　\/　ja/)
  assert.match(en, /Play the whole run/)
  assert.ok(!en.includes('Chromium undefined'))
  assert.match(album(log, '', 'zh-Hans'), /播放完整录像/)
})

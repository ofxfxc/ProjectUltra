import { test } from 'node:test'
import assert from 'node:assert/strict'
import { references } from '../tools/messages.mjs'

test('用语法树捕获延迟回调、条件键和消息，跳过注释、转义及拼接的动态前缀', () => {
  const file = 'src/scene.ts'
  const hits = references(
    file,
    [
      "// tr.t('unused')",
      "const callback = () => tr.t(done ? 'ok' : 'no')",
      "const message = {key: 'heading', values: {name:'@guide'}}",
      "const partial = tr.t('cmd.' + id), map='@map.'+name",
      "tr.resolve('@@literal')",
    ].join('\n'),
  )
  assert.deepEqual(
    hits.map(({ key, line }) => [key, line]),
    [
      ['ok', 2],
      ['no', 2],
      ['heading', 3],
      ['guide', 3],
    ],
  )
  assert.ok(hits.every((item) => item.path === file))
})
test('检查宿主页面标题和触屏按钮的辅助标签', () => {
  const hits = references(
    'page.html',
    '<h2 data-i18n="door.title"></h2>\n<button data-key="back">X</button>',
  )
  assert.deepEqual(
    hits.map(({ key, line }) => [key, line]),
    [
      ['door.title', 1],
      ['pad.back', 2],
    ],
  )
})

test('创作页表单和提示使用自己的词典，即使键名与游戏台词重复', () => {
  const hits = references(
    'maker/page.html',
    '<label data-field="title"></label>\n<span data-t="story"></span>\n<input data-hint="scrub">\n<label data-scale="beat">\n<label data-knob="x">\n<label data-knob="reach">\n<label data-choice="mode">\n<label data-choice="voice">',
  )
  assert.deepEqual(
    hits.map((x) => x.key),
    [
      'maker.title',
      'maker.story',
      'maker.scrub',
      'maker.beat',
      'maker.reach',
      'maker.soul',
      'maker.voice',
    ],
  )
})

test('指令键与数据键不冒充消息。内嵌标签、无参数消息和嵌套消息仍检查', () => {
  const hits = references(
    'plugin.ts',
    `
 const menu={key:'flee',text:'@escape.label',hint:{key:'hint.missing'}}
 const meta={key:'door',enabled:true}
 const notice={key:'top',values:{target:{key:'bottom'}}}
 `,
  )
  assert.deepEqual(
    hits.map((h) => h.key),
    ['escape.label', 'hint.missing', 'top', 'bottom'],
  )
})

test('独立发行核对页的静态标签都有自己的三语译文', async () => {
  const { readFile } = await import('node:fs/promises')
  const { language, words } = await import('../src/maker/ledger/language.ts')
  const path = 'src/maker/ledger/page.html'
  const rows = references(path, await readFile(path, 'utf8'))
  assert.ok(rows.length > 20)
  for (const { key, line } of rows) {
    const name = key.slice('maker.'.length)
    assert.ok(Object.hasOwn(words, name), `${path}:${line} · ${key}`)
    for (const tag of ['zh-CN', 'en', 'ja']) assert.ok(language(tag)(name).trim(), name)
  }
})

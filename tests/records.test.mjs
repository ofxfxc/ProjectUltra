import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sourcePages, ranges } from '../tools/records/pages.mjs'
import { printSource } from '../tools/records/print.mjs'
import { gather } from '../tools/records/files.mjs'

test('鉴别材料保留跨文件物理行和空行，完整程序很短时不复制首尾', () => {
  const raw = [
    { path: 'a.ts', body: 'one\r\n\r\nconstant  \r\n' },
    { path: 'b.ts', body: '</div><script>alert(1)</script>' },
  ]
  const list = sourcePages(raw)
  assert.equal(list.pages, 1)
  assert.equal(list.total, 4)
  assert.equal(list.nonempty, 3)
  assert.deepEqual(
    list.entries.flatMap((p) => p.lines.map((l) => l.text)),
    ['one', '', 'constant  ', raw[1].body],
  )
  assert.deepEqual(ranges(list.entries[0]).parts, [
    { path: 'a.ts', from: 1, to: 3 },
    { path: 'b.ts', from: 1, to: 1 },
  ])
  const html = printSource('标题 <strong>', list)
  assert.ok(!html.includes('<script>'))
  assert.match(html, /&lt;script&gt;/)
  assert.throws(() => sourcePages([]), /源程序/)
})
test('六十一页以上仅截取一次开头和一次结尾，程序正文不因页号重排', () => {
  const lines = Array.from({ length: 52 * 93 + 19 }, (_, i) => i + 1 + '')
  lines.splice(103, 0, '')
  const out = sourcePages([{ path: 'index.ts', body: lines.join('\n') }])
  assert.equal(out.entries.length, 60)
  assert.equal(out.entries[29].original, 30)
  assert.equal(out.entries[30].original, 64)
  assert.equal(out.entries.at(-1).end, lines.length)
  for (const p of out.entries) {
    assert.ok(p.lines.filter((l) => l.text.trim()).length >= 50)
    assert.deepEqual(
      p.lines.map((l) => l.text),
      lines.slice(p.start - 1, p.end),
    )
  }
})
test('实际采集边界是公开库，词典和许可只进清单，排除编辑器、示例和依赖', async () => {
  const { info, sheets } = await gather()
  assert.equal(sheets[0].path, 'src/engine/index.ts')
  assert.ok(info.files.some((f) => f.path === 'LICENSE' && !f.first))
  assert.ok(info.files.some((f) => f.path.endsWith('/en.json') && !f.first))
  assert.ok(
    !sheets.some((r) => !/\.ts$/.test(r.path) || /maker|example|node_modules|fonts/.test(r.path)),
  )
  const source = sourcePages(sheets)
  assert.equal(
    source.total,
    info.files.reduce((n, f) => n + (f.lines ?? 0), 0),
  )
  assert.equal(source.entries.length, 60)
  for (const page of source.entries) assert.ok(page.lines.filter((l) => l.text.trim()).length >= 50)
})

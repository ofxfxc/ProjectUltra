/** @file 离线包完整性、源码跳转与静态资源边界。 */
import { strict as assert } from 'node:assert'
import test from 'node:test'
import { zipSync, strToU8 } from 'fflate'
import { pack, unpack } from '../tools/creator/archive.mjs'
import { audit, readKit } from '../tools/creator/verify.mjs'
import { languages, nav, phrases } from '../tools/creator/contents.mjs'
import { markdown } from '../tools/creator/handbook.mjs'
import { layout } from '../tools/creator/layout.mjs'
import { linesOf } from '../tools/creator/code.mjs'

const bytes = (value) => Buffer.from(value, 'utf8')
const example = () =>
  new Map([
    ['index.html', bytes('<a href="Manual/guide.html#walk">Begin</a>')],
    [
      'Manual/guide.html',
      bytes(
        '<h1 id="walk">Walk</h1><a href="../index.html">Home</a><a href="https://example.org/">Online</a>',
      ),
    ],
  ])

test('目录内校验覆盖每个文件。重打包顺序与字节内容不随输入枚举顺序变化', () => {
  const files = example()
  const zipped = pack(files, '1.2.3')
  assert.deepEqual(zipped, pack(new Map([...files].reverse()), '1.2.3'))
  const recovered = readKit(zipped, '1.2.3')
  assert.equal(recovered.size, 3)
  assert.deepEqual(audit(recovered, [['Guide', 'Walk', 'guide.html#walk', '']]), { pages: 2, links: 3 })
  assert.throws(() => readKit(zipped, '1.2.4'), /前缀/)
  const corrupt = zipSync({
    'ProjectUltra-1.2.3/index.html': bytes('x'),
    'ProjectUltra-1.2.3/SHA256SUMS': recovered.get('SHA256SUMS'),
  })
  assert.throws(() => readKit(corrupt, '1.2.3'))
})
test('拒绝不完整的地址、自动联网、无效跳转和不属于交付物的文件', () => {
  for (const file of [
    '../story.js',
    'x/../m.js',
    'x\\bad',
    'node_modules/pkg/test',
    '.git/config',
    'x\ny',
  ]) {
    assert.throws(() => unpack(new Map(), zipSync({ [file]: strToU8('x') }), 'Engine/'), file)
  }
  const doc = example()
  assert.throws(() => audit(doc, [['Guide', 'Jump', 'guide.html#lost', '']]), /锚点/)
  for (const html of [
    '<a href="gone.html">link</a>',
    '<script src="https://example.org/app.js"></script>',
    '<p id="dup"></p><p id="dup">x</p>',
  ]) {
    doc.set('index.html', bytes(html))
    assert.throws(() => audit(doc, []))
  }
})
test('TypeScript 的导出行号与源文件对齐。原文中的字符串不被当作 HTML 执行', () => {
  const demo = ['const a = "<img>"', '/* one', 'two */', 'const b = `x ${{s:a}.s} end`', '']
  const lines = linesOf('demo.ts', demo.join('\r\n'))
  assert.equal(lines.length, 4)
  assert.match(lines[0], /&lt;img&gt;/)
  assert.ok(!lines.join('').includes('<img>'))
  for (const [i, line] of lines.entries()) {
    assert.equal((line.match(/<i /g) ?? []).length, (line.match(/<\/i>/g) ?? []).length)
    if (i) assert.equal(line.replace(/<[^>]+>/g, ''), demo[i])
  }
})

test('手册中英日目录共用稳定页面地址。禁用脚本时也能从入门页读目录和导航', () => {
  const pages = nav.flatMap(([, items]) => items)
  assert.equal(pages.length, new Set(pages).size)
  for (const [id, terms] of Object.entries(phrases)) {
    assert.equal(terms.length, languages.length, id)
    assert.ok(
      terms.every((text) => typeof text === 'string' && text.trim()),
      id,
    )
  }
  for (const [i, path] of ['README', 'docs/QUICKSTART.en', 'docs/QUICKSTART.ja'].entries()) {
    const html = layout('Manual/' + path + '.html', '<title>', '', { version: '0', commit: '1234567' })
    assert.ok(html.includes('<html id="top" lang="' + languages[i] + '">'))
    assert.equal(html.match(/aria-current="page"/g)?.length, 1)
    assert.ok(html.includes('&lt;title&gt;'))
    for (const page of pages) assert.ok(html.includes(phrases[page][i]), page)
  }
})

test('API 成员与目录控制同名时，正文、显式锚点和阅读器仍各有唯一目标', () => {
  const page = 'Manual/guide.html'
  const opts = { version: '0', commit: 'abc' }
  const ids = (html) => Array.from(html.matchAll(/\sid="([^"]+)"/g), ([, id]) => id)
  const chrome = ids(layout(page, '', '', opts))
  const body =
    [...chrome, 'open', 'close', 'Example'].map((k) => '### ' + k).join('\n\n') +
    '\n\n<a id="example"></a>'
  const targets = []
  const { output } = markdown('Engine/guide.md', page, body, {}, (_category, _title, dest) =>
    targets.push(dest),
  )
  const list = ids(layout(page, '', output, opts))
  assert.equal(new Set(list).size, list.length)
  assert.equal(targets.length, chrome.length + 3)
  for (const dest of targets) assert.ok(ids(output).includes(dest.split('#')[1]), dest)
  assert.ok(list.includes('open-2') && list.includes('open-3'))
  assert.ok(list.includes('example') && list.includes('example-2'))
})

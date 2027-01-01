/** @file 作品独立署名、版本与许可边界。所有公开渠道只读已验证的字段。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { unzipSync, strFromU8 } from 'fflate'
import { readDraft, languages } from '../src/maker/project/draft.ts'
import { fresh } from '../src/maker/defaults.ts'
import { gameArchive, importFile } from '../src/maker/files.ts'
import { webPackage } from '../src/maker/publish/web.ts'
import { reviewPackage } from '../src/maker/publish/review.ts'

const root = { name: 'old', version: '0.1.0' }
const vendor = { version: '7.1.0', integrity: 'keep' }
const kit = {
  version: '7.1.0',
  library: 'test.tgz',
  script: '',
  tgz: btoa('test'),
  font: btoa('abc'),
  files: {
    'src/page.html':
      '<title>Demo</title><!-- NOTICES --><pre><!-- CREDITS --></pre><!-- TRANSLATED --><!-- SCRIPT -->',
    'vendor/NOTICES.txt': 'OFL, MIT',
    LICENSE: 'MIT License',
    'package.json': JSON.stringify({ ...root, private: true, scripts: { build: 'build' } }),
    'package-lock.json': JSON.stringify({
      ...root,
      packages: { '': { ...root }, 'node_modules/test': vendor },
    }),
  },
}
const imprint = {
  byline: '小岛 🧵',
  version: '1.0.6-beta.12',
  notice: '<> & </script>\nTwo lines',
  slug: 'new-island',
}
const read = (zip, key) => JSON.parse(strFromU8(zip[key]))

test('旧项目自动使用存档编号区分工程。空选填项与不属于公开清单的字段不下发', () => {
  const d = fresh()
  const zip = unzipSync(gameArchive({ ...d, imprint: { byline: '   ', contract: 'internal' } }, kit))
  assert.equal(read(zip, 'package.json').name, 'game-' + d.id)
  assert.equal(read(zip, 'package.json').version, root.version)
  assert.deepEqual(read(zip, 'src/draft.json'), d)
  assert.equal(zip.LICENSE, undefined)
  assert.equal(strFromU8(zip['LICENSE-ProjectUltra.txt']), kit.files.LICENSE)
  assert.ok(!Object.values(zip).some((bytes) => strFromU8(bytes).includes('internal')))
})

for (const locale of languages)
  test('作者声明在三种包中一致，工具链和存档不改名 ' + locale, async () => {
    const d = { ...fresh(locale), imprint: { ...imprint, privateNote: 'private-contract' } }
    const source = unzipSync(gameArchive(d, kit)),
      web = webPackage(d, kit),
      check = unzipSync(await reviewPackage(d, kit))
    const manifest = read(check, 'manifest.json'),
      book = read(source, 'package-lock.json')
    const pkg = read(source, 'package.json'),
      html = strFromU8(web.files['index.html'])
    assert.equal(pkg.name, 'game-new-island')
    assert.ok(pkg.private)
    assert.equal(pkg.scripts.build, 'build')
    for (const p of [pkg, book, book.packages['']]) {
      assert.equal(p.name, pkg.name)
      assert.equal(p.version, imprint.version)
    }
    assert.deepEqual(book.packages['node_modules/test'], vendor)
    assert.deepEqual(importFile(html).imprint, imprint)
    assert.equal(importFile(html).id, d.id)
    assert.ok(!html.includes('private-contract') && !html.includes(imprint.notice))
    assert.deepEqual(manifest.imprint, imprint)
    assert.equal(manifest.engine, kit.version)
    assert.equal(manifest.entries.find((row) => row.kind === 'game').credit, imprint.byline)
    for (const zip of [source, web.files, check]) {
      const credit = strFromU8(zip['CREDITS.txt'])
      for (const row of [imprint.notice, imprint.version, imprint.byline])
        assert.ok(credit.includes(row))
      assert.ok(!credit.includes('private-contract'))
      assert.deepEqual(zip['CREDITS.txt'], web.files['CREDITS.txt'])
    }
  })
test('拒绝路径、显示控制符、异常长度及 npm 不接受的版本', () => {
  const d = fresh()
  for (const [k, v] of Object.entries({
    slug: ['../game', 'Game', 'a_', '-x', 'x--y', 'y-', '1'.repeat(49)],
    byline: ['A\nB', 'x\0z', 'x\u202ez', '\udfff'],
    notice: ['\tplace', 'A'.repeat(2401)],
    version: ['1.2', '1.0.a', '1.2.3-', '1.2.3-a.01', '00.0.1', '1.0.1\n', '1e4.2.3', 4],
  }))
    for (const value of v)
      assert.throws(() => readDraft({ ...d, imprint: { [k]: value } }), new RegExp('imprint.' + k))
})

test('只有被选择的语言进入游戏署名和工程。切换栏目不改写作者的原文或生成 HTML 节点', () => {
  const d = {
    ...fresh('zh-CN'),
    imprint: { ...imprint, notice: 'A & B </pre><img>\n鸣谢' },
    multilingual: true,
  }
  d.lines.en.title = 'Extra game name'
  const source = unzipSync(gameArchive(d, kit))
  const text = (key) => strFromU8(source[key])
  assert.ok(text('CREDITS.en.txt').includes('Engine and player'))
  assert.ok(text('CREDITS.ja.txt').includes('エンジンとプレイヤー'))
  assert.ok(text('index.html').includes('A &amp; B &lt;/pre&gt;&lt;img&gt;'))
  assert.ok(!text('index.html').includes('<img>'))
  const single = unzipSync(gameArchive({ ...d, multilingual: false }, kit))
  assert.ok(!single['CREDITS.en.txt'] && !single['CREDITS.ja.txt'])
  assert.ok(!strFromU8(single['index.html']).includes('Extra game name'))
})

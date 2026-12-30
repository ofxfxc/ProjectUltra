/** @file 单页和源工程的导入、隐私边界和字面量回归。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { strFromU8, unzipSync } from 'fflate'
import { fresh } from '../src/maker/defaults.ts'
import { gamePage, gameArchive, importFile, issue } from '../src/maker/files.ts'

const kit = {
  files: {
    'src/page.html':
      '<html lang="zh-CN"><title>Demo</title>ULTRA_FONT<!-- NOTICES --><!-- SCRIPT --></html>',
    'vendor/NOTICES.txt': 'Copyright',
  },
  font: 'cGl4ZWw=',
  tgz: 'dGFy',
  library: 'ultra.tgz',
  script: '/* compiled */',
}

test('单语发行保留当前稿，另两份未发布的稿子不进入网页或 ZIP', () => {
  const d = fresh('ja')
  d.lines.ja.title = 'ULTRA_FONT <$&>'
  d.lines.ja.hello = "</script><em>紙船</em> $' $&"
  d.lines.en.hello = 'PRIVATE NOTE'
  d.lines['zh-CN'].quiet = 'PRIVATE NOTE'
  const html = gamePage(d, kit)
  assert.ok(html.startsWith('<html lang="ja"><title>ULTRA_FONT &lt;$&amp;&gt;</title>cGl4ZWw='))
  assert.equal(html.split('</script>').length, 3)
  assert.ok(!html.includes('PRIVATE NOTE'))
  const copy = importFile(html)
  assert.deepEqual(copy.lines.ja, d.lines.ja)
  assert.equal(copy.id, d.id)
  const files = unzipSync(gameArchive(d, kit))
  assert.deepEqual(importFile(strFromU8(files['src/draft.json'])), copy)
  assert.equal(strFromU8(files['index.html']), html)
  for (const v of Object.values(files)) assert.ok(!strFromU8(v).includes('PRIVATE NOTE'))
  assert.equal(strFromU8(files['vendor/ultra.tgz']), 'tar')
  assert.equal(strFromU8(files['vendor/pixel.woff2']), 'pixel')
  assert.deepEqual(importFile(JSON.stringify(d)), d)
  d.multilingual = true
  assert.deepEqual(importFile(gamePage(d, kit)), d)
})
test('无效网页或未来格式不能替换剧本，空白台词只保存在编辑稿', () => {
  const d = fresh('en')
  for (const text of [
    '<script>throw 1</script>',
    '<script type="application/json" id="ultra-pier">',
    '{',
    '{"format":"ultra.pier/2"}',
  ])
    assert.throws(() => importFile(text))
  d.lines.ja.safe = '   '
  assert.ok(!issue(d))
  d.multilingual = true
  assert.deepEqual(issue(d), { locale: 'ja', key: 'safe', reason: 'empty' })
  assert.throws(() => gamePage(d, kit))
  d.lines.ja.safe = '{reset}'
  assert.equal(issue(d).reason, 'braces')
  assert.deepEqual(importFile(JSON.stringify(d)), d)
})
test('显式携带的插件与剧本分离，导入时只取剧本，重名文件按导出顺序写入工程', () => {
  const draft = fresh('zh-CN')
  const files = [
    { name: '同名.js', code: 'export default {} // secret-01 </ScRiPt>' },
    { name: '同名.js', code: '// secret-02\nexport default () => []' },
  ]
  const html = gamePage(draft, kit, files)
  const copy = importFile(html)
  assert.ok(!JSON.stringify(copy).includes('secret-'))
  assert.ok(!gamePage(copy, kit).includes('secret-'))
  assert.ok(html.includes('secret-01'))
  assert.ok(!html.includes('</ScRiPt>'))
  const archive = unzipSync(gameArchive(draft, kit, files))
  const paths = JSON.parse(strFromU8(archive['plugins.json']))
  assert.deepEqual(paths, ['001.mjs', '002.mjs'])
  assert.equal(strFromU8(archive['index.html']), html)
  assert.ok(!strFromU8(archive['src/draft.json']).includes('secret-'))
  paths.forEach((name, i) => assert.equal(strFromU8(archive['plugins/' + name]), files[i].code))
  assert.throws(() => gameArchive(draft, kit, [{ name: '../src/main.js', code: 'fail' }]))
})

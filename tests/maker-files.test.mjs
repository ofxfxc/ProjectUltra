/** @file 单页和源工程的导入、隐私边界和字面量回归。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { strFromU8, unzipSync } from 'fflate'
import { textLimits, languages, readDraft } from '../src/maker/project/draft.ts'
import { maxRules, maxTests, remarkLength, nextRule } from '../src/maker/project/tactics.ts'
import { blankGround, size, patchKeys, underFoot } from '../src/maker/project/ground.ts'
import { gardenId } from '../src/kit/index.ts'
import { maxPieces, messageLength, promptLength, newPiece } from '../src/maker/project/pieces.ts'
import { lookFields } from '../src/player/index.ts'
import { enlist } from '../src/maker/casting.ts'
import { maxWaves } from '../src/maker/project/limits.ts'
import { shelf } from '../src/maker/examples/shelf.ts'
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

test('正式范例没有依赖私有草稿，发布后重新打开不丢词条或图集', () => {
  for (const work of shelf) {
    const d = work.create('zh-CN')
    assert.deepEqual(importFile(gamePage(d, kit)), d, work.id)
  }
})

test('单语发行保留当前稿，另两份未发布的稿子不进入网页或 ZIP', () => {
  const d = fresh('ja')
  d.lines.ja.title = 'ULTRA_FONT <$&>'
  d.lines.ja.hello = "</script><em>紙船</em> $' $&"
  d.lines.en.hello = 'PRIVATE NOTE'
  d.lines['zh-CN'].quiet = 'PRIVATE NOTE'
  const second = enlist(d)
  const other = d.foes.find((r) => r.id === second)
  other.lines.en.taunt = 'PRIVATE NOTE'
  const move = nextRule([], 0)
  move.say['zh-CN'] = 'PRIVATE NOTE'
  move.notice = { en: 'PRIVATE NOTE', ja: '準備中', 'zh-CN': 'PRIVATE NOTE' }
  move.lockHint = { ...move.notice }
  move.menuLine = { ...move.notice }
  move.tests = [{ fact: 'hurt', who: 'enemy-0', op: 'gte', value: 10 }]
  other.tactics = { rules: [move], fallback: 'cycle' }
  const html = gamePage(d, kit)
  assert.ok(html.startsWith('<html lang="ja"><title>ULTRA_FONT &lt;$&amp;&gt;</title>cGl4ZWw='))
  assert.equal(html.split('</script>').length, 3)
  assert.ok(!html.includes('PRIVATE NOTE'))
  const copy = importFile(html)
  assert.deepEqual(copy.lines.ja, d.lines.ja)
  assert.deepEqual(copy.foes[0].tactics.rules[0].notice, { en: '', ja: '準備中', 'zh-CN': '' })
  assert.equal(copy.id, d.id)
  const zip = gameArchive(d, kit)
  assert.deepEqual(gameArchive(d, kit), zip)
  const header = new DataView(zip.buffer, zip.byteOffset, zip.length)
  assert.equal(header.getUint16(10, true), 0)
  assert.equal(header.getUint16(12, true), 20 * 512 + 33)
  const files = unzipSync(zip)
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

test('所有模块同时写满，三语文本含需转义的尖括号，单页仍能按原稿重新打开', () => {
  const d = fresh()
  d.multilingual = true
  d.look = Object.fromEntries(
    Object.entries(lookFields).map(([part, spec]) => [
      part,
      Object.fromEntries(Object.entries(spec).map(([key, value]) => [key, value.initial])),
    ]),
  )
  d.waves = Array(maxWaves).fill(d.waves[0])
  d.pieces = Array.from({ length: maxPieces }, (_, n) =>
    newPiece('prop-' + String(n).padStart(24, 'a'), { x: 123, y: 300 }, 'talk'),
  )
  const ground = (d.map.ground = blankGround())
  const dense = Array.from({ length: size }, (_, cell) =>
    gardenId('light', !underFoot(cell, d.map.spawn) && !underFoot(cell, d.map.post)),
  )
  ground.base = dense
  for (const key of patchKeys) ground.layers[key] = dense.slice()
  ground.plates = dense.map((_, cell) => ({ cell, edge: 'leave', channel: 'H', write: 'toggle' }))
  const rules = []
  for (let i = 0; i < maxRules; i++) {
    const r = nextRule(rules, 3)
    r.tests = Array(maxTests).fill({ fact: 'parries', op: 'gte', value: 999 })
    rules.push(r)
  }
  d.tactics = { rules, fallback: 'cycle' }
  for (const tag of languages) {
    for (const [field, size] of Object.entries(textLimits)) d.lines[tag][field] = '<'.repeat(size)
    for (const p of d.pieces) {
      p.text[tag] = '<'.repeat(messageLength)
      p.landing = { dx: -720, dy: -332, radius: 432, route: true, clear: true }
      p.label ??= {}
      p.label[tag] = '<'.repeat(promptLength)
    }
    for (const r of rules) r.say[tag] = '<'.repeat(remarkLength)
  }
  enlist(d, 'enemy-0')
  enlist(d, 'enemy-0')
  for (const actor of d.foes)
    for (const rule of actor.tactics.rules)
      rule.tests = Array(maxTests).fill({ fact: 'skimmed', who: 'enemy-0', op: 'gte', value: 999 })
  const html = gamePage(d, kit)
  const saved = importFile(html)
  assert.deepEqual(saved, readDraft(d))
  assert.throws(() => importFile(html.replace('{"format"', ' '.repeat(300000) + '{"format"')), /size/)
})

test('通道别名不替换字母，单语打包丢弃未发布译文，旧稿仍然原样往返', async () => {
  const { channelTitle, channelLimit } = await import('../src/maker/project/channel-names.ts')
  const d = fresh('en')
  d.multilingual = false
  assert.equal(channelTitle(d, 'A'), 'A')
  const line = { en: 'Door <one>', 'zh-CN': '未公开的中文', ja: '非公開の日本語' }
  d.channelNames = { A: line, B: { ...line, en: '' } }
  assert.equal(channelTitle(d, 'A'), 'A · Door <one>')
  assert.equal(channelTitle(d, 'B'), 'B')
  assert.deepEqual(readDraft(d), d)
  const page = gamePage(d, kit)
  assert.doesNotMatch(page, /未公开的中文|非公開の日本語|Door <one>/)
  const copy = importFile(page)
  assert.deepEqual(copy.channelNames, { A: { en: line.en, 'zh-CN': '', ja: '' } })
  assert.equal(d.channelNames.A.ja, '非公開の日本語')
  for (const channelNames of [
    { Q: line },
    { A: null },
    { A: { ...line, en: 'a\nb' } },
    { A: { ...line, en: 'x'.repeat(channelLimit + 1) } },
    JSON.parse('{"__proto__":{}}'),
    { A: { ...line, en: 3 } },
  ])
    assert.throws(() => readDraft({ ...d, channelNames }), /channelNames/)
})

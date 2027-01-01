/** @file 玩家网页、内部核对材料及其内容边界。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { unzipSync, strFromU8 } from 'fflate'
import { library } from './art-helper.mjs'
import { fresh } from '../src/maker/defaults.ts'
import { gamePage, importFile, preparePage } from '../src/maker/files.ts'
import { createChart } from '../src/chart/model.ts'
import { webPackage } from '../src/maker/publish/web.ts'
import { reviewPackage } from '../src/maker/publish/review.ts'
const kit = {
  version: 'test',
  script: 'console.log("ok")',
  font: btoa('font'),
  files: {
    'src/page.html': '<title>Title</title><!-- NOTICES --><!-- SCRIPT -->',
    'vendor/NOTICES.txt': 'MIT · OFL',
    'src/developer.ts': 'Developer only',
  },
}
const plugins = [{ name: '=1+1.mjs', code: 'throw new Error("not for execution")' }]
const hash = (v) => createHash('sha256').update(v).digest('hex')
function draft() {
  const d = fresh()
  d.multilingual = false
  d.lines.en.title = 'Private title'
  d.art = library()
  const art = d.art.sources[0]
  d.art.sources.push({ ...art, id: 'spare', name: 'Private sketch' })
  art.asset = { ...art.asset, credit: '@studio, "artist"' }
  d.waves[0].chart = { ...createChart(), credit: 'Studio 2' }
  return d
}

test('上传 ZIP 只有网页、署名和许可，入口字节等同普通导出，实际图集和插件正确署名', () => {
  const d = draft()
  const { zip } = webPackage(d, kit, plugins)
  assert.deepEqual(webPackage(d, kit, plugins).zip, zip)
  const files = unzipSync(zip)
  assert.deepEqual(Object.keys(files), ['index.html', 'CREDITS.txt', 'NOTICES.txt'])
  const html = strFromU8(files['index.html']),
    credits = strFromU8(files['CREDITS.txt'])
  assert.equal(html, gamePage(d, kit, plugins))
  assert.equal(importFile(html).art.sources.length, 1)
  assert.equal(strFromU8(files['NOTICES.txt']), kit.files['vendor/NOTICES.txt'])
  for (const s of ['Studio 2', '@studio, "artist"', '熊蜂', '=1+1.mjs', 'ProjectUltra test'])
    assert.ok(credits.includes(s))
  assert.doesNotMatch(html + credits, /Private sketch|Private title|Developer only/)
  assert.equal(d.art.sources.length, 2)
})
test('内部包按实际文件计算 SHA-256，CSV 不执行公式。清单不包含未选译文、草图或代码', async () => {
  const d = draft(),
    web = webPackage(d, kit, plugins)
  const zip = await reviewPackage(d, kit, plugins)
  const files = unzipSync(zip)
  const json = JSON.parse(strFromU8(files['manifest.json']))
  assert.equal(json.upload.sha256, hash(web.zip))
  assert.equal(json.upload.path, d.id + '-web.zip')
  assert.deepEqual(json.languages, ['zh-CN'])
  for (const row of json.web) {
    assert.equal(row.bytes, web.files[row.path].length)
    assert.equal(row.sha256, hash(web.files[row.path]))
  }
  assert.equal(strFromU8(files.SHA256SUMS), hash(web.zip) + '  ' + json.upload.path + '\n')
  const row = (k) => json.entries.find((r) => r.kind === k)
  assert.equal(row('art').sha256, hash(Buffer.from(d.art.sources[0].asset.pixels, 'base64')))
  assert.equal(row('font').sha256, hash('font'))
  assert.equal(row('module').sha256, hash(plugins[0].code))
  assert.equal(row('game').sha256, hash(JSON.stringify(web.data)))
  assert.equal(row('chart').credit, 'Studio 2')
  assert.deepEqual(json.uncredited, [])
  const csv = strFromU8(files['rights.csv'])
  assert.ok(csv.includes('"\'=1+1.mjs"'))
  assert.ok(csv.includes('"\'@studio, ""artist"""'))
  assert.equal(csv.trim().split('\n').length, json.entries.length + 1)
  for (const raw of Object.values(files))
    assert.doesNotMatch(strFromU8(raw), /Private sketch|Private title|Developer only|not for execution/)
})
test('本地缺少 Web Crypto 时继续生成清单，三语说明警告核实空署名和摘要', async () => {
  for (const locale of ['zh-CN', 'en', 'ja']) {
    const d = draft()
    d.locale = locale
    d.waves[0].chart = createChart()
    const files = unzipSync(await reviewPackage(d, kit, [], null))
    assert.equal(files.SHA256SUMS, undefined)
    const manifest = JSON.parse(strFromU8(files['manifest.json']))
    assert.equal(manifest.upload.sha256, null)
    assert.deepEqual(manifest.uncredited, [{ kind: 'chart', id: '1' }])
    assert.match(strFromU8(files['README.txt']), /Web Crypto/)
  }
})
test('审读表同样保护公式、控制符和多行文本。原文和词条定位仅在内部包提供', async () => {
  const d = draft()
  const value = '\u200b=2+3,"文"\n第 2 行'
  d.lines['zh-CN'].hello = value
  d.effect = 'plain'
  const files = unzipSync(await reviewPackage(d, kit, plugins))
  const script = JSON.parse(strFromU8(files['script.json']))
  assert.equal(script.text.find((t) => t.key === 'hello').raw, value)
  assert.deepEqual(script.languages, ['zh-CN'])
  assert.deepEqual(JSON.parse(strFromU8(files['manifest.json'])).script, {
    format: 'ultra.script/1',
    text: script.text.length,
    cues: script.cues.length,
  })
  for (const [field, path] of [
    ['text', 'text.csv'],
    ['cues', 'routes.csv'],
  ]) {
    const raw = strFromU8(files[path])
    assert.equal(raw.trim().split('\n').length, script[field].length + 1)
    assert.ok(raw.includes('"\'\u200b=2+3,""文"" 第 2 行"'))
  }
  assert.match(strFromU8(files['README.txt']), /script.json/)
})

test('波名随公开稿选择语言。全谱分享可保留其他语言，玩家页和内部审读不泄露未发译文', async () => {
  const d = draft()
  d.waves[0].mode = 'free'
  d.waves[0].names = { 'zh-CN': '渡船', en: 'Secret title', ja: '隠し題', 'pt-BR': 'Oculto' }
  const files = unzipSync(await reviewPackage(d, kit))
  const manifest = JSON.parse(strFromU8(files['manifest.json']))
  assert.equal(manifest.entries.find((x) => x.kind === 'chart').label, '渡船 · 自由移动')
  const html = gamePage(d, kit)
  assert.deepEqual(importFile(html).waves[0].names, { 'zh-CN': '渡船' })
  assert.doesNotMatch(html + strFromU8(files['script.json']), /Secret title|隠し題|Oculto/)
  assert.equal(d.waves[0].names.ja, '隠し題')
  d.multilingual = true
  const multilingual = preparePage(d, kit)
  const byLocale = Object.fromEntries(multilingual.alternatives)
  assert.match(byLocale.en, /Secret title · Free movement/)
  assert.match(byLocale.ja, /隠し題 · 自由移動/)
  const published = importFile(multilingual.html)
  assert.deepEqual(published.waves[0].names, { 'zh-CN': '渡船', en: 'Secret title', ja: '隠し題' })
})

/** @file 独立工具套件的边界、版本绑定、离线导航和复现性。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { readKit } from '../tools/creator/verify.mjs'
import { digest } from '../tools/creator/archive.mjs'
import { companions } from '../tools/companion/pack.mjs'
import { languages, labels } from '../tools/companion/text.mjs'
import { tourVersion } from '../tools/tour/plan.ts'

const text = (files, key) => Buffer.from(files.get(key)).toString('utf8')

test('空白工具只收录两个独立页面、目录、许可和校验表，重复构建逐字节一致', async () => {
  const { bytes, files } = await companions('0.1.0')
  assert.deepEqual([...files.keys()].sort(), [
    'LICENSE.txt',
    'Planner.html',
    'Recorder.html',
    'SHA256SUMS',
    'fflate.txt',
    'index.html',
  ])
  assert.ok(!text(files, 'Recorder.html').includes('id="included"'))
  assert.ok(!text(files, 'Planner.html').includes('id="starting-plan"'))
  assert.ok(!text(files, 'index.html').includes('Demo.html'))
  assert.deepEqual(bytes, (await companions('0.1.0')).bytes)
  for (const row of Object.values(labels)) {
    assert.equal(row.length, languages.length)
    assert.ok(row.every((line) => line.trim()))
  }
  await assert.rejects(() => companions('../0.1.0'), /版本/)
  await assert.rejects(() => companions('0.1.0', { game: Buffer.from('unrelated') }), /HTML/)
})
test('示范工具包含原网页、同一版的路线和安全显示的标题。拒绝跨版本打包', async () => {
  const game = Buffer.from('<head></head><main data-store="save"><canvas></canvas></main>')
  const name = '<x> & </a><script>oops()</script>'
  const route = {
    format: tourVersion,
    title: name,
    locale: 'zh-CN',
    steps: [{ frames: 5, chapter: '开始' }],
  }
  const { bytes } = await companions('0.1.0', { game, routes: [route] })
  const files = readKit(bytes, 'Tools-0.1.0')
  assert.equal(files.size, 9)
  assert.deepEqual(Buffer.from(files.get('Game.html')), game)
  assert.ok(text(files, 'index.html').includes('&lt;x&gt; &amp; &lt;/a&gt;'))
  assert.ok(!text(files, 'index.html').includes(name))
  const src = text(files, 'Demo.html').match(/id="included">([^<]+)<\/script>/)[1]
  const included = JSON.parse(src),
    plan = JSON.parse(text(files, 'Routes/01.json'))
  assert.deepEqual(included.routes, [plan])
  assert.deepEqual(Buffer.from(included.game, 'base64'), game)
  assert.equal(plan.sha256, digest(game))
  assert.equal(plan.title, name)
  await assert.rejects(
    () => companions('0.1.0', { game: Buffer.concat([game, Buffer.from(' ')]), routes: [plan] }),
    /SHA-256/,
  )
})

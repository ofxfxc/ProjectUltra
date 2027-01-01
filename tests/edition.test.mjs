/** @file 用真实底稿和最小发布模板核对命令行交付边界。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { unzipSync, strFromU8 } from 'fflate'
import { fresh } from '../src/maker/defaults.ts'
import { choose, edition, options, saveEdition } from '../tools/maker/edition.mjs'

const kit = {
  version: 'test',
  script: 'console.log("ok")',
  font: btoa('font'),
  reviewer: '<script type="application/json"><!-- RECORD --></script>',
  files: {
    'src/page.html': '<title>Title</title><!-- NOTICES --><!-- SCRIPT -->',
    'vendor/NOTICES.txt': 'MIT · OFL',
    'src/developer.ts': 'Developer only',
  },
}
const sha = (raw) => createHash('sha256').update(raw).digest('hex')
async function temp(t) {
  const root = await mkdtemp(join(tmpdir(), 'edition '))
  t.after(() => rm(root, { recursive: true, force: true }))
  return root
}
function storyline() {
  const d = fresh()
  d.multilingual = false
  d.locale = 'zh-CN'
  d.lines.en.title = 'private title'
  return d
}

test('导出参数限制来源、插件顺序与独立校验摘要', async () => {
  for (const args of [
    [],
    ['--draft='],
    ['--draft=a', '--draft=b'],
    ['--draft=a', '--example=AStitchShort'],
    ['--example=unknown'],
    ['--example=MoonBowl', '--out='],
    ['--example=MoonBowl', '--expect=x'],
    ['--draft=one', '--run'],
  ])
    assert.throws(() => options(args))
  const opts = options(['--example=MoonBowl', '--plugin=2.mjs', '--plugin=1.js'])
  assert.deepEqual(opts.plugin, ['2.mjs', '1.js'])
  assert.equal((await choose(options(['--example=MoonBowl']))).story.id, 'pier-0900000000000009')
})

test('导出拒绝旧网页、无效文档和重复名称的插件', async (t) => {
  const dir = await temp(t)
  const path = join(dir, '我的剧本.json')
  const input = (...extra) => choose(options(['--draft=' + path, ...extra]))
  for (const bad of [
    Buffer.from([0x7b, 0xff]),
    '{',
    '{}',
    '<html><script>never()</script></html>',
    '',
  ]) {
    await writeFile(path, bad)
    await assert.rejects(input())
  }
  await writeFile(path, JSON.stringify(storyline()))
  const script = join(dir, 'pack.mjs')
  await writeFile(script, 'throw new Error("never run")')
  await assert.rejects(input('--plugin=' + script, '--plugin=' + join(dir, 'pack.MJS')), /重复/)
  await assert.rejects(input('--plugin=' + path), /Invalid plugin/)
  await assert.rejects(input('--plugin=' + dir), /常规文件/)
  await writeFile(script, Buffer.from([0xfe]))
  await assert.rejects(input('--plugin=' + script))
})

test('仅显式选择的模块进入成品。原始底稿指纹、公开网页包和逐项凭据可相互复核', async (t) => {
  const dir = await temp(t)
  const draft = join(dir, '夜色.json')
  const module = join(dir, '昼.mjs')
  const code = '\ufeffthrow new Error("module, not loaded")\n'
  const data = '\ufeff' + JSON.stringify(storyline(), null, 2)
  await writeFile(draft, data)
  await writeFile(module, code)
  await writeFile(join(dir, 'secret.mjs'), 'unselected.js')
  const sel = await choose(options(['--draft=' + draft, '--plugin=' + module]))
  assert.equal(sel.plugins[0].code, code)
  const pack = await edition(sel, kit)
  assert.equal(pack.receipt.draft, sha(data))
  assert.deepEqual(pack.receipt.plugins, [{ name: '昼.mjs', sha256: sha(code) }])
  const stable = await edition(sel, kit, pack.receipt.web.sha256)
  assert.deepEqual(stable.entries, pack.entries)
  await assert.rejects(edition(sel, kit, '0'.repeat(64)), /预期不符/)
  const out = await saveEdition(dir, pack)
  const second = await saveEdition(dir, pack)
  assert.notEqual(out, second)
  assert.deepEqual(await readdir(join(out, 'Upload')), [pack.receipt.web.path])
  const files = unzipSync(await readFile(join(out, 'Upload', pack.receipt.web.path)))
  assert.deepEqual(Object.keys(files), ['index.html', 'CREDITS.txt', 'NOTICES.txt'])
  const page = strFromU8(files['index.html'])
  assert.ok(page.includes('module, not loaded'))
  assert.doesNotMatch(page, /unselected\.js|private title|Developer only|夜色\.json/)
  assert.equal(await readFile(join(out, 'Play', 'index.html'), 'utf8'), page)
  assert.equal(
    sha(await readFile(join(out, 'Internal', pack.receipt.review.path))),
    pack.receipt.review.sha256,
  )
  assert.ok(
    (await readFile(join(out, 'Internal', 'Review.html'), 'utf8')).includes(pack.receipt.web.sha256),
  )
  for (const item of (await readFile(join(out, 'SHA256SUMS'), 'utf8')).trimEnd().split('\n')) {
    const [digest, file] = item.split('  ')
    assert.equal(sha(await readFile(join(out, file))), digest)
  }
})
test('发布中断不会覆盖已有文件或向目标目录外写入', async (t) => {
  const dir = await temp(t)
  const out = join(dir, 'results')
  await mkdir(out)
  await writeFile(join(out, 'keep'), 'hello')
  for (const path of [
    '../escape',
    'Play/../../escape',
    'Play\\unsafe',
    '/abs.json',
    'Play/.',
    'Upload/name..zip',
  ]) {
    const entries = new Map([
      ['Play/index.html', Buffer.from('first')],
      [path, Buffer.from('failure')],
    ])
    await assert.rejects(saveEdition(out, { entries }), /文件名/)
    assert.deepEqual(await readdir(out), ['keep'])
  }
  assert.equal(await readFile(join(out, 'keep'), 'utf8'), 'hello')
})

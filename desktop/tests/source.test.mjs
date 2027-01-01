/** @file 桌面工具的输入范围、脚本摘要和 ZIP 完整性边界。所有输入均为内存合成夹具。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { zipSync } from 'fflate'
import { inspect, load, publicFiles, digest } from '../src/source.ts'

const js = 'window.ready=true\n'
const hash = (s) => createHash('sha256').update(s).digest('base64')
const page = (body) =>
  Buffer.from('<!doctype html><title>港湾 &amp; 夜</title><main><canvas></canvas></main>' + body)
const doc = page('<script type="application/json">{"title":"intro"}</script><script>' + js + '</script>')
const files = {
  'index.html': doc,
  'CREDITS.txt': Buffer.from('Credit'),
  'NOTICES.txt': Buffer.from('License'),
}

test('only inline code is approved, after HTML line ending and entity handling', () => {
  const raw = page(
    '<script type="application/json">{}</script><script>window.ready=true\r\n</script><script type="module">' +
      js +
      '</script>',
  )
  assert.deepEqual(inspect(raw), { title: '港湾 & 夜', sha256: digest(raw), scripts: [hash(js)] })
  for (const input of [
    Buffer.from([0xc3, 0xff]),
    Buffer.from('<script>1</script>'),
    page('<main></main><script>1</script>'),
    page('<script type="application/json">{}</script>'),
    page('<script src="game.js"></script>'),
    page('<script>1</script><base href=".">'),
    page('<script>1</script><iframe srcdoc=""></iframe>'),
    page('<script>1</script><webview></webview>'),
    page(Array.from({ length: 65 }, (_, i) => '<script>' + i + '</script>').join('')),
  ])
    assert.throws(() => inspect(input))
})

test('gzip starter includes both hashes without granting eval or executing the source', () => {
  const inner = 'throw new Error("do not run during packaging")'
  const boot = (data) => '(async function boot() {})("' + data + '")'
  const player = (code) => page('<script data-pack="gzip">' + code + '</script>')
  const packed = boot(gzipSync(inner).toString('base64'))
  assert.deepEqual(inspect(player(packed)).scripts, [hash(packed), hash(inner)])
  for (const data of ['garbage', 'H4sI', 'H4sI$$', gzipSync('').toString('base64')])
    assert.throws(() => inspect(player(boot(data))))
  assert.throws(() => inspect(page('<script data-pack="auto">abc</script>')))
})

test('both ZIP methods work and cannot add a draft, review, symlink or translated path', () => {
  for (const level of [0, 8]) {
    const f = publicFiles(zipSync(files, { level }))
    assert.deepEqual([...f.keys()], ['index.html', 'NOTICES.txt', 'CREDITS.txt'])
    for (const [key, bytes] of Object.entries(files)) assert.deepEqual(Buffer.from(f.get(key)), bytes)
  }
  const bad = [
    {},
    { 'index.html': doc },
    { ...files, 'NOTICES.txt': new Uint8Array() },
    { ...files, 'CREDITS.txt': new Uint8Array([0xc3, 0x28]) },
    { ...files, 'index.html': [doc, { attrs: 0xa1ff0000 }] },
    ...['draft.json', 'Review.html', '../local', 'd/index.html', '/index.html', 'INDEX.HTML'].map(
      (n) => ({ ...files, [n]: doc }),
    ),
  ]
  for (const entries of bad) assert.throws(() => publicFiles(zipSync(entries)))
  assert.throws(() => publicFiles(new Uint8Array([1, 2, 3])))
})

test('input choice is exclusive and unrelated files next to the player stay out', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'test-game-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const html = join(root, 'a.html'),
    web = join(root, 'game.zip'),
    data = zipSync(files)
  await writeFile(html, doc)
  await writeFile(web, data)
  await writeFile(join(root, 'private.txt'), 'Never copy me')
  for (const pair of [[], [html, web], [root], [web], [undefined, html]])
    await assert.rejects(load(...pair))
  const single = await load(html),
    pack = await load(undefined, web)
  assert.equal(single.files.size, 1)
  assert.equal(pack.files.size, 3)
  assert.equal(single.source, digest(doc))
  assert.equal(pack.source, digest(data))
  assert.deepEqual(single.info, pack.info)
})

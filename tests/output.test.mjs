/** @file 独立工程和主项目使用同一套 CLI、体积报告及无损压缩校验。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { brotliDecompressSync, gunzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { outputOptions, optimization, inlineScript, emitPage } from '../starter/output.mjs'

test('构建开关可独立组合，调试优先，拒绝错误参数', async () => {
  const base = outputOptions([])
  assert.equal(base.minify, 'full')
  assert.equal(base.inline, 'plain')
  assert.equal(base.precompress, 'none')
  assert.equal(optimization(base, true).minify, false)
  const bare = optimization(outputOptions(['--minify=off', '--shaking=off']))
  assert.equal(bare.minify, false)
  assert.equal(bare.treeShaking, false)
  const safe = optimization(outputOptions(['--minify=safe', '--report']))
  assert.equal(safe.keepNames, true)
  assert.equal(safe.metafile, true)
  const result = await build({
    ...safe,
    write: false,
    bundle: true,
    format: 'iife',
    stdin: { contents: 'class Hero{}; globalThis.testName = Hero.name;' },
  })
  assert.match(result.outputFiles[0].text, /Hero/)
  for (const args of [
    ['--minify=typo'],
    ['--outdir='],
    ['--serve', '--inline=gzip'],
    ['--missing'],
    ['--precompress=zstd'],
  ]) {
    assert.throws(() => outputOptions(args))
  }
})

test('普通版保留字符串大小写，自动模式计入解码开销，大型内联脚本解压后逐字节一致', () => {
  const source = 'const hero="友だち✨</ScRiPt>";\n'
  const plain = inlineScript(source)
  assert.equal(plain, '<script>const hero="友だち✨<\\/ScRiPt>";\n</script>')
  assert.equal(inlineScript(source, 'auto'), plain)
  for (const code of [source, source.repeat(4800)]) {
    const script = inlineScript(code, code === source ? 'gzip' : 'auto')
    assert.equal((script.match(/<\/script>/gi) ?? []).length, 1)
    const encoded = script.match(/\("([A-Za-z0-9+/=]+)"\)<\/script>$/)[1]
    assert.deepEqual(gunzipSync(Buffer.from(encoded, 'base64')), Buffer.from(code))
    if (code !== source) assert.ok(Buffer.byteLength(script) < Buffer.byteLength(code))
  }
})

test('站点旁路压缩可关闭，同时输出时两种文件都与原单页逐字节相同', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'ultra-web-'))
  try {
    const path = join(folder, 'story.html')
    const raw = '<!doctype html><title>普通版 😺</title>' + inlineScript('alert("a")')
    const profile = outputOptions(['--outdir', folder])
    await emitPage('story.html', raw, profile)
    assert.deepEqual(await readdir(folder), ['story.html'])
    const meta = {
      outputs: {
        bundle: {
          inputs: { 'src/project.ts': { bytesInOutput: 12 }, 'src/scene.ts': { bytesInOutput: 220 } },
        },
      },
    }
    await emitPage('story.html', raw, { ...profile, report: true, precompress: 'both' }, meta)
    assert.deepEqual(await readFile(path), Buffer.from(raw))
    assert.deepEqual(gunzipSync(await readFile(path + '.gz')), Buffer.from(raw))
    assert.deepEqual(brotliDecompressSync(await readFile(path + '.br')), Buffer.from(raw))
    const report = JSON.parse(await readFile(path + '.report.json', 'utf8'))
    assert.equal(report.sizes[path], Buffer.byteLength(raw))
    assert.deepEqual(Object.keys(report.included), ['src/scene.ts', 'src/project.ts'])
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
})

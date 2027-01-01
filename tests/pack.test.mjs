/** @file 在两份权限不同、源码相同的目录打包，验证没有改动源文件。 */
import { groups, modules as entries, styleFiles, aliases } from '../tools/modules.mjs'
import manifest from '../package.json' with { type: 'json' }
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { chmod, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

test('工具链和发布包使用相同的公开入口与声明', () => {
  assert.deepEqual([...manifest.files].sort(), entries.map((k) => 'dist/' + k).sort())
  assert.equal(Object.keys(manifest.exports).length, entries.length + Object.keys(styleFiles).length)
  for (const [name, file] of Object.entries(styleFiles)) {
    assert.equal(aliases[name], './src/' + file)
    assert.equal(manifest.exports[name.replace(/^project-ultra/, '.')], './dist/' + file)
  }
  for (const key of entries) {
    const spec = groups[key][0].replace(/^project-ultra/, '.')
    assert.deepEqual(manifest.exports[spec], {
      types: './dist/' + key + '/index.d.ts',
      import: './dist/' + key + '/index.js',
    })
  }
})

const modulePath = new URL('../tools/npm.mjs', import.meta.url).href
test('分发库内文件模式一致，归档和模板锁定值不依赖检出权限', async () => {
  const root = await mkdtemp(join(tmpdir(), 'ultra pack test '))
  try {
    async function pack(mode) {
      const cwd = join(root, mode.toString(8))
      await mkdir(cwd)
      const modules = entries.map((name) => 'dist/' + name)
      const write = async (file, body) => {
        await writeFile(join(cwd, file), body)
        await chmod(join(cwd, file), mode)
      }
      for (const name of modules) {
        await mkdir(join(cwd, name), { recursive: true })
        await write(name + '/index.js', 'export const n=1')
        await write(name + '/index.d.ts', 'export declare const n=1')
      }
      await write('README.md', 'Short description')
      await write('LICENSE', 'Test license')
      await write('extra.txt', 'not-included-in-output')
      await write(
        'package.json',
        JSON.stringify({
          name: 'test-pack',
          version: '0.1.0',
          files: modules,
          scripts: { prepack: 'exit 1' },
        }),
      )
      const before = (await stat(join(cwd, 'LICENSE'))).mode
      execFileSync(
        process.execPath,
        [
          '--input-type=module',
          '-e',
          'import {packTo} from ' + JSON.stringify(modulePath) + ';await packTo("out dir")',
        ],
        { cwd },
      )
      assert.equal((await stat(join(cwd, 'LICENSE'))).mode, before)
      return readFile(join(cwd, 'out dir/test-pack-0.1.0.tgz'))
    }
    const a = await pack(0o600),
      b = await pack(0o644)
    assert.ok(a.equals(b))
    const tar = gunzipSync(a)
    assert.ok(tar.includes('package/dist/engine/index.js'))
    assert.ok(!tar.includes('not-included-in-output'))
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

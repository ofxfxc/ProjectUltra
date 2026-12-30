/** @file 独立工程按明确的清单读取插件，只解析语法，不执行源码。 */
import { mkdtemp, mkdir, writeFile, rm, symlink, copyFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import test from 'node:test'
import { readModules } from '../starter/modules.mjs'

async function prepare(t) {
  const root = await mkdtemp(join(tmpdir(), 'ultra-modules-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  await mkdir(join(root, 'plugins'))
  const add = (name, code) => writeFile(join(root, 'plugins', name), code)
  const manifest = (names) => writeFile(join(root, 'plugins.json'), JSON.stringify(names))
  return { root, add, manifest }
}

test('独立构建器只按指定次序原样嵌入文件，不执行 Node 中的第三方代码', async (t) => {
  const { root, add, manifest } = await prepare(t)
  const code =
    '// License\nthrow Error("do not execute")\nexport default {id:"sample",api:1,setup(){}}\n'
  await add('unused.js', '!')
  await add('雨声.js', code)
  await copyFile('addons/intercom.mjs', join(root, 'plugins/intercom.mjs'))
  assert.deepEqual(await readModules(root), [])
  await manifest(['intercom.mjs', '雨声.js'])
  const files = await readModules(root)
  assert.deepEqual(
    files.map((f) => f.name),
    ['intercom.mjs', '雨声.js'],
  )
  assert.equal(files[1].code, code)
})

test('缺失文件、跨目录、重复、语法和缺少 default 在发布之前报错', async (t) => {
  const { root, add, manifest } = await prepare(t)
  await add('ok.js', 'export default {}')
  await add('bad.js', 'export const x=1')
  await add('syntax.js', 'export default { ')
  await add('link.mjs', 'import "./ok.js";export default {}')
  await add('remote.mjs', 'import x from "https://example.invalid/no.mjs";export default x')
  if (process.platform !== 'win32') await symlink('ok.js', join(root, 'plugins/proxy.js'))
  for (const names of [
    {},
    [true],
    ['../ok.js'],
    ['C:\\ok.js'],
    ['absent.js'],
    ['ok.js', 'ok.js'],
    ['syntax.js'],
    ['bad.js'],
    ['link.mjs'],
    ['remote.mjs'],
    ['proxy.js'],
  ]) {
    await manifest(names)
    await assert.rejects(() => readModules(root), undefined, JSON.stringify(names))
  }
})

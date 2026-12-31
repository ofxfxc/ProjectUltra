/** @file 用导出后的相对路径检查每个源码模块。模板、引擎和单页入口有独立装配步骤。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { posix, join } from 'node:path'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { aliases } from '../tools/modules.mjs'
import { projectSources } from '../tools/maker/sources.mjs'

test('工程收录嵌套的玩法模块，所有相对导入在独立目录内可解析', async () => {
  const files = await projectSources()
  assert.ok(files['src/lens/read.ts'])
  assert.match(files['src/lens/model.ts'], /from 'project-ultra'/)
  assert.match(files['src/lens/read.ts'], /from 'project-ultra\/kit'/)
  assert.ok(!files['src/entry.ts'])
  for (const [file, text] of Object.entries(files)) {
    for (const [, spec] of text.matchAll(/(?:from |import\s*\(|import\s+)['"]([^'"]+)['"]/g)) {
      if (!spec.startsWith('.')) {
        assert.ok(Object.hasOwn(aliases, spec), file + ' → ' + spec)
        continue
      }
      const link = posix.join(posix.dirname(file), spec)
      assert.ok(link === 'src/messages.ts' || Object.hasOwn(files, link), file + ' → ' + link)
    }
  }
})

test('源码出口按语法处理类型、动态导入和重导出，打包时定位私有模块与缺件', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'ultra-exports-'))
  t.after(() => rm(root, { force: true, recursive: true }))
  await mkdir(join(root, 'rules'))
  const file = join(root, 'rules', 'main.ts')
  await writeFile(join(root, 'kit.ts'), 'export interface Lamp {}')
  const input = [
    '// from "../../../player/styles.ts"',
    'const line = "../../../player/index.ts"',
    'import type { Game } from /* comment */ "../../../engine/index.ts"',
    'export { styles } from "../../../player/index.ts"',
    'type F = import("../kit.ts").Lamp',
    'type W = import("../../../engine/index.ts").World',
    'const open = () => import( "../../../kit/index.ts" )',
    'import "../../../../starter/src/messages.ts"',
  ]
  await writeFile(file, input.join('\n'))
  const result = await projectSources(root)
  assert.deepEqual(result['src/rules/main.ts'].split('\n'), [
    ...input.slice(0, 2),
    'import type { Game } from /* comment */ "project-ultra"',
    'export { styles } from "project-ultra/player"',
    input[4],
    'type W = import("project-ultra").World',
    'const open = () => import( "project-ultra/kit" )',
    'import "../messages.ts"',
  ])
  for (const invalid of ['../../../player/styles.ts', './hidden.ts', 'project-ultra/secret', 'other']) {
    await writeFile(file, '// 模板\nimport "' + invalid + '"')
    await assert.rejects(
      projectSources(root),
      (e) => e.message.includes('src/rules/main.ts:2') && e.message.includes(invalid),
    )
  }
  await writeFile(file, 'const open=()=>import(data)')
  await assert.rejects(projectSources(root), /字符串常量/)
})

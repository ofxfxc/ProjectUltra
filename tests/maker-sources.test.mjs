/** @file 用导出后的相对路径检查每个源码模块。模板、引擎和单页入口有独立装配步骤。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { posix } from 'node:path'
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

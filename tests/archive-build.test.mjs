/** @file 从文件内容重建发布附件。不同的时间、文件创建顺序与路径不影响字节。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtemp, writeFile, utimes, mkdir, rm, symlink } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { unzipSync, strFromU8 } from 'fflate'
import { archive } from '../tools/maker/archive.mjs'

test('发布模板 ZIP 的摘要不依赖文件时间和遍历顺序，解包保留隐藏文件和非拉丁字母', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'ultra-zip-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const [a, b] = await Promise.all(
    [0, 1].map(async (i) => {
      const dir = join(root, String(i))
      await mkdir(join(dir, '图集'), { recursive: true })
      const names = ['.gitignore', '图集/a.json', '图集/星.png']
      for (const name of i ? names : names.reverse()) {
        const path = join(dir, name)
        await writeFile(path, name)
        await utimes(path, 1000 + i * 100, 1000 + i * 100)
      }
      return archive(dir, i ? ['图集', '.gitignore'] : undefined)
    }),
  )
  assert.deepEqual(a, b)
  const data = unzipSync(a)
  assert.deepEqual(Object.keys(data), ['.gitignore', '图集/a.json', '图集/星.png'])
  for (const [path, contents] of Object.entries(data)) assert.equal(strFromU8(contents), path)
  await assert.rejects(archive(root, ['../escape']))
  await assert.rejects(archive(root, ['0', '0']))
  if (process.platform !== 'win32') {
    await symlink(join(root, '0'), join(root, 'link'))
    await assert.rejects(archive(root))
  }
})

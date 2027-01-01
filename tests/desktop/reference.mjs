/** @file 仅从已核对的公开网页包提取桌面测试对象。旧版本只在独立的开发运行时内写入存档。 */
import { copyFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'
import { load } from '../../desktop/src/source.ts'
import { fingerprint } from '../../desktop/src/files.ts'

const samples = [
  {
    input: 'v0.19.0',
    version: '1.1.0',
    digest: '3a6afbb965fb4fc02525acf232e17a4e7c78f78480ff27002bc87af5610f966d',
    player: 'fa44da91a6b1c3f62e3c9ecf32211e9d13a52cec3c337e28f39bb8b5c89d6390',
  },
  {
    input: 'v0.20.1',
    version: '1.2.0',
    digest: '21c311c33f7501a98c13fd90270bebda91c72f8da13ac80d964f7af208af06d9',
    player: '6f836e05c7570ba053e534921c1d84ca306cd7232d1cc2c04eedb3d0570a90b8',
  },
]

/** @brief 复制后先核对整个 ZIP，再读包。只认内容，不从文件名推测版本。 */
export async function reference(path, folder, name) {
  const web = join(folder, name)
  await copyFile(resolve(path), web)
  const hash = await fingerprint(web)
  const sample = samples.find((s) => s.digest === hash)
  assert.ok(sample, '请使用 v0.19.0 或 v0.20.1 原始 AStitchShort-Web.zip')
  return { ...sample, web }
}

/** @brief 用已核对的上一版网页、署名和脚本清单替换独立测试副本中的资源。保持相同的应用 ID 和宿主。 */
export async function installPrevious(dir, identity, previous) {
  const { files, info, source } = await load(undefined, previous.web)
  assert.equal(source, previous.digest)
  assert.equal(info.sha256, previous.player)
  for (const [name, data] of files) await writeFile(join(dir, name), data)
  return {
    ...identity,
    version: previous.version,
    sha256: info.sha256,
    scripts: info.scripts,
    name: info.title,
  }
}

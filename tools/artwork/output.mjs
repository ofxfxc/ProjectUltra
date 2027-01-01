/** @file 每次绘制使用新的私有工作目录。所有画幅成功后一次性移动目录。 */
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { notices } from '../notices.mjs'
import { album } from './album.mjs'
import { render } from './render.mjs'

/** @brief 成品只含图片、核对记录与内置许可。入口及本机来源路径不写入。 */
export async function publishArtwork(browser, entry, only, root) {
  await mkdir(root, { recursive: true, mode: 0o700 })
  const dir = await mkdtemp(join(root, 'artwork-'))
  const pending = join(dir, '.draw')
  const finished = join(dir, 'Review')
  const inventory = []
  const rows = []
  const add = async (file, data) => {
    await writeFile(join(pending, file), data, { flag: 'wx', mode: 0o600 })
    const hash = createHash('sha256').update(data).digest('hex')
    inventory.push(hash + '  ' + file)
    return hash
  }
  try {
    await mkdir(pending)
    await render(browser, entry, only, async (job, bytes) => {
      await mkdir(join(pending, job.surface), { recursive: true })
      const sha256 = await add(job.file, bytes)
      rows.push({ ...job, bytes: bytes.length, sha256 })
    })
    const list = { format: 'ultra.artwork/1', browser: browser.version(), images: rows }
    await add('artwork.json', JSON.stringify(list, null, 2) + '\n')
    await add('index.html', await album(rows))
    await add('NOTICES.txt', await notices())
    await add('SHA256SUMS', inventory.sort().join('\n') + '\n')
    await rename(pending, finished)
    return { dir: finished, rows }
  } catch (error) {
    await rm(dir, { recursive: true, force: true })
    throw error
  }
}

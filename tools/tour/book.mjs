/** @file 多路线报告共享的输出。只有所有相册就绪后才签出整本的校验清单。 */
import { mkdir, mkdtemp, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { digest } from './runner.mjs'

const options = { flag: 'wx', mode: 0o600 }

/** @brief 每次运行在独立目录中工作。相册和文件名由工具分配，不从玩家文件或作者标题取路径。 */
export async function book(root, prefix) {
  await mkdir(root, { recursive: true, mode: 0o700 })
  const dir = await mkdtemp(join(root, prefix + '-'))
  const sums = []
  return {
    dir,
    async add(file, bytes) {
      await writeFile(join(dir, file), bytes, options)
      sums.push(digest(bytes) + '  ' + file)
    },
    async include(album, name) {
      const dest = join(dir, name)
      await rename(album, dest)
      const checksum = await readFile(join(dest, 'SHA256SUMS'))
      sums.push(digest(checksum) + '  ' + name + '/SHA256SUMS')
      for (const line of checksum.toString().trimEnd().split('\n'))
        sums.push(line.replace('  ', '  ' + name + '/'))
    },
    publish() {
      return writeFile(join(dir, 'SHA256SUMS'), sums.sort().join('\n') + '\n', options)
    },
  }
}

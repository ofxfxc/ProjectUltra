/** @file 发给创作者的 ZIP 固定时间、顺序、权限。忽略操作系统的目录枚举顺序。 */
import { lstat, readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { zipSync } from 'fflate'

/** @brief 只收录调用者指定的普通文件及子目录，不跟随符号链接。传空数组会得到空包。 */
export async function archive(folder, names) {
  const files = new Map()
  async function take(relative) {
    if (
      !relative ||
      /[\0-\x1f\\:]/.test(relative) ||
      relative.split('/').some((part) => !part || part === '.' || part === '..')
    )
      throw Error('压缩包文件名无效 ' + relative)
    const path = join(folder, relative)
    const stats = await lstat(path)
    if (stats.isDirectory()) {
      for (const child of await readdir(path)) await take(relative + '/' + child)
      return
    }
    if (!stats.isFile() || files.has(relative)) throw Error('不是单一常规文件 ' + relative)
    const binary = /\.(tgz|zip|png|woff2)$/i.test(relative)
    files.set(relative, [await readFile(path), { level: binary ? 0 : 6 }])
  }
  for (const name of names ?? (await readdir(folder))) {
    if (name.includes('/')) throw Error('只可指定顶层文件或目录 ' + name)
    await take(name)
  }
  return zipSync(Object.fromEntries([...files.keys()].sort().map((key) => [key, files.get(key)])), {
    mtime: new Date(2000, 0, 1),
  })
}

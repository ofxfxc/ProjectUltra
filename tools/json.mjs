/** @file 导入工具共用的 JSON 读取与整表替换。 */
import { mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { format, resolveConfig } from 'prettier'

/** @brief 和浏览器的操作录像、翻译读入保持相同的文件上限。 */
export async function inputJSON(path) {
  const data = await readFile(path)
  if (data.byteLength > 2 * 1024 * 1024) throw RangeError(path + ' 大于 2 MiB')
  return JSON.parse(data.toString('utf8').replace(/^\uFEFF/, ''))
}

/** @brief 成功生成完整的新登记表后才替换原文件。 */
export async function replaceJSON(destination, data) {
  const config = await resolveConfig('package.json')
  const contents = await format(JSON.stringify(data), { ...config, parser: 'json' })
  const folder = await mkdtemp(destination + '.tmp-')
  const temporary = join(folder, 'data.json')
  try {
    await writeFile(temporary, contents, { flag: 'wx' })
    await rename(temporary, destination)
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}

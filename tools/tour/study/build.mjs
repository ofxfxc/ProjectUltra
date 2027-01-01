/** @file 对照已完成的独立测量。不打开玩家网页，不执行输入中的脚本。 */
import { createHash } from 'node:crypto'
import { lstat, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { localPage } from '../local-page.mjs'
import { study } from './analyze.ts'
import { results } from './outputs.ts'

const maxFile = 16 * 1024 * 1024

/** @brief 只扫描显式文件、相册本身或一级子目录。每一轮须有自己完整的 timings.json。 */
async function* sources(item) {
  if (!item) throw Error('缺少测量文件路径')
  const root = resolve(item)
  const info = await lstat(root)
  if (info.isFile()) {
    yield root
    return
  }
  if (!info.isDirectory()) throw Error('请选择测量文件或目录 ' + root)
  const entries = await readdir(root, { withFileTypes: true })
  if (entries.some((e) => e.name === 'timings.json')) {
    yield join(root, 'timings.json')
    return
  }
  let count = 0
  for (const e of entries
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort()) {
    const file = join(root, e, 'timings.json')
    // 跳过同层的无关目录，但不能忽略无法读取的文件。
    try {
      await lstat(file)
    } catch (error) {
      if (error.code === 'ENOENT') continue
      throw error
    }
    count++
    yield file
  }
  if (!count) throw Error('没有找到 timings.json ' + root)
}

export async function collect(before, after) {
  const set = study()
  let files = 0,
    bytes = 0
  for (const [side, paths] of Object.entries({ before, after })) {
    for (const path of paths)
      for await (const file of sources(path)) {
        const info = await lstat(file)
        bytes += info.size
        if (
          !info.isFile() ||
          info.size < 1 ||
          info.size > maxFile ||
          ++files > 256 ||
          bytes > maxFile * 8
        )
          throw Error('仅支持常规文件，单份不超过 16 MiB，合计不超过 128 MiB 和 256 份。')
        const raw = await readFile(file)
        if (raw.length !== info.size) throw Error('读取期间报告被修改 ' + file)
        let data
        try {
          data = JSON.parse(new TextDecoder('utf8', { fatal: true }).decode(raw))
        } catch {
          throw Error('无效的 UTF-8 JSON ' + file)
        }
        try {
          set.add(side, data, createHash('sha256').update(raw).digest('hex'))
        } catch (error) {
          throw Error(file + ' · ' + error.message)
        }
      }
  }
  return set.finish()
}

/** @brief 脚本只来自工具源码。测量文件中的文字通过 JSON 和 textContent 进入页面。 */
export const report = localPage(import.meta.url)

export async function writeStudy(out, input) {
  if (!out) throw Error('无效的输出目录')
  const page = await report(input)
  await mkdir(out, { recursive: true })
  const dir = await mkdtemp(join(out, 'study-'))
  try {
    for (const [name, value] of [
      ['index.html', page],
      ['runs.csv', results(input)],
      ['stages.csv', results(input, true)],
      ['study.json', JSON.stringify(input) + '\n'],
    ])
      await writeFile(join(dir, name), value, { flag: 'wx', mode: 0o600 })
    return dir
  } catch (error) {
    await rm(dir, { recursive: true, force: true })
    throw error
  }
}

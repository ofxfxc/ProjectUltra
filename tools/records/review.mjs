/** @file 在任意版本的程序核对清单旁生成不含代码正文的独立贡献核对页。 */
import { lstat, readFile, writeFile, mkdir, mkdtemp } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { join } from 'node:path'
import { reviewPage } from './review/build.mjs'
import { recordScope } from './scopes.mjs'
import { gather } from './files.mjs'
import { sourcePages, ranges } from './pages.mjs'

/** @brief 可从已冻结的核对稿导入目录，也可读取当前工作区。 */
async function select(manifest, scope) {
  if (manifest !== undefined) {
    if (scope !== undefined) throw Error('请单独使用 --manifest 或 --scope')
    const file = await lstat(manifest)
    if (!file.isFile() || !file.size || file.size > 16 * 1024 * 1024)
      throw Error('请选择 16 MiB 内的 manifest.json 文件')
    return JSON.parse(new TextDecoder('utf8', { fatal: true }).decode(await readFile(manifest)))
  }
  const product = recordScope(scope)
  const { info, sheets } = await gather(product.id)
  const source = sourcePages(sheets)
  return {
    ...info,
    title: product.name + ' V' + info.version,
    programFiles: sheets.length,
    pages: source.entries.map(ranges),
  }
}
async function emit() {
  const string = { type: 'string' }
  const {
    values: { scope, manifest, out, help },
  } = parseArgs({
    options: {
      scope: string,
      manifest: string,
      out: { type: 'string', default: 'dist' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (help)
    return console.log(
      'npm run records:review -- [--scope=engine | --scope=editor | --manifest=manifest.json] [--out=dist]',
    )
  const { data, page } = await reviewPage(await select(manifest, scope))
  if (!out) throw Error('请提供输出目录')
  await mkdir(out, { recursive: true })
  if (!(await lstat(out)).isDirectory()) throw Error('请选择真实目录')
  const dir = await mkdtemp(join(out, 'contributions-' + data.scope + '-' + data.version + '-'))
  const path = join(dir, 'Review.html')
  await writeFile(path, page, { flag: 'wx' })
  console.log(path)
  console.log(data.title + ' · ' + data.files.length + ' 个核对项 · 只供内部核对')
}
emit().catch((error) => {
  console.error(
    error.message === 'invalid'
      ? '程序清单格式无效。请使用 records 生成的 manifest.json。'
      : error.message,
  )
  process.exitCode = 1
})

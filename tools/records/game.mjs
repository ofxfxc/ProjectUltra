/** @file 对独立游戏生成本地核对底表，不自动把共用模板排成新增程序申请稿。 */
import { mkdir, mkdtemp, lstat, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { history, historyFiles, layers } from './game/history.mjs'
import { gamePair } from './game/scan.mjs'
import { reviewPage } from './review/build.mjs'
import { table } from './review/export.ts'
import { words } from './review/language.ts'

async function emit() {
  const string = { type: 'string' }
  const {
    values: { project, base, prior = [], out, help },
  } = parseArgs({
    options: {
      project: string,
      base: string,
      prior: { type: 'string', multiple: true },
      out: { type: 'string', default: 'dist' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (help)
    return console.log(
      'npm run records:game -- --project=MyGame --base=OtherExport [--prior=OlderGame] [--out=dist]',
    )
  if (prior.length > 12 || prior.some((p) => !p)) throw Error('请指定至多 12 份旧游戏工程')
  const { current, manifest: result } = await gamePair(project, base, prior.length ? layers : undefined)
  const files = prior.length ? historyFiles(await history(current, prior)) : undefined
  const { data, page } = await reviewPage(result)
  if (!out) throw Error('请提供输出目录')
  await mkdir(out, { recursive: true })
  if (!(await lstat(out)).isDirectory()) throw Error('请选择真实目录')
  const folder = await mkdtemp(join(out, 'game-' + data.version + '-'))
  try {
    for (const [name, body] of Object.entries({
      'manifest.json': JSON.stringify(result, null, 2) + '\n',
      'Review.html': page,
      ...files,
      'Files.csv': table(data, new Map(), words('zh-CN')),
    }))
      await writeFile(join(folder, name), body, { flag: 'wx' })
  } catch (e) {
    await rm(folder, { recursive: true, force: true })
    throw e
  }
  if (files) console.log('历史工程 ' + prior.length + ' 份 · 请单独核对 History.csv 和 History.json')
  const { equal, different, new: added } = result.scripts
  console.log(join(folder, 'Review.html'))
  console.log(
    data.title +
      ' V' +
      data.version +
      ' · TypeScript 同路径相同 ' +
      equal +
      ' · 不同 ' +
      different +
      ' · 仅本版 ' +
      added,
  )
  console.log('按对照工程定位差异。请另核作者、许可和 AI 参与，不据此认定权属。')
  if (result.skipped || result.control.skipped)
    console.warn('清单外文件或目录请另查。当前 ' + result.skipped + ' · 对照 ' + result.control.skipped)
}
emit().catch((error) => {
  console.error(error.message === 'invalid' ? '独立工程文件名或清单格式无效' : error.message)
  process.exitCode = 1
})

/** @file 从已有相册做语言对照，无需打开玩家网页。 */
import { parseArgs } from 'node:util'
import { parallel } from './tour/locales/build.mjs'
const help =
  'npm run tour:locales -- --report=dir-a --report=dir-b [--report=dir-c ...] [--out=dist]\n输入同一玩家网页的 tour:verify 报告目录。退出码 2 表示回放中断或观察到了步骤末帧状态差异。'
async function run() {
  const { values: v } = parseArgs({
    options: {
      report: { type: 'string', multiple: true, default: [] },
      out: { type: 'string', default: 'dist' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (v.help) return console.log(help)
  if (!v.out || v.report.length < 2) throw Error(help)
  const { dir, data, failed } = await parallel(v.report, v.out)
  for (const r of data.routes)
    console.log(
      r.id,
      '对照',
      r.compared + '/' + r.steps,
      '· 状态差异',
      r.changed,
      '· 时长差异',
      r.waits,
      r.stopped ? '· 中断' : '',
    )
  console.log(dir + '/index.html')
  if (failed) process.exitCode = 2
}
run().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})

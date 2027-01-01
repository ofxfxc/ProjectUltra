/** @file 操作已知来源的本地玩家文件，按路线留下实机记录。 */
import { parseArgs } from 'node:util'
import { readFile, stat } from 'node:fs/promises'
import { openChrome } from './chrome.mjs'
import { readTour } from './tour/plan.ts'
import { record } from './tour/output.mjs'

const info =
  'npm run tour -- --html=game.html --route=steps.json [--out=dist] [--movie]\n请只运行自己制作或完全信任的本地玩家网页。'
async function load(file, max) {
  const meta = await stat(file)
  if (!meta.isFile() || meta.size > max) throw new Error('不是文件或文件过大 · ' + file)
  return readFile(file)
}
async function main() {
  const { values: v } = parseArgs({
    options: {
      route: { type: 'string' },
      html: { type: 'string' },
      out: { type: 'string', default: 'dist' },
      movie: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (v.help) return console.log(info)
  if (!v.route || !v.html || !v.out) throw new Error(info)
  const plan = readTour(
    JSON.parse((await load(v.route, 4 * 1024 ** 2)).toString('utf8').replace(/^\uFEFF/, '')),
  )
  const html = await load(v.html, 64 * 1024 ** 2)
  const browser = await openChrome()
  try {
    const { dir, run } = await record(browser, html, plan, v.out, {
      movie: v.movie,
      progress({ index, step, to }) {
        if (step.chapter)
          console.log(index + ' / ' + plan.steps.length + ' · ' + step.chapter + ' · ' + to + 'f')
      },
    })
    console.log(dir + '/index.html')
    if (run.error) throw new Error(run.error)
    console.log(
      plan.title +
        ' · ' +
        run.frame +
        ' 帧 · ' +
        run.shots.length +
        ' 张原图 · ' +
        run.changes.length +
        ' 次状态记录',
    )
  } finally {
    await browser.close()
  }
}
main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})

/** @file 对一份导出顺序运行多条路线。每条从独立浏览器上下文启动，断言失败时保留诊断并继续下一条。 */
import { timeline as createTimeline } from '../timeline/build.mjs'
import { book } from '../book.mjs'
import { localPage } from '../local-page.mjs'
import { digest } from '../runner.mjs'
import { record } from '../output.mjs'
import { lockRoutes } from '../attachments.mjs'
import { review, checkRows, tables } from './summary.ts'

const page = localPage(import.meta.url)

/** @brief 先校验整组输入，再启动任何游戏。异常退出的目录没有整组校验清单。 */
export async function verify(
  browser,
  html,
  raw,
  root,
  { words = false, movie = false, timeline = false, notify = () => {} } = {},
) {
  if (words && movie) throw Error('文字核对和录像需要分别运行')
  const routes = lockRoutes(html, raw)
  if (!routes.length) throw Error('需要至少一条路线')
  const { dir, add, include, publish } = await book(root, 'verify')
  const data = { format: 'ultra.verify/1', html: digest(html), browser: browser.version(), routes: [] }
  const sequence = timeline ? createTimeline(data.html) : undefined
  const checks = []
  try {
    for (const [i, plan] of routes.entries()) {
      const id = String(i + 1).padStart(2, '0')
      const result = await record(browser, html, plan, dir, {
        words,
        movie,
        progress({ index, step, to }) {
          if (step.chapter) notify({ id, index, frame: to })
        },
      })
      const r = review(id, plan, result.run, result.words)
      sequence?.append(r, result.run)
      checks.push(...checkRows(id, plan, result.run))
      await include(result.dir, id)
      data.routes.push(r)
      notify({ id, route: r })
    }
    const csv = tables(data, checks)
    await add('routes.csv', csv.routes)
    await add('checks.csv', csv.checks)
    if (sequence) {
      await sequence.write(add)
      data.timeline = true
    }
    await add('results.json', JSON.stringify(data, null, 2) + '\n')
    await add('index.html', await page(data))
    await publish()
    return { dir, data, failed: data.routes.some((r) => r.status === 'failed') }
  } catch (error) {
    throw Error('批量核对未完成 · ' + dir + ' · ' + error.message, { cause: error })
  }
}

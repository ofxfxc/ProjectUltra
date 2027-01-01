/** @file 比对完整或中断的多语言实机报告。按路线取用记录，只复制所需的原尺寸 PNG。 */
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { book } from '../book.mjs'
import { localPage } from '../local-page.mjs'
import { digest } from '../runner.mjs'
import { reports } from '../evidence.mjs'
import { align, picture } from './align.ts'
import { sheet } from './marks.ts'
const render = localPage(import.meta.url)

/** @brief 显式传入二到八份报告。校对结果只涉及实际步骤末帧的非语言字段及按键。 */
export async function parallel(paths, root) {
  if (paths.length < 2 || paths.length > 8) throw Error('请选 2 至 8 份批量报告目录')
  const list = await Promise.all(paths.map(reports))
  const { html, count } = list[0]
  if (list.some((d) => d.html !== html || d.count !== count)) throw Error('报告中的玩家版本或路线数不同')
  const languages = list.map((d) => d.locale)
  const { dir, add, publish } = await book(root, 'locales')
  const data = { html, languages, routes: [], rows: [] }
  const hashes = []
  let bytes = 0
  try {
    await mkdir(join(dir, 'screens'))
    for (let i = 0; i < count; i++) {
      const group = await Promise.all(list.map((input) => input.trial(i)))
      const trace = align(languages, html, [group], i)
      const id = trace.routes[0].id
      bytes += Buffer.byteLength(JSON.stringify(trace))
      if (bytes > 64 * 1024 * 1024) throw Error('对照记录超过 64 MiB，请分组核对')
      data.routes.push(...trace.routes)
      data.rows.push(...trace.rows)
      for (const [k, { run }] of group.entries()) {
        for (const s of run.shots) {
          const b = await list[k].image(i, s)
          hashes.push(s.sha256)
          await add(picture(k, id, s.index), b)
        }
      }
    }
    data.basis = digest(JSON.stringify([data, hashes]))
    await add('review.csv', sheet(data, new Map()))
    await add('index.html', await render(data))
    await publish()
    return { dir, data, failed: data.routes.some((r) => r.stopped || r.changed) }
  } catch (e) {
    throw Error('语言对照未完成 · ' + dir + ' · ' + e.message, { cause: e })
  }
}

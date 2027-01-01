/** @file 生成本地报告，样本只作数据使用，脚本仅允许工具自己的一个固定摘要。 */
import { localPage } from '../local-page.mjs'
import { digest } from '../runner.mjs'
import { identity, sheet, traceOf } from './trace.ts'

const page = localPage(import.meta.url, { id: 'trace' })

/** @brief 即使中途停止也保留已有测量和停止位置。 */
export async function report(run, values, limit, add, stills, cadence) {
  // 旧版报告只核对轨迹摘要。加前缀可防止其误接纳带有真实刷新等待的记录。
  const hash = digest((cadence ? 'raf/1\n' : '') + identity(run))
  const data = traceOf(run, values, hash, limit, cadence)
  if (stills.diverged) data.diverged = true
  data.shots.push(...stills.shots)
  data.shots.sort((a, b) => a.frame - b.frame)
  const json = JSON.stringify(data)
  await add('timings.json', json + '\n')
  await add('frames.csv', sheet(data))
  await add('timings.html', await page(data))
  return data.summary
}

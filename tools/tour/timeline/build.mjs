/** @file 时间轴可选，复用已核对的逐帧记录。不会加载新的游戏或重新运行路线。 */
import { localPage } from '../local-page.mjs'
import { track, intervalTable } from './trace.ts'

const page = localPage(import.meta.url)

/** @brief 关联单条路线的状态与整组顺序时间。每次调用创建独立的汇总。 */
export function timeline(html) {
  const tracks = []
  let offset = 0
  return {
    append(summary, run) {
      if (run.html !== html) throw Error('时间轴中的玩家摘要不一致')
      const item = track(offset, summary, run)
      tracks.push(item)
      offset += item.frames
    },
    async write(add) {
      await add('timeline.csv', intervalTable(tracks))
      await add('timeline.html', await page({ html, tracks }))
    },
  }
}

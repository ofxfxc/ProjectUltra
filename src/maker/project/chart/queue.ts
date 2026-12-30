/** @file 时间轴的小根堆。相同时间遵循剧本顺序，再按同一轨道接收事件的顺序执行。 */
import type { Bullet } from '../../../engine/index.ts'
import type { Impact } from './aim.ts'
import type { Cue } from './model.ts'

export interface Entry {
  at: number
  index: number
  cue: Cue
  part: number
  impact?: Impact
  /** @brief 母弹只等待下一次引信。到点时先确认它还活着。 */
  fuse?: Bullet
}
type Pending = Entry & { order: number }
function before(a: Pending, b: Pending) {
  return (
    a.at < b.at || (a.at === b.at && (a.index < b.index || (a.index === b.index && a.order < b.order)))
  )
}

/** @brief 不逐帧扫描动作和弹体。静默期只看下一个时间点。 */
export class Queue {
  private rows: Pending[] = []
  private next = 0
  push(e: Entry) {
    const list = this.rows
    const row = { ...e, order: this.next++ }
    let i = list.length
    while (i > 0) {
      const parent = (i - 1) >>> 1
      if (!before(row, list[parent])) break
      list[i] = list[parent]
      i = parent
    }
    list[i] = row
  }
  due(now: number): Entry | undefined {
    const list = this.rows
    const first = list[0]
    if (!first || first.at > now + 1e-6) return
    const last = list.pop()!
    if (list.length) {
      let i = 0
      while (i * 2 + 1 < list.length) {
        let child = i * 2 + 1
        if (child + 1 < list.length && before(list[child + 1], list[child])) child++
        if (before(last, list[child])) break
        list[i] = list[child]
        i = child
      }
      list[i] = last
    }
    return first
  }
}

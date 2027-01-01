/** @file 短片按路线步骤而非预先猜测的秒数剪辑。所有输入步号、源帧和成片帧号从 1 起，两端都包括。 */
import { maxFrames, maxSteps, type Tour } from '../plan.ts'
import type { Walk } from '../report.ts'

export interface Cut {
  format: 'ultra.cut/1'
  clips: { start: number; end: number; skip?: number; trim?: number }[]
}
export interface Span {
  /** @brief 实机帧区间。 */
  from: number
  to: number
  /** @brief 对应的成片帧区间。 */
  first: number
  last: number
}

function fields(raw: unknown, allowed: string[], at: string) {
  if (
    !raw ||
    typeof raw !== 'object' ||
    Array.isArray(raw) ||
    Object.keys(raw).some((k) => !allowed.includes(k))
  )
    throw Error(at + ' · 无效的剪辑字段')
  return raw as Record<string, unknown>
}

/** @brief 禁止文件引用和编码命令。剪辑表只描述步骤区间及头尾裁减帧数。 */
export function readCut(raw: unknown, plan: Tour): Cut {
  const r = fields(raw, ['format', 'clips'], 'cut')
  if (
    r.format !== 'ultra.cut/1' ||
    !Array.isArray(r.clips) ||
    !r.clips.length ||
    r.clips.length > maxSteps
  )
    throw Error('需要 ultra.cut/1 和非空片段列表')
  return {
    format: r.format,
    clips: Array.from(r.clips, (item, i) => {
      const at = 'clips[' + (i + 1) + ']'
      const v = fields(item, ['start', 'end', 'skip', 'trim'], at)
      const integer = (n: unknown, min: number, max: number) => {
        if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < min || n > max)
          throw Error(at + ' · 需要 ' + min + ' 至 ' + max + ' 的整数')
        return n
      }
      const start = integer(v.start, 1, plan.steps.length)
      const end = integer(v.end, start, plan.steps.length)
      const skip = v.skip === undefined ? 0 : integer(v.skip, 0, maxFrames - 1)
      const trim = v.trim === undefined ? 0 : integer(v.trim, 0, maxFrames - 1)
      return { start, end, ...(skip ? { skip } : {}), ...(trim ? { trim } : {}) }
    }),
  }
}

/** @brief 等待和跳过由真实玩法决定。只在每段都完成且仍有画面时返回时间表。 */
export function resolveCut(cut: Cut, steps: Pick<Walk['steps'][number], 'from' | 'to'>[]): Span[] {
  let last = 0
  return cut.clips.map(({ start, end, skip = 0, trim = 0 }, i) => {
    const from = steps[start - 1]?.from + skip
    const to = steps[end - 1]?.to - trim
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from)
      throw Error('clips[' + (i + 1) + '] · 实际片段太短或步骤缺失')
    const first = last + 1
    last += to - from + 1
    if (last > maxFrames) throw Error('成片时长不能超过 30 分钟')
    return { from, to, first, last }
  })
}

/** @brief 预先标出需要落盘的步骤，同一个片段出现多次也只录一次。 */
export function selectedSteps(cut: Cut, total: number) {
  const changes = new Int32Array(total + 2)
  for (const { start, end } of cut.clips) {
    changes[start]++
    changes[end + 1]--
  }
  for (let i = 1; i <= total; i++) changes[i] += changes[i - 1]
  return changes
}

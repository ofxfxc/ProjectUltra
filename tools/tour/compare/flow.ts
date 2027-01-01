/** @file 比较同一路线的两次实机回放。按输入步对齐截图，按逻辑帧核对中间状态。 */
import { fields, type Visible } from '../plan.ts'
import { input, type Walk } from '../report.ts'

type Photo = Walk['shots'][number]
/** @brief 时间线的首次分歧。第零帧特指启动后的可见状态。 */
export interface Divergence {
  step: number
  frame: number
  key: 'input' | 'duration' | 'length' | 'error' | keyof Visible
  before: string
  after: string
}
/** @brief 同一输入步的原图。允许提前停止的单侧诊断截图。 */
export interface Pair {
  step: number
  before?: Photo
  after?: Photo
}
/** @brief 在 PNG 解码后比较相同坐标的 RGBA 值。边界采用左上角与宽高表示。 */
export interface PixelChange {
  pixels: number
  rect?: { x: number; y: number; width: number; height: number }
  mask?: string
}
export type Picture = Pair & { change?: PixelChange }

function firstState(a: Visible, b: Visible, step: number, frame: number): Divergence | undefined {
  for (const key of fields)
    if (a[key] !== b[key]) return { step, frame, key, before: a[key], after: b[key] }
}

/** @brief 线性合并两个可见状态序列。既检查步尾也检查同一步内短暂出现后又恢复的状态。 */
export function firstDifference(a: Walk, b: Walk): Divergence | undefined {
  let i = 0,
    j = 0
  let step = 1
  const change = (
    frame: number,
    key: Divergence['key'],
    before: unknown,
    after: unknown,
  ): Divergence => ({ step, frame, key, before: String(before), after: String(after) })
  const at = (frame: number) => {
    while (a.changes[i + 1]?.frame <= frame) i++
    while (b.changes[j + 1]?.frame <= frame) j++
    return firstState(a.changes[i].state, b.changes[j].state, step, frame)
  }
  const opening = at(0)
  if (opening) return opening
  for (; step <= Math.min(a.steps.length, b.steps.length); step++) {
    const x = a.steps[step - 1],
      y = b.steps[step - 1]
    if (input(x.step) !== input(y.step)) return change(x.from, 'input', input(x.step), input(y.step))
    const stop = Math.min(x.to, y.to)
    while (true) {
      const frame = Math.min(a.changes[i + 1]?.frame ?? Infinity, b.changes[j + 1]?.frame ?? Infinity)
      if (frame > stop) break
      const delta = at(frame)
      if (delta) return delta
    }
    if (x.error || y.error) return change(stop, 'error', x.error ?? '', y.error ?? '')
    if (x.to !== y.to) return change(stop + 1, 'duration', x.to - x.from + 1, y.to - y.from + 1)
    const end = firstState(x.state, y.state, step, stop)
    if (end) return end
  }
  if (a.error || b.error)
    return change(Math.min(a.frame, b.frame), 'error', a.error ?? '', b.error ?? '')
  if (a.steps.length !== b.steps.length || a.frame !== b.frame)
    return change(Math.min(a.frame, b.frame) + 1, 'length', a.frame, b.frame)
}

/** @brief 步骤号是配对依据。不能把一方提前停止时的截图与另一方的下一张正常截图错配。 */
export function pairs(a: Walk, b: Walk): Pair[] {
  const old = new Map(a.shots.map((s) => [s.index, s]))
  const next = new Map(b.shots.map((s) => [s.index, s]))
  return Array.from(new Set([...old.keys(), ...next.keys()]))
    .sort((x, y) => x - y)
    .map((step) => ({ step, before: old.get(step), after: next.get(step) }))
}

/** @brief PNG 文件不同仍可能具有相同画面。单独列出文件差异，避免将编码变化误报成绘制变化。 */
export function status(diff: Divergence | undefined, shots: Picture[]) {
  if (diff || shots.some((s) => !s.before || !s.after || s.before.frame !== s.after.frame)) return 'flow'
  if (shots.some((s) => s.change?.pixels)) return 'pixels'
  if (shots.some((s) => s.before?.sha256 !== s.after?.sha256)) return 'encoding'
  return 'same'
}

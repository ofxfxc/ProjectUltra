/** @file 生命跳字与受击特效分开。按角色的实际站位给文字让出空间，不占用右侧的小血条。 */
import type { Point, Rect } from '../../engine/index.ts'
import { layers, type BattleView } from '../layers.ts'
import { fitLabel } from '../typography.ts'
import { text } from '../paint.ts'
import type { Meter, Motion } from '../effects/motion.ts'
import type { EnemyPlacement } from './formation.ts'

/** @brief age 单位为秒。from、value 来自演出中的状态，amount 为有符号变化量。坐标为文字中心。 */
export interface HealthNumberView extends BattleView, Point {
  side: 'enemy' | 'party'
  index: number
  age: number
  from: number
  value: number
  amount: number
  message: string
  size: number
  maxWidth: number
  color: string
  outline: string
  opacity: number
}

/** @brief 插件可按阵营、技能或本次变化量重绘。默认描边与前景使用相同宽度。 */
export function paintHealthNumber(v: Readonly<HealthNumberView>) {
  const { c, x, y, size, message, maxWidth } = v
  c.save()
  c.globalAlpha *= v.opacity
  // 跳字表达精确数值，即便字体偏宽也要保留所有位。
  const shown = fitLabel(c, message, maxWidth, size, 1).size
  for (const [dx, dy] of [
    [-2, 0],
    [2, 0],
    [0, 2],
    [0, -2],
  ])
    text(c, message, x + dx, y + dy, shown, v.outline)
  text(c, message, x, y, shown, v.color)
  c.restore()
}

type Mark = Point & Partial<EnemyPlacement>
function area(a: Rect, b: Rect) {
  return (
    Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
    Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
  )
}

/** @brief 对固定宽度和整条上浮路径求交。微小弹跳不应让文字在角色两侧反复跳动。 */
export function numberOrigin(at: Mark, party: boolean, width: number, blocks: Rect[]) {
  const half = Math.ceil(width / 2) + 3
  const radius = party ? 26 : (at.clearance ?? Math.round(100 * (at.scale ?? 1)))
  const side = party ? 1 : -1
  const step = radius + half + 6
  let best = Infinity,
    point: Point = { x: 0, y: 0 }
  for (const [x, y] of [
    [at.x + side * step, at.y - 8],
    [at.x - side * step, at.y - 8],
    [at.x, at.y - radius - 16],
    [at.x, at.y + radius + 34],
    [at.x + side * step, at.y + 36],
    [at.x - side * step, at.y + 36],
  ]) {
    const px = Math.round(Math.min(766 - half, Math.max(72 + half, x)))
    const py = Math.round(Math.min(218, Math.max(42, y)))
    const rect = { x: px - half, y: py - 40, w: 2 * half, h: 58 }
    const penalty =
      blocks.reduce((n, r) => n + area(rect, r), 0) +
      Math.abs(x - px) +
      Math.max(0, Math.abs(y - py) - 16)
    if (penalty < best) {
      best = penalty
      point = { x: px, y: py }
    }
    if (!penalty) break
  }
  return point
}

/** @brief 跳字最后绘制，避免斩击遮住读数。多目标同一拍受击也会互相避让。 */
export function drawNumbers(
  view: BattleView,
  motion: Motion,
  heroes: readonly Point[],
  foes: readonly Mark[],
  labels: Rect[],
) {
  const { battle, time } = view
  let blocks: Rect[] | undefined
  function show(at: Mark, m: Meter, index: number, party: boolean) {
    const age = time - m.start
    if (age < 0 || age > 0.92 || m.value === m.from || at.x < 0 || at.x >= 768) return
    if (!blocks) {
      blocks = [...labels]
      for (const target of foes) {
        const w = target.clearance ?? Math.round(88 * (target.scale ?? 1))
        blocks.push({ x: target.x - w, y: target.y - w, w: 2 * w, h: 2 * w })
      }
      for (const { x, y } of heroes) blocks.push({ x: x - 26, y: y - 32, w: 52, h: 64 })
    }
    const { from, value } = m
    const amount = value - from
    const message = (amount > 0 ? '+' : '') + amount
    const maxWidth = Math.min(126, message.length * 20)
    const { x, y } = numberOrigin(at, party, maxWidth, blocks)
    blocks.push({ x: x - maxWidth / 2 - 3, y: y - 40, w: maxWidth + 6, h: 58 })
    const v: HealthNumberView = {
      ...view,
      side: party ? 'party' : 'enemy',
      index,
      age,
      from,
      value,
      amount,
      message,
      x,
      y: y - Math.sin(Math.min(age / 0.64, 1) * Math.PI) * 15 - age * 12,
      size: age < 0.12 ? 30 : 24,
      maxWidth,
      color: amount > 0 ? '#77ff9c' : '#ff626e',
      outline: '#060312',
      opacity: Math.min(1, (0.92 - age) * 4),
    }
    layers.number.draw(battle.events, v, () => paintHealthNumber(v))
  }
  for (let i = 0; i < heroes.length; i++) show(heroes[i], motion.heroes[i], i, true)
  for (let i = 0; i < foes.length; i++) show(foes[i], motion.foes[i], i, false)
}

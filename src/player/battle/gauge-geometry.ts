/** @file TP 槽、读数和刻度共用的逻辑坐标。 */
import type { Rect } from '../../engine/index.ts'
import { limit } from '../typography.ts'
import type { TensionStyle } from './gauge.ts'

/** @brief label 是读数的占位，baseline 是百分数首行中心。meterOnly 或 hidden 时不分配读数位置。 */
export interface TensionLayout {
  track: Rect
  fill: Rect
  label?: Rect
  side: 'left' | 'right' | 'hidden'
  baseline: number
  line: number
  size: number
}

/** @brief 计算任意百分数对应的水平线。0 在内框底边，100 在顶部。 */
export function tensionLevel({ fill }: TensionLayout, percent: number) {
  const bounded = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0
  return fill.y + fill.h - Math.round((fill.h * bounded) / 100)
}

/** @brief 对左右两侧的入场同步做平移。若指定一侧容不下读数，自动改用另一侧。 */
export function tensionLayout(style: Readonly<TensionStyle> = {}, opening = 1): TensionLayout {
  const w = limit(style.width, 26, 12, 144),
    h = limit(style.height, 198, 32, 267)
  const left = limit(style.x, 38, 0, 768 - w)
  const right = 768 - left - w
  const y = limit(style.y, 30, 0, 271 - h)
  const side =
    style.meterOnly || style.labelSide === 'hidden'
      ? 'hidden'
      : left < 36
        ? 'right'
        : right < 36
          ? 'left'
          : style.labelSide === 'right'
            ? 'right'
            : 'left'
  const size = limit(style.size, 24, 10, 32)
  const line = limit(style.lineHeight, Math.max(16, size - 1), Math.max(size - 2, 10), 36)
  const above = Math.max(50, Math.round(line * 1.55) + 11, Math.ceil(1.5 * line + size / 2) + 3)
  const below = 2 * line + Math.ceil(size / 2) + 4
  const baseline = Math.max(above, Math.min(267 - below, y + Math.round(h * 0.41)))
  const fromRight = left > right
  const distance = fromRight
    ? right + w + (side === 'left' ? 36 : 0)
    : left + w + (side === 'right' ? 36 : 0)
  const progress = Number.isFinite(opening) ? Math.max(0, Math.min(1, opening)) : 1
  const x = left + (fromRight ? 1 : -1) * Math.round((1 - progress) ** 3 * (distance + 8))
  const label =
    side === 'hidden'
      ? undefined
      : { x: side === 'left' ? x - 36 : x + w + 4, y: baseline - above, w: 32, h: above + below }
  return {
    track: { x, y, w, h },
    fill: { x: x + 4, y: y + 4, w: w - 8, h: h - 8 },
    side,
    baseline,
    line,
    size,
    ...(label && { label }),
  }
}

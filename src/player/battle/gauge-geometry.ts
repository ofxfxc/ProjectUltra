/** @file TP 槽、读数和刻度共用的逻辑坐标。 */
import type { Point, Rect } from '../../engine/index.ts'
import { limit } from '../typography.ts'
import type { TensionStyle } from './gauge.ts'

/** @brief TP 增加时前沿移动的方向。 */
export type TensionFlow = 'up' | 'down' | 'left' | 'right'

/** @brief label 是读数的占位，baseline 是百分数首行中心。meterOnly 或 hidden 时不分配读数位置。 */
export interface TensionLayout {
  track: Rect
  fill: Rect
  label?: Rect
  side: 'left' | 'right' | 'hidden'
  /** @brief 省略时自下向上。读数无论朝向都保持正立。 */
  flow?: TensionFlow
  baseline: number
  line: number
  size: number
}

export function horizontal(flow?: TensionFlow) {
  return flow === 'left' || flow === 'right'
}

/** @brief 把百分数转换为画布上的像素位置。竖槽返回 Y，横槽返回 X。超出范围时取最近端点。 */
export function tensionLevel({ fill, flow }: TensionLayout, percent: number) {
  const bounded = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0
  const span = horizontal(flow) ? fill.w : fill.h
  const delta = Math.round((span * bounded) / 100)
  switch (flow) {
    case 'down':
      return fill.y + delta
    case 'left':
      return fill.x + fill.w - delta
    case 'right':
      return fill.x + delta
    default:
      return fill.y + fill.h - delta
  }
}

/** @brief 取前沿的中点。例如将跳动的数字、粒子起点或点击区与运动中的槽体绑定。 */
export function tensionPoint(layout: TensionLayout, percent: number): Point {
  const { fill } = layout
  const pos = tensionLevel(layout, percent)
  return horizontal(layout.flow)
    ? { x: pos, y: fill.y + fill.h / 2 }
    : { x: fill.x + fill.w / 2, y: pos }
}

/** @brief 两个读数之间的实际占位，包括反向、空区间和入场中途。 */
export function tensionRange(layout: TensionLayout, from: number, to: number): Rect {
  const a = tensionLevel(layout, from),
    b = tensionLevel(layout, to)
  const start = Math.min(a, b),
    span = Math.abs(a - b)
  return horizontal(layout.flow)
    ? { ...layout.fill, x: start, w: span }
    : { ...layout.fill, y: start, h: span }
}

/** @brief 对左右两侧的入场同步做平移。若指定一侧容不下读数，自动改用另一侧。 */
export function tensionLayout(style: Readonly<TensionStyle> = {}, opening = 1): TensionLayout {
  const flow = style.flow ?? 'up',
    wide = horizontal(flow)
  const thickness = limit(style.width, 26, 12, 144),
    length = limit(style.height, 198, 32, wide ? 544 : 267)
  const w = wide ? length : thickness,
    h = wide ? thickness : length
  const left = limit(style.x, 38, 0, 768 - w),
    right = 768 - left - w
  const y = limit(style.y, wide ? 12 : 30, 0, 271 - h)
  const size = limit(style.size, 24, 10, 32)
  const line = limit(style.lineHeight, Math.max(16, size - 1), Math.max(size - 2, 10), 36)
  const labelWidth = wide ? Math.max(84, Math.min(104, 4 * size)) : 32
  const room = labelWidth + 4
  const side =
    style.meterOnly || style.labelSide === 'hidden'
      ? 'hidden'
      : left < room
        ? 'right'
        : right < room
          ? 'left'
          : style.labelSide === 'right'
            ? 'right'
            : 'left'
  const above = wide
    ? Math.max(13, Math.ceil(size / 2) + 2)
    : Math.max(50, Math.round(line * 1.55) + 11, Math.ceil(1.5 * line + size / 2) + 3)
  const below = wide ? above + 2 : 2 * line + Math.ceil(size / 2) + 4
  const baseline = Math.max(above, Math.min(267 - below, y + Math.round(h * (wide ? 0.5 : 0.41))))
  const fromRight = left > right
  const distance = fromRight
    ? right + w + (side === 'left' ? room : 0)
    : left + w + (side === 'right' ? room : 0)
  const progress = Number.isFinite(opening) ? Math.max(0, Math.min(1, opening)) : 1
  const x = left + (fromRight ? 1 : -1) * Math.round((1 - progress) ** 3 * (distance + 8))
  const label =
    side === 'hidden'
      ? undefined
      : {
          x: side === 'left' ? x - room : x + w + 4,
          y: baseline - above,
          w: labelWidth,
          h: above + below,
        }
  return {
    track: { x, y, w, h },
    fill: { x: x + 4, y: y + 4, w: w - 8, h: h - 8 },
    side,
    flow,
    baseline,
    line,
    size,
    ...(label && { label }),
  }
}

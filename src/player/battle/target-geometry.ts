/** @file 目标行、自定义属性栏和页头共享的像素边界。 */
import { cursorPoint, type MenuButton, type Rect } from '../../engine/index.ts'
import { limit } from '../typography.ts'
import type { TargetStyle, TargetMeter } from './targets.ts'

/** @brief 表头与行共享的列。inline 表示无法对齐时在条内绘制属性名。 */
export interface TargetColumn {
  meter: TargetMeter
  rect: Rect
  heading: boolean
  inline?: boolean
}

/** @brief 测量当前行。列从右向左预留，名称和标记使用剩余空间，双栏分页留出左上角的按钮区域。 */
export function targetLayout(
  button: MenuButton,
  style: Readonly<TargetStyle>,
  header?: readonly TargetColumn[],
) {
  const { x, y, w, h } = button
  const wide = w >= 560
  const gap = wide ? 20 : 9
  const right = x + w - (wide ? 22 : Math.min(9, Math.floor(w / 8)))
  const center = y + Math.floor(h / 2)
  const cursor = cursorPoint(button)
  const left = Math.min(right, Math.max(x + (wide ? 68 : 39), cursor.x + 22))
  const first = button.index % 3 === 0 && y >= 18
  const limitX = Math.max(x + (w >= 315 ? 176 : 93), left + 60)
  const count = Math.max(0, Math.floor((right - limitX + gap) / (48 + gap)))
  const list: TargetMeter[] = Array.isArray(style.meters) ? style.meters.slice(0, count) : []
  const maximum = Math.floor((right - limitX + gap) / Math.max(list.length, 1)) - gap
  const width = limit(style.meterWidth, 98, 48, Math.max(48, maximum))
  const height = limit(style.meterHeight, 16, 4, Math.max(4, h - 2))
  const start = right - (width + gap) * list.length + gap
  const columns: TargetColumn[] = list.map((meter, i) => ({
    meter,
    rect: { x: start + i * (width + gap), y: center - Math.floor(height / 2), w: width, h: height },
    heading: first,
  }))
  // 单个角色可以隐藏一栏。只有所有标题都匹配且不越界时才整体对齐，避免把生命画在饶恕标题下。
  if (!first && header && style.headings !== 'hidden' && columns.length) {
    const slots = columns.map(({ meter }) =>
      header.find((a) => a.meter.id === meter.id && a.meter.title === meter.title),
    )
    const matches =
      new Set(slots).size === columns.length &&
      slots.every(
        (slot) =>
          slot &&
          slot.rect.x >= limitX &&
          slot.rect.x + slot.rect.w <= right &&
          (style.meterWidth === undefined || slot.rect.w === width),
      )
    columns.forEach((cell, i) => {
      const anchor = slots[i]
      if (matches && anchor) {
        cell.rect.x = anchor.rect.x
        cell.rect.w = anchor.rect.w
      } else if (!anchor || anchor.rect.x !== cell.rect.x) cell.inline = true
    })
  }
  const nameEnd = columns.reduce((end, col) => Math.min(end, col.rect.x - gap), right)
  return {
    left,
    center,
    space: Math.max(0, nameEnd - left),
    headingRight: Math.min(right, start - 4),
    columns,
  }
}

/** @file 独立的目标属性条。阈值、锁定、读数与标签分别排版。 */
import { fitLabel, label, limit } from '../typography.ts'
import type { TargetStatView } from './targets.ts'

/** @brief 高对比像素条。文字宽度按实际字体测量，越界读数只裁剪图形。 */
export function paintTargetStat({
  c,
  style,
  meter,
  rect,
  button,
  heading,
  inline,
}: Readonly<TargetStatView>) {
  const { x, y, w, h } = rect
  const f = Number.isFinite(meter.fraction) ? Math.min(1, Math.max(0, meter.fraction)) : 0
  if (heading && style.headings !== 'hidden')
    label(
      c,
      meter.title,
      x + 2,
      button.y - 8,
      w - 4,
      limit(style.headingSize, 16, 10, 16),
      '#fff',
      style.font,
    )
  c.fillStyle = meter.empty
  c.fillRect(x, y, w, h)
  c.fillStyle = meter.fill
  c.fillRect(x, y, Math.ceil(f * w), h)
  if (meter.next !== undefined && Number.isFinite(meter.next)) {
    const from = Math.ceil(f * w),
      to = Math.ceil(Math.max(0, Math.min(1, meter.next)) * w)
    const left = Math.min(from, to),
      right = Math.max(from, to)
    if (right > left) {
      c.fillStyle = to < from ? (style.lossColor ?? '#ff795d') : (style.gainColor ?? '#abffea')
      // 整数坐标的斜线在颜色相近或低饱和时仍可识别，图形不越过实际变化区间。
      for (let row = 0; row < h; row++) {
        for (let col = left - ((left + row) % 6); col < right; col += 6) {
          const a = Math.max(left, col),
            b = Math.min(right, col + 3)
          if (b > a) c.fillRect(x + a, y + row, b - a, 1)
        }
      }
      c.fillStyle = '#fff'
      c.fillRect(x + Math.max(0, Math.min(w - 2, to - 1)), y, 2, h)
    }
  }
  if (meter.limit !== undefined && meter.limit > 0 && meter.limit < 1) {
    const edge = x + Math.max(2, Math.min(w - 3, Math.round(w * meter.limit)))
    c.fillStyle = '#180c24'
    c.fillRect(edge - 2, y, 5, h)
    c.fillStyle = '#fff4c7'
    c.fillRect(edge - 1, y, 2, h)
  }
  let textWidth = w - 8
  if (meter.locked) {
    const radius = Math.max(1, Math.min(7, Math.floor((h - 3) / 2)))
    const cx = x + w - radius - 5,
      cy = y + Math.floor(h / 2)
    c.fillStyle = '#240c1f'
    c.fillRect(cx - radius - 3, y, radius * 2 + 8, h)
    c.fillStyle = style.lockColor ?? '#ff8975'
    for (let i = -radius; i <= radius; i++) {
      c.fillRect(cx + i, cy + i - 1, 2, 2)
      c.fillRect(cx + i, cy - i - 1, 2, 2)
    }
    textWidth -= radius * 2 + 9
  }
  let left = x + 5
  if (inline && meter.title && h >= 12) {
    const title = label(
      c,
      meter.title,
      left,
      y + Math.floor(h / 2),
      meter.text ? Math.floor(textWidth * 0.45) : textWidth,
      Math.min(14, h),
      '#120311',
      style.font,
    )
    left += Math.ceil(title.width) + 4
    textWidth -= Math.ceil(title.width) + 4
  }
  if (!meter.text || h < 12) return
  const size = limit(style.valueSize, 18, 10, h + 2)
  const cy = y + Math.floor(h / 2)
  const fit = fitLabel(c, meter.text, textWidth, size, 10, style.font)
  if (!fit.value) return
  for (const [dx, dy] of [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
    [1, 1],
  ])
    label(c, fit.value, left + dx, cy + dy, w - 6, fit.size, '#140709', style.font)
  label(c, fit.value, left, cy, w - 6, fit.size, meter.ink ?? '#fff', style.font)
}

/** @file 标记有自己的测量区和装饰器。超出可用宽度时最后一格汇总剩余效果。 */
import type { Rect } from '../../engine/index.ts'
import { layers } from '../layers.ts'
import { stamp } from '../paint.ts'
import { fitLabel, label, limit } from '../typography.ts'
import type { TargetView } from './targets.ts'

/** @brief 跟在名字之后的图标或短标签。图案用 # 表示实心像素。width 可给自定义绘制预留宽度。 */
export interface TargetBadge {
  id: string
  color: string
  glyph?: readonly string[]
  text?: string
  /** @brief 聚焦时可显示的两种补充说明。与列表文字分开，可覆盖或删除。 */
  duration?: string
  detail?: string
  width?: number
  /** @brief 自动测量文字时的最大占位宽度。默认 72，仍受状态区总宽度限制。 */
  maxWidth?: number
}

/** @brief 标记的实际占地。hidden 仅在末尾的汇总格有内容。 */
export interface TargetBadgeView extends TargetView {
  badge: TargetBadge
  rect: Rect
  scale: number
  hidden: readonly TargetBadge[]
}

/** @brief 绘制单个目标状态。范围小于图案时按调用者提供的占地裁剪。 */
export function paintTargetBadge({ c, badge, rect, scale, style }: Readonly<TargetBadgeView>) {
  const { x, y, w, h } = rect
  const cy = y + Math.floor(h / 2)
  if (badge.glyph)
    stamp(c, badge.glyph, x, cy - Math.floor((badge.glyph.length * scale) / 2), scale, badge.color)
  else if (badge.text)
    label(c, badge.text, x, cy, w, limit(style.badgeSize, 16, 10, h - 2), badge.color, style.font)
}

type Mark = Pick<TargetBadgeView, 'badge' | 'scale' | 'hidden'> & { width: number }
const gap = 12

function measure(
  { c, button, style }: TargetView,
  badge: TargetBadge,
  hidden: readonly TargetBadge[] = [],
): Mark {
  const cols = badge.glyph?.reduce((n, row) => Math.max(n, row.length), 0) ?? 0
  const size = limit(style.badgeSize, 16, 10, button.h - 2)
  const scale = cols ? Math.min(2, Math.floor((button.h - 3) / badge.glyph!.length)) : 1
  const width =
    badge.width !== undefined
      ? limit(badge.width, 16, 1, 768)
      : cols
        ? cols * scale
        : Math.ceil(
            fitLabel(
              c,
              badge.text ?? '',
              limit(badge.maxWidth, 72, 1, 768),
              size,
              Math.min(size, 14),
              style.font,
            ).width,
          )
  return { badge, scale, width, hidden }
}

/** @internal 优先保留靠前标记，名称最少占 48% 可用宽度。 */
export function visibleBadges(view: TargetView) {
  const mode = view.style.badgesMode
  const badges =
    mode === 'hidden' || (mode === 'focused' && !view.selected)
      ? undefined
      : mode === 'symbols'
        ? view.style.badges?.filter((b) => b.glyph)
        : view.style.badges
  return badges
}
export function layoutBadges(view: TargetView, space: number) {
  const badges = visibleBadges(view)
  const marks: Mark[] = []
  let reserve = 0
  if (!Array.isArray(badges)) return { reserve, marks }
  const budget = space * 0.52
  for (const badge of badges) {
    const mark = measure(view, badge)
    if (!mark.width || mark.width + gap + reserve > budget) break
    marks.push(mark)
    reserve += mark.width + gap
  }
  while (marks.length < badges.length) {
    const hidden = badges.slice(marks.length)
    const summary = measure(
      view,
      { id: 'overflow', color: '#dbcee9', text: '+' + hidden.length },
      hidden,
    )
    if (summary.width + gap + reserve <= budget) {
      marks.push(summary)
      reserve += summary.width + gap
      break
    }
    if (!marks.length) break
    reserve -= marks.pop()!.width + gap
  }
  return { marks, reserve }
}

export function drawBadges(view: TargetView, marks: Mark[], cursor: number) {
  const { c, button, battle } = view
  for (const { badge, scale, width, hidden } of marks) {
    cursor += gap
    const rect = { x: cursor, y: button.y, w: width, h: button.h }
    const cell = { ...view, badge, rect, scale, hidden }
    c.save()
    c.beginPath()
    c.rect(rect.x, rect.y, rect.w, rect.h)
    c.clip()
    layers.badge.draw(battle.events, cell, () => paintTargetBadge(cell))
    c.restore()
    cursor += width
  }
}

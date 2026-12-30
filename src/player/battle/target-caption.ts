/** @file 目标说明。只读取样式层允许展示的名称和标记，避开本帧的实际站位与移动过的按钮。 */
import type { Rect, Point, MenuButton } from '../../engine/index.ts'
import { layers } from '../layers.ts'
import { targetNotes } from './target-notes.ts'
import { listNotes, notePage } from './note-pages.ts'
import { fitLabel, label, limit } from '../typography.ts'
import type { TargetView } from './targets.ts'

/** @brief 名称被截短、属性受限或说明栏空间不足时的目标说明。 */
export interface TargetCaptionView extends TargetView {
  rect: Rect
  name: string
  note: string
  warning: boolean
  /** @brief 当前页从 0 开始。多页时 progress 从 0 走向 1。 */
  page?: number
  pages?: readonly string[]
  progress?: number
}

/** @brief 在战场内寻找最接近期望中心的横向空位。按整宽优先，保留左边栏，空间不足时允许缩短。 */
export function captionSpace(
  blocks: readonly Rect[],
  width: number,
  height: number,
  center: Point = { x: 334, y: 240 },
): Rect | undefined {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1 || height > 246)
    return
  width = Math.ceil(width)
  height = Math.ceil(height)
  const x0 = Number.isFinite(center.x) ? Math.round(center.x) : 334
  const y0 = Number.isFinite(center.y) ? Math.round(center.y) : 240
  const rows = new Set<number>([
    Math.max(8, Math.min(254 - height, Math.round(y0 - height / 2))),
    254 - height,
    8,
  ])
  // 在相邻障碍边缘之间，所有空档的宽度保持不变。只需考察边缘和首选位置。
  const sorted = blocks
    .filter((b) => b.w > 0 && b.h > 0 && b.x < 762 && b.x + b.w > 76 && b.y < 254 && b.y + b.h > 8)
    .sort((a, b) => a.x - b.x)
  for (const b of sorted) {
    rows.add(Math.floor(b.y - height))
    rows.add(Math.ceil(b.y + b.h))
  }
  let best: Rect | undefined
  let distance = Infinity
  for (const y of rows) {
    if (y < 8 || y + height > 254) continue
    let left = 76
    for (let i = 0; i <= sorted.length; i++) {
      const b = sorted[i]
      if (b && (b.y >= y + height || b.y + b.h <= y)) continue
      const right = b ? Math.floor(b.x) : 762
      const w = Math.min(width, right - left)
      if (w >= Math.min(56, width) && (!best || w >= best.w)) {
        const x = Math.min(right - w, Math.max(left, Math.round(x0 - w / 2)))
        const d = (x + w / 2 - x0) ** 2 + (y + height / 2 - y0) ** 2
        if (!best || w > best.w || d < distance) {
          distance = d
          best = { x, y, w, h: height }
          if (w === width && d <= 0.5) return best
        }
      }
      if (b) left = Math.max(left, Math.ceil(b.x + b.w))
    }
  }
  return best
}

/** @brief 绘制一个可单独替换的目标名牌。只压缩到整数小字号，过长时在字素间省略。 */
export function paintTargetCaption({
  c,
  name,
  note,
  rect,
  style,
  warning,
  pages,
  page = 0,
  progress = 0,
}: Readonly<TargetCaptionView>) {
  const { x, y, w, h } = rect
  c.fillStyle = '#05020d'
  c.fillRect(x, y, w, h)
  c.fillStyle = warning ? '#ff746e' : (style.color ?? '#ffffff')
  c.fillRect(x, y, 3, h)
  if (pages && pages.length > 1) {
    const span = w - 4
    const start = Math.floor((page * span) / pages.length)
    const end = Math.floor(((page + 1) * span) / pages.length)
    c.fillStyle = '#66477c'
    c.fillRect(x + 4, y + h - 2, span, 2)
    c.fillStyle = style.lockColor ?? '#ffbc78'
    c.fillRect(x + 4 + start, y + h - 2, Math.max(2, Math.round((end - start) * progress)), 2)
  }
  label(c, name, x + 10, y + 14, w - 16, 20, style.color ?? '#fff', style.font)
  if (note)
    label(
      c,
      note,
      x + 10,
      y + 35,
      w - 16,
      16,
      warning ? '#ff877d' : (style.lockColor ?? '#ffbc78'),
      style.font,
    )
}

/** @internal 不重复访问菜单函数。匿名和隐藏属性的样式不通过名牌泄漏原始读数。 */
export function drawTargetCaption(
  view: TargetView,
  buttons: readonly MenuButton[],
  clipped: boolean,
  notice: string,
  occupied: readonly Rect[] = [],
) {
  const { c, style, battle } = view
  const warning = !!notice
  const reset = () => {
    notePage(c, battle, '', 1, 1)
  }
  if (!warning && style.caption === 'hidden') return reset()
  const name = style.name ?? view.button.opt.text
  const meter = style.meters?.find((m) => m.locked)
  const notes = warning ? [notice] : targetNotes(view)
  if (!warning && meter) notes.unshift(meter.title + ' × ' + meter.locked)
  if (!notes.length && !clipped && style.caption !== 'always') return reset()
  const measure = (s: string, size: number) =>
    Math.ceil(fitLabel(c, s, 424, size, size, style.font).width)
  let width = Math.max(76, measure(name, 20) + 20)
  for (const line of notes) width = Math.max(width, measure(line, 16) + 20)
  const blocks = buttons.map(({ x, y, w, h }) => ({ x: x - 2, y: y - 20, w: w + 4, h: h + 24 }))
  blocks.push(...occupied)
  const rect = captionSpace(blocks, width, notes.length ? 48 : 28, {
    x: limit(style.captionX, 334, 76, 762),
    y: limit(style.captionY, 240, 8, 254),
  })
  if (!rect) return
  const pages = listNotes(c, notes, rect.w - 16, style.font)
  const clock = notePage(
    c,
    battle,
    JSON.stringify([view.target.id, name, notes]),
    pages.length,
    limit(style.captionSeconds, 3, 1, 60),
  )
  const page =
    style.captionPage === undefined
      ? clock.page
      : Math.min(Math.max(0, pages.length - 1), style.captionPage)
  const progress = style.captionPage === undefined ? clock.progress : 1
  const panel = {
    ...view,
    name,
    note: pages[page] ?? '',
    rect,
    warning,
    page,
    pages: Object.freeze(pages),
    progress,
  }
  layers.targetCaption.draw(battle.events, panel, () => paintTargetCaption(panel))
}

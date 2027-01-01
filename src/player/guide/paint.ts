/** @file 目标详情视图。默认显示操作提示和分栏数据，同一套仪表绘制也可被作者替换。 */
import type { Rect } from '../../engine/index.ts'
import type { TargetView } from '../battle/targets.ts'
import { paintTargetStat } from '../battle/target-stat.ts'
import { layers } from '../layers.ts'
import { label, type Typeface } from '../typography.ts'
import type { GuideCard } from './contents.ts'
import type { GuideLayout } from './plan.ts'

/** @brief 目标详情绘制层收到的完整视图。page 从零开始，索引 layout.pages 中的当前页。 */
export interface GuideView extends TargetView {
  card: GuideCard
  layout: GuideLayout
  face: Typeface
  page: number
}
/** @brief 以实际画面里的当前目标为基础，沿用主题字体、文字颜色和属性预览。 */
export function paintGuide(v: Readonly<GuideView>) {
  const { c, battle: b, style, layout: l, card, page, face } = v
  const { x, y, w, h } = l.panel
  const ink = style.color ?? '#fff'
  const rect = (x: number, y: number, w: number, h: number, fill: string) => {
    c.fillStyle = fill
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  const text = (
    s: string,
    left: number,
    top: number,
    width: number,
    size: number,
    color: string,
    align: CanvasTextAlign = 'left',
  ) => label(c, s, left, top, width, size, color, face.font, align)
  c.save()
  try {
    c.globalAlpha *= 0.65
    rect(0, 0, 768, 432, '#100819')
  } finally {
    c.restore()
  }
  rect(x + 7, y + 7, w, h, '#150a24')
  rect(x, y, w, h, '#fff')
  rect(x + 4, y + 4, w - 8, h - 8, '#07040f')
  rect(x + 23, y + 57, w - 46, 2, '#655575')
  for (let i = 0; i < 3; i++) rect(x + 22 + i * 4, y + 21 + i * 4, 4, 22 - i * 8, '#ffdc3a')
  text(card.title, x + 49, y + 33, 365, 27, ink)
  text(card.tag, x + w - 25, y + 33, 116, 18, '#74f8f4', 'right')
  const rows = l.pages[page]
  if (!rows.length) text(b.i18n.t('guide.empty'), x + 28, y + 100, w - 56, 20, '#bdb1ce')
  rows.forEach((row, i) => {
    const center = y + 65 + l.rowHeight * (i + 0.5)
    if (i % 2 === 1) rect(x + 19, center - l.rowHeight / 2, w - 38, l.rowHeight, '#191126')
    if (!row.continuation || !i) text(row.label, x + 26, center, 118, 18, '#c7b7db')
    if (row.meter) {
      const height = Math.min(24, l.rowHeight - 6)
      const column = {
        ...v,
        meter: row.meter,
        heading: false,
        rect: { x: x + 158, y: Math.round(center - height / 2), w: 395, h: height },
      }
      layers.stat.draw(b.events, column, () => paintTargetStat(column))
    } else text(row.value, x + 158, center, 395, l.size, row.color ?? '#fff')
  })
  const tool = (r: Rect, word: string, color: string) =>
    text(word, r.x + r.w / 2, r.y + r.h / 2, r.w - 9, 18, color, 'center')
  rect(x + 23, y + h - 59, w - 46, 2, '#655575')
  if (l.pages.length > 1) {
    tool(l.previous, '◀', '#ffdf43')
    tool(l.next, '▶', '#ffdf43')
    text(page + 1 + ' / ' + l.pages.length, l.next.x, l.next.y + 21, 116, 17, '#fff', 'center')
    text(b.i18n.t('guide.more'), x + 249, l.next.y + 21, 150, 16, '#c7b7db')
  }
  tool(l.close, b.i18n.t('ui.back'), '#ffdf43')
}

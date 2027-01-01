/** @file 查看页的排版和命中。只在小节连一页都装不下时拆开同一效果的文字。 */
import { paginate, typeset, type Rect, type Point } from '../../engine/index.ts'
import type { Ink } from '../paint.ts'
import { fontFace, limit, type Typeface } from '../typography.ts'
import type { GuideCard, GuideEntry } from './contents.ts'

/** @brief 单行排版结果。continuation 标记同一条目的后续行。 */
export interface GuideRow extends GuideEntry {
  continuation?: boolean
}
/** @brief 目标详情的面板、翻页和关闭按钮命中区，以及按实际字体测量的分页结果。 */
export interface GuideLayout {
  panel: Rect
  previous: Rect
  next: Rect
  close: Rect
  size: number
  rowHeight: number
  pages: readonly (readonly GuideRow[])[]
}
/** @brief 正文按字素与单词分行，按绘制时的可用宽度测量。 */
export function guideLayout(c: Ink, card: GuideCard, options: Typeface = {}): GuideLayout {
  const size = limit(options.size, 20, 14, 26)
  const h = limit(options.lineHeight, Math.max(39, size + 17), size + 8, 64)
  const max = Math.floor(264 / h)
  const pages: GuideRow[][] = [[]]
  let rows = pages[0]
  const push = (r: GuideRow) => {
    if (rows.length === max) {
      rows = []
      pages.push(rows)
    }
    rows.push(r)
  }
  c.save()
  try {
    c.font = fontFace(size, options.font)
    for (const r of card.rows) {
      if (r.meter || (!r.value.includes('\n') && c.measureText(r.value).width <= 395)) {
        push(r)
        continue
      }
      const lines = paginate(typeset(r.value), {
        width: 395,
        rows: 1,
        lineHeight: h,
        measure: (g) => Math.ceil(c.measureText(g).width),
      })
        .map((line) =>
          line
            .map((v) => v.value)
            .join('')
            .trim(),
        )
        .filter(Boolean)
      if (lines.length <= max && rows.length + lines.length > max) {
        rows = []
        pages.push(rows)
      }
      if (!lines.length) push(r)
      else lines.forEach((value, i) => push({ ...r, value, continuation: i > 0 }))
    }
  } finally {
    c.restore()
  }
  const count = Math.max(2, ...pages.map((p) => p.length)),
    height = count * h + 126
  const panel = { x: 92, y: Math.round((432 - height) / 2), w: 584, h: height }
  const y = panel.y + height - 53
  return {
    panel,
    size,
    rowHeight: h,
    pages,
    previous: { x: 109, y, w: 110, h: 42 },
    next: { x: 219, y, w: 110, h: 42 },
    close: { x: 505, y, w: 153, h: 42 },
  }
}
/** @brief 只有当前存在的按钮可点击，不会把点在行上的操作交给后方命令。 */
export function guideHit(layout: GuideLayout, p: Point) {
  for (const key of ['close', 'previous', 'next'] as const) {
    if (key !== 'close' && layout.pages.length === 1) continue
    const { x, y, w, h } = layout[key]
    if (p.x >= x && p.y >= y && p.x < x + w && p.y < y + h) return key
  }
}

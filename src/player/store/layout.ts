/** @file 默认商店在同一坐标系内布置台词、货架和指针命中范围。 */
import type { Rect, Point } from '../../engine/index.ts'
import type { StoreLayout, StoreView } from './model.ts'

/** @brief 默认版式每屏五项，行数可由自定义布局改变。 */
export function storeLayout(): StoreLayout {
  return {
    scene: { x: 0, y: 0, w: 768, h: 168 },
    list: { x: 10, y: 168, w: 336, h: 254 },
    info: { x: 350, y: 168, w: 408, h: 254 },
    back: { x: 640, y: 12, w: 116, h: 40 },
    previous: { x: 233, y: 174, w: 49, h: 40 },
    next: { x: 286, y: 174, w: 48, h: 40 },
    rows: Array.from({ length: 5 }, (_, i) => ({ x: 20, y: 216 + 39 * i, w: 316, h: 39 })),
    body: { x: 374, y: 225, w: 358, h: 119 },
    yes: { x: 364, y: 358, w: 180, h: 50 },
    no: { x: 556, y: 358, w: 188, h: 50 },
    more: { x: 545, y: 357, w: 197, h: 54 },
  }
}
/** @brief 触摸选择只在当前模式有效。确认页上点击背后的商品不会继续交易。 */
export function storeHit(v: StoreView, p: Point) {
  const hit = ({ x, y, w, h }: Rect) => p.x >= x && p.y >= y && p.x < x + w && p.y < y + h
  const l = v.layout
  if (hit(l.back)) return 'back'
  if (v.mode === 'confirm' && v.complete && v.part === v.parts - 1) {
    if (hit(l.yes)) return 'yes'
    if (hit(l.no)) return 'no'
    return
  }
  if (v.mode !== 'list') return hit(l.info) || hit(l.scene) ? 'more' : undefined
  if (v.parts > 1 && hit(l.more)) return 'more'
  if (v.rows.length > l.rows.length) {
    if (hit(l.previous)) return 'previous'
    if (hit(l.next)) return 'next'
  }
  const i = l.rows.findIndex(hit)
  if (i !== -1 && v.rows[i + v.first]) return i + v.first
}

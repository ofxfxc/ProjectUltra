/** @file 存档点绘图和触控热区。布局函数只取运行时快照。 */
import type { Game, CheckpointInfo, CheckpointResult, Rect, Point } from '../../engine/index.ts'

/** @brief 当前页的三条或更少存档摘要，槽位编号从零开始。 */
export interface SavePage {
  game: Game
  id: string
  title: string
  selected: number
  page: number
  pages: number
  files: readonly CheckpointInfo[]
  state: 'choose' | 'confirm' | CheckpointResult
  /** @brief 提供寄存箱入口。 */
  storage?: boolean
  time: number
  location: (room: string) => string
}

/** @brief 整个存档窗、每个可见存档、关闭和翻页的矩形，同时用于触摸。 */
export interface SaveLayout {
  box: Rect
  rows: Rect[]
  back: Rect
  storage?: Rect
  previous?: Rect
  next?: Rect
}

/** @brief 与存档行数匹配的默认黑白窗口，当前页不超过三行。 */
export function saveLayout(page: SavePage): SaveLayout {
  const h = (page.storage ? 188 : 140) + Math.min(3, Math.max(1, page.game.checkpoints.count)) * 56
  const box = { x: 104, y: (432 - h) / 2, w: 560, h }
  const { x, y, w } = box
  return {
    box,
    ...(page.storage ? { storage: { x: x + 18, y: y + h - 110, w: w - 36, h: 46 } } : {}),
    rows: page.files.map((_, i) => ({ x: x + 12, y: y + 70 + i * 56, w: w - 24, h: 56 })),
    back: { x: x + w - 116, y: y + h - 60, w: 100, h: 48 },
    ...(page.pages > 1
      ? {
          previous: { x: x + w - 126, y: y + 9, w: 48, h: 48 },
          next: { x: x + w - 64, y: y + 9, w: 48, h: 48 },
        }
      : {}),
  }
}

/** @brief 将指针转为当前页行号或窗口操作，留白区域不确认选择。 */
export function saveHit(layout: SaveLayout, point: Point) {
  const hit = (r: Rect) => point.x >= r.x && point.y >= r.y && point.x < r.x + r.w && point.y < r.y + r.h
  if (layout.storage && hit(layout.storage)) return 'storage'
  if (hit(layout.back)) return 'back'
  if (layout.previous && hit(layout.previous)) return 'previous'
  if (layout.next && hit(layout.next)) return 'next'
  const row = layout.rows.findIndex(hit)
  return row === -1 ? undefined : row
}

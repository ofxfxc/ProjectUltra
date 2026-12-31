/** @file 寄存箱的渲染与命中区域。左右独立分页，待领与寄存共享右列。 */
import type { Game, Point, Rect, Space, StorageSelection, Text } from '../../engine/index.ts'

/** @brief 一行物品快照。key 同时含物品编号与来源，不会把补领误当成取回。 */
export interface StorageRow extends StorageSelection {
  readonly key: string
  readonly label: string
  readonly description: string
  readonly blocked?: Text
}
/** @brief 每列独立记住焦点和翻页位置。index 为整列中的位置。 */
export interface StorageColumn {
  readonly rows: readonly StorageRow[]
  readonly space: Space
  readonly index: number
  readonly page: number
  readonly pages: number
}
/** @brief 当前寄存活动的只读视图，0 表示左列。 */
export interface StoragePage {
  readonly game: Game
  readonly id: string
  readonly title: string
  readonly time: number
  readonly current: 0 | 1
  readonly columns: readonly [StorageColumn, StorageColumn]
  readonly notice?: Text
  /** @brief 仅补领时右列隐藏寄存数据。 */
  readonly claimsOnly: boolean
}
/** @brief 单列当前可见的行和翻页按钮。 */
export interface StorageTrack {
  head: Rect
  rows: Rect[]
  previous?: Rect
  next?: Rect
}
/** @brief 一页的默认画框、提示区、关闭键和两列热区。 */
export interface StorageLayout {
  box: Rect
  tracks: [StorageTrack, StorageTrack]
  back: Rect
  hint: Rect
}
export const size = 5
/** @brief 生成与可见行数对应的画框。自定义布局可移动任意一行或操作。 */
export function storageLayout(view: StoragePage): StorageLayout {
  const column = (i: 0 | 1): StorageTrack => {
    const left = i === 0 ? 65 : 397,
      c = view.columns[i]
    return {
      head: { x: left, y: 86, w: 306, h: 42 },
      rows: c.rows
        .slice(c.page * size, c.page * size + size)
        .map((_, k) => ({ x: left, y: 129 + k * 40, w: 306, h: 40 })),
      ...(c.pages > 1
        ? {
            previous: { x: left + 53, y: 328, w: 60, h: 38 },
            next: { x: left + 193, y: 328, w: 60, h: 38 },
          }
        : {}),
    }
  }
  return {
    box: { x: 43, y: 23, w: 682, h: 386 },
    back: { x: 569, y: 34, w: 134, h: 45 },
    tracks: [column(0), column(1)],
    hint: { x: 65, y: 364, w: 638, h: 36 },
  }
}

/** @brief 只在真实行、列标题、关闭或翻页按钮内响应按压。空白区域不提交交易。 */
export function storageHit(layout: StorageLayout, point: Point) {
  const hit = (r: Rect) => point.x >= r.x && point.y >= r.y && point.x < r.x + r.w && point.y < r.y + r.h
  if (hit(layout.back)) return 'back'
  for (const i of [0, 1] as const) {
    const t = layout.tracks[i]
    if (hit(t.head)) return { column: i, turn: 0 }
    if (t.previous && hit(t.previous)) return { column: i, turn: -1 }
    if (t.next && hit(t.next)) return { column: i, turn: 1 }
    const line = t.rows.findIndex(hit)
    if (line >= 0) return { column: i, line }
  }
}

/** @file 在当前活动地形上寻找最近的安全落脚点。 */
import type { NPC, Point, Room, Rect } from './model.ts'
import { objectBody } from './body.ts'
import { screen } from './terrain.ts'

/**
 * @brief 在给定半径内找到离目标最近、队伍脚底能站立的位置。找不到返回 undefined。
 * @param npcs 可选的实时物件列表，忽略可穿过的物件和触发区。
 */
export function openGround(
  room: Room,
  point: Point,
  radius = 0,
  npcs: readonly NPC[] = [],
): Point | undefined {
  if (![point.x, point.y, radius].every(Number.isFinite) || radius < 0)
    throw RangeError('落点或搜索半径无效')
  const bounds = room.bounds ?? screen
  const x0 = bounds.x,
    x1 = x0 + bounds.w,
    y0 = bounds.y,
    y1 = y0 + bounds.h
  const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))
  const cx = clamp(point.x, x0, x1),
    cy = clamp(point.y, y0, y1)
  if (Math.hypot(point.x - cx, point.y - cy) > radius) return
  const columns = new Set<number>([cx])
  const rects: { left: number; right: number; top: number; bottom: number }[] = []
  const add = (left: number, right: number, top: number, bottom: number) => {
    if (
      left > point.x + radius ||
      right < point.x - radius ||
      top > point.y + radius ||
      bottom < point.y - radius
    )
      return
    rects.push({ left, right, top, bottom })
    if (left >= x0 && left <= x1) columns.add(left)
    if (right >= x0 && right <= x1) columns.add(right)
  }
  const solid = (r: Rect) => add(r.x - 7, r.x + r.w + 7, r.y - 3, r.y + r.h + 3)
  for (const r of room.solids ?? []) solid(r)
  for (const n of npcs) if (!n.zone && !n.passable) solid(objectBody(n))
  // 最近点要么与目标横坐标相同，要么在一条障碍边上。在每列合并重叠的开区间。
  rects.sort((a, b) => a.top - b.top)
  let distance = radius
  let best: Point | undefined
  const accept = (x: number, y: number) => {
    if (y < y0 || y > y1) return
    const d = Math.hypot(x - point.x, y - point.y)
    if (d <= distance && (!best || d < distance || y < best.y || (y === best.y && x < best.x))) {
      best = { x, y }
      distance = d
    }
  }
  for (const x of columns) {
    if (Math.abs(x - point.x) > distance) continue
    let start = 0,
      end = -Infinity
    for (const r of rects) {
      if (x <= r.left || x >= r.right) continue
      if (r.top >= end) {
        if (end >= cy) break
        start = r.top
      }
      end = Math.max(end, r.bottom)
    }
    if (start < cy && cy < end) {
      accept(x, start)
      accept(x, end)
    } else accept(x, cy)
    if (distance === 0) break
  }
  return best
}

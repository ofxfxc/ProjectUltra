/** @file 在当前活动地形上寻找最近的安全落脚点。 */
import type { NPC, Point, Room, Rect } from './model.ts'
import { Navigation } from './navigation.ts'
import { objectBody, checkBody } from './body.ts'
import { screen } from './terrain.ts'

/** @brief 掉落或出生位置的可选约束。只在指定 from 时计算地形连通性。 */
export interface GroundSearch {
  /** @brief 允许离目标的最远距离。openGround 缺省为 0，Loot.drop 缺省为 48。 */
  radius?: number
  /** @brief 要求从这里能走到落点，考虑当前实体的足迹。搜索半径不限制路径长度。 */
  from?: Point
  /** @brief 只排除落点中心，不妨碍途经，矩形边界可以落脚。 */
  avoid?: readonly Rect[]
}

/**
 * @brief 在给定半径内找到离目标最近、队伍脚底能站立的位置。找不到返回 undefined。
 * @param search 最大偏移距离，或包括可达起点和落点禁区的参数。
 * @param npcs 可选的实时物件列表，忽略可穿过的物件和触发区。
 */
export function openGround(
  room: Room,
  point: Point,
  search: number | GroundSearch = 0,
  npcs: readonly NPC[] = [],
): Point | undefined {
  const { radius = 0, from, avoid } = typeof search === 'number' ? { radius: search } : search
  if (from !== undefined && (!from || ![from.x, from.y].every(Number.isFinite)))
    throw RangeError('可达起点无效')
  if (avoid !== undefined && !Array.isArray(avoid)) throw RangeError('落点禁区无效')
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
  const bodies: Rect[] = []
  for (const n of npcs)
    if (!n.zone && !n.passable) {
      const body = objectBody(n)
      solid(body)
      if (from) bodies.push(body)
    }
  for (const r of avoid ?? []) {
    checkBody(r)
    add(r.x, r.x + r.w, r.y, r.y + r.h)
  }
  const nav = from ? new Navigation({ bounds, solids: [...(room.solids ?? []), ...bodies] }) : undefined
  if (from && nav && !nav.walkable(from)) return
  // 最近点要么与目标横坐标相同，要么在一条障碍边上。在每列合并重叠的开区间。
  rects.sort((a, b) => a.top - b.top)
  let distance = radius
  let best: Point | undefined
  const accept = (x: number, y: number) => {
    if (y < y0 || y > y1) return
    const d = Math.hypot(x - point.x, y - point.y)
    if (d <= distance && (!best || d < distance || y < best.y || (y === best.y && x < best.x))) {
      if (from && nav && !nav.clear(from, { x, y }) && !nav.reachable(from, { x, y })) return
      best = { x, y }
      distance = d
    }
  }
  for (const x of columns) {
    if (Math.abs(x - point.x) > distance) continue
    // 每段连通的空隙中只需比较离 cy 最近的一点。没有 from 时可在越过 cy 后提前结束。
    let start = y0
    for (const r of rects) {
      if (x <= r.left || x >= r.right || r.bottom <= start) continue
      if (r.top >= start) {
        const end = Math.min(r.top, y1)
        accept(x, clamp(cy, start, end))
        if (!nav && end >= cy) {
          start = Infinity
          break
        }
      }
      start = Math.max(start, r.bottom)
      if (start > y1) break
    }
    if (start <= y1) accept(x, Math.max(start, cy))
    if (distance === 0) break
  }
  return best
}

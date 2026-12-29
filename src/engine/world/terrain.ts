import type { Direction, NPC, Point, Rect, Room } from './model.ts'

export const screen: Rect = { x: 0, y: 0, w: 768, h: 432 }

export function inside(p: Point, r: Rect) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h
}

export function facing(dx: number, dy: number): Direction {
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right'
  return dy < 0 ? 'up' : 'down'
}

export function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

/** @brief 检查脚底中心是否出界，以及 14 × 6 的脚底碰撞盒是否与地形重叠。 */
export function walkable(room: Room, p: Point) {
  return (
    inside(p, room.bounds ?? screen) &&
    !room.solids?.some(
      (r) => p.x > r.x - 7 && p.x < r.x + r.w + 7 && p.y > r.y - 3 && p.y < r.y + r.h + 3,
    )
  )
}

// 将视线按矩形的横纵投影裁剪，两个区间相交时有障碍物挡在中间。
export function blocked(a: Point, b: Point, r: Rect) {
  let start = 0
  let end = 1
  for (const axis of ['x', 'y'] as const) {
    const lo = r[axis]
    const hi = lo + (axis === 'x' ? r.w : r.h)
    const delta = b[axis] - a[axis]
    if (delta === 0) {
      if (a[axis] < lo || a[axis] > hi) return false
    } else {
      const t1 = (lo - a[axis]) / delta
      const t2 = (hi - a[axis]) / delta
      start = Math.max(start, Math.min(t1, t2))
      end = Math.min(end, Math.max(t1, t2))
    }
  }
  return start <= end
}

/** @brief 选择 68 像素内距离最近且视线未被实体阻挡的交互对象。 */
export function nearest(room: Room, hero: Point, npcs: readonly NPC[]) {
  let target: NPC | undefined
  let best = Infinity
  for (const npc of npcs) {
    if (npc.zone || npc.patrol?.chase || !npc.lines.length) continue
    const d = distance(hero, npc)
    if (d > 68 || d >= best || room.solids?.some((r) => blocked(hero, npc, r))) continue
    target = npc
    best = d
  }
  return target
}

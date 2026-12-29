import type { Point, Rect, Room } from './model.ts'
import { blocked, distance, walkable } from './terrain.ts'

/** @brief 在地形拐角间按 A* 查找脚底可通过的折线。直达时不创建搜索节点。 */
export class Navigation {
  private readonly room: Room
  private readonly walls: Rect[]
  private corners?: Point[]
  constructor(room: Room) {
    this.room = room
    // 碰撞盒的外边允许相切。将墙体向内缩小极小量，避免裁剪误报。
    const epsilon = 1e-6
    this.walls = (room.solids ?? []).map(({ x, y, w, h }) => ({
      x: x - 7 + epsilon,
      y: y - 3 + epsilon,
      w: w + 14 - 2 * epsilon,
      h: h + 6 - 2 * epsilon,
    }))
  }

  clear(a: Point, b: Point) {
    return !this.walls.some((r) => blocked(a, b, r))
  }

  private nodes() {
    const points: Point[] = []
    for (const r of this.room.solids ?? []) {
      for (const x of [r.x - 7, r.x + r.w + 7])
        for (const y of [r.y - 3, r.y + r.h + 3]) {
          const p = { x, y }
          if (walkable(this.room, p)) points.push(p)
        }
    }
    return points
  }

  /** @brief 原点与终点本身不进入缓存，防止追逐一段时间后路径表无限增长。 */
  route(a: Point, b: Point): Point[] {
    if (this.clear(a, b)) return [b]
    this.corners ??= this.nodes()
    const open = new Set([a])
    const closed = new Set<Point>()
    const cost = new Map([[a, 0]]),
      estimate = new Map([[a, distance(a, b)]]),
      parent = new Map<Point, Point>()
    while (open.size) {
      let best = Infinity,
        current = a
      for (const p of open) {
        const score = estimate.get(p)!
        if (score < best) {
          current = p
          best = score
        }
      }
      if (this.clear(current, b)) {
        const steps = [b]
        for (let p = current; p !== a; p = parent.get(p)!) steps.unshift(p)
        return steps
      }
      open.delete(current)
      closed.add(current)
      for (const q of this.corners) {
        if (closed.has(q)) continue
        const next = cost.get(current)! + distance(current, q)
        if (next >= (cost.get(q) ?? Infinity) || !this.clear(current, q)) continue
        parent.set(q, current)
        cost.set(q, next)
        estimate.set(q, next + distance(q, b))
        open.add(q)
      }
    }
    return []
  }
}

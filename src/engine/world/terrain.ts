import { interactionPoint } from './body.ts'
import type { Direction, Interaction, NPC, Point, Rect, Room } from './model.ts'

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

/** @internal 取第一个与 14 × 6 脚底碰撞盒重叠的障碍。 */
export function wall(room: Room, p: Point) {
  return room.solids?.find(
    (r) => p.x > r.x - 7 && p.x < r.x + r.w + 7 && p.y > r.y - 3 && p.y < r.y + r.h + 3,
  )
}

/** @brief 检查脚底中心是否出界，以及 14 × 6 的脚底碰撞盒是否与地形重叠。 */
export function walkable(room: Room, p: Point) {
  return inside(p, room.bounds ?? screen) && !wall(room, p)
}

/** @brief 线段首次与矩形相交的位置，按全长的比例表示，未相交返回 undefined。 */
export function intersection(a: Point, b: Point, r: Rect): number | undefined {
  let start = 0
  let end = 1
  for (const axis of ['x', 'y'] as const) {
    const lo = r[axis]
    const hi = lo + (axis === 'x' ? r.w : r.h)
    const delta = b[axis] - a[axis]
    if (delta === 0) {
      if (a[axis] < lo || a[axis] > hi) return
    } else {
      const t1 = (lo - a[axis]) / delta
      const t2 = (hi - a[axis]) / delta
      start = Math.max(start, Math.min(t1, t2))
      end = Math.min(end, Math.max(t1, t2))
    }
  }
  return start <= end ? start : undefined
}

export function blocked(a: Point, b: Point, r: Rect) {
  return intersection(a, b, r) !== undefined
}

/** @brief 在一段实际经过的路径上取最近点检测圆形接触，避免高速对象跨过窄触发区。 */
export function touchesAlong(
  x: number,
  y: number,
  end: Point,
  center: Point,
  radius: number,
  room: Room,
) {
  const dx = end.x - x,
    dy = end.y - y
  const length = dx * dx + dy * dy
  const u =
    length === 0 ? 0 : Math.max(0, Math.min(1, ((center.x - x) * dx + (center.y - y) * dy) / length))
  const px = x + u * dx,
    py = y + u * dy
  if ((px - center.x) ** 2 + (py - center.y) ** 2 > radius * radius) return false
  const contact = { x: px, y: py }
  return !room.solids?.some((r) => blocked(center, contact, r))
}

/** @brief 预检、模板还原和动态覆盖共用同一套范围校验。 */
export function checkInteraction(rules: Interaction) {
  if (
    !rules ||
    typeof rules !== 'object' ||
    Array.isArray(rules) ||
    (rules.enabled !== undefined && typeof rules.enabled !== 'boolean') ||
    [rules.priority, rules.reach, rules.promptX, rules.promptY].some(
      (v) => v !== undefined && !Number.isFinite(v),
    ) ||
    (rules.reach ?? 68) < 0
  )
    throw new RangeError('手动交互范围、优先级或提示偏移无效')
}

/** @brief 先应用交互覆盖，再做距离与视线检查。相同优先级、相同距离时保留地图顺序。 */
export function nearest(
  room: Room,
  hero: Point,
  npcs: readonly NPC[],
  resolve?: (npc: NPC, distance: number) => Interaction,
) {
  let target: { npc: NPC; rules: Interaction; distance: number } | undefined
  for (const npc of npcs) {
    if (npc.zone) continue
    const point = npc.useOffset ? interactionPoint(npc) : npc
    const d = distance(hero, point)
    const rules = resolve?.(npc, d) ?? npc.interaction ?? {}
    if (
      ((!npc.lines.length || npc.patrol?.chase) && rules.enabled !== true) ||
      rules.enabled === false ||
      d > (rules.reach ?? 68)
    )
      continue
    if (target) {
      const rank = (rules.priority ?? 0) - (target.rules.priority ?? 0)
      if (rank < 0 || (rank === 0 && d >= target.distance)) continue
    }
    if (room.solids?.some((r) => blocked(hero, point, r))) continue
    target = { npc, rules, distance: d }
  }
  return target
}

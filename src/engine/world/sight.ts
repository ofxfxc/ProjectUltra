/** @file 实际观测判定与可视扇形共用当前房间的动态阻挡物。 */
import type { Point, Direction, Pursuit, Room } from './model.ts'
import type { AgentSave } from './pursuit.ts'
import { blocked, intersection } from './terrain.ts'

/** @brief 巡逻角色的坐标、朝向与警觉状态。 */
export type Observer = Pick<AgentSave, 'x' | 'y' | 'dir' | 'state'>
export const sight: Record<Direction, Point> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
}
function tracking(a: Observer) {
  return a.state === 'chase' || a.state === 'search' || a.state === 'alert'
}
function radius(a: Observer, rule: Pursuit) {
  return rule.radius * (tracking(a) ? 1.35 : 1)
}
function halfAngle(a: Observer, rule: Pursuit) {
  return tracking(a) ? Math.PI : ((rule.fov ?? 360) * Math.PI) / 360
}

/** @brief 目标在视野内且未被墙遮挡时返回 true。警觉后会环顾四周。 */
export function canSee(a: Observer, rule: Pursuit, target: Point, room: Room) {
  const dx = target.x - a.x,
    dy = target.y - a.y,
    d = Math.hypot(dx, dy)
  if (d > radius(a, rule)) return false
  const front = sight[a.dir]
  if (front.x * dx + front.y * dy < Math.cos(halfAngle(a, rule)) * d - 1e-8) return false
  return !room.solids?.some((r) => blocked(target, a, r))
}

/**
 * @brief 为视野可视化生成按角度排列的多边形。碰撞检测仍使用 canSee 的精确线段。
 * @details 向墙角两侧各补一条射线，狭长遮挡物不会因弧线离散化而消失。
 */
export function sightArea(a: Observer, rule: Pursuit, room: Room): Point[] {
  const v = sight[a.dir],
    center = Math.atan2(v.y, v.x),
    half = halfAngle(a, rule),
    length = radius(a, rule)
  const steps = 2 * Math.max(1, Math.ceil(half * 12))
  const angles = Array.from({ length: steps + 1 }, (_, i) => ((2 * i) / steps - 1) * half)
  for (const r of room.solids ?? []) {
    for (const x of [r.x, r.x + r.w])
      for (const y of [r.y, r.y + r.h]) {
        const angle = Math.atan2(y - a.y, x - a.x) - center
        const relative = Math.atan2(Math.sin(angle), Math.cos(angle))
        for (const t of [relative - 1e-6, relative, relative + 1e-6])
          if (Math.abs(t) < half) angles.push(t)
      }
  }
  const out: Point[] = []
  if (half < Math.PI) out.push({ x: a.x, y: a.y })
  for (const angle of angles.sort((l, r) => l - r)) {
    const dx = length * Math.cos(angle + center),
      dy = length * Math.sin(angle + center)
    const target = { x: a.x + dx, y: a.y + dy }
    let t = 1
    for (const r of room.solids ?? []) t = Math.min(t, intersection(a, target, r) ?? 1)
    out.push({ x: a.x + dx * t, y: a.y + dy * t })
  }
  return out
}

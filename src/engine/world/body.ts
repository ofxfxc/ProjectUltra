/** @file NPC 和模板物件共用的局部占地。和图像、交互范围及事件区域独立。 */
import type { NPC, Rect, Point } from './model.ts'

export const base = { x: -9, y: -6, w: 18, h: 12 }

/** @brief 将交互点从物件局部坐标换算到当前房间。返回独立坐标，移动代理使用实时脚底。 */
export function interactionPoint(npc: Pick<NPC, 'x' | 'y' | 'useOffset'>): Point {
  const d = npc.useOffset
  return { x: npc.x + (d?.x ?? 0), y: npc.y + (d?.y ?? 0) }
}

/** @internal 限制交互中心，避免无效值污染距离和可视性检测。 */
export function checkOffset(npc: Pick<NPC, 'x' | 'y' | 'useOffset'>) {
  const d = npc.useOffset
  if (d !== undefined && (!d || ![d.x, d.y, npc.x + d.x, npc.y + d.y].every(Number.isFinite)))
    throw new RangeError('交互点偏移无效')
}

/** @brief 物件的接触范围。显式半径优先，关闭计划接触时为零，和能否手动交谈无关。 */
export function npcContactRadius(npc: Pick<NPC, 'touch' | 'patrol'>, contact = true): number {
  const chase = npc.patrol?.chase
  return contact ? (npc.touch ?? (chase && chase.contact !== false ? 22 : 0)) : 0
}

/** @brief 非空且有限。局部矩形可相对 NPC 脚底向任意方向平移。 */
export function checkBody(r: Rect) {
  if (!r || ![r.x, r.y, r.w, r.h, r.x + r.w, r.y + r.h].every(Number.isFinite) || r.w <= 0 || r.h <= 0)
    throw RangeError('物件占地须为有效矩形')
}

/** @brief 把局部碰撞矩形转换为世界坐标。输入不含扩张量，返回值为独立副本。 */
export function objectBody(npc: Pick<NPC, 'x' | 'y' | 'body'>): Rect {
  const b = npc.body ?? base
  return { x: npc.x + b.x, y: npc.y + b.y, w: b.w, h: b.h }
}

/** @brief 与 14 × 6 的队员脚底盒相交。贴边可通行，内层步进不分配临时矩形。 */
export function occupied(p: Point, n: NPC) {
  if (n.passable || n.zone) return false
  const b = n.body ?? base
  const x = n.x + b.x,
    y = n.y + b.y
  return p.x > x - 7 && p.x < x + b.w + 7 && p.y > y - 3 && p.y < y + b.h + 3
}

/** @file 对话已经交还控制权时才尝试通过门。条件阻止、被事件取消和落点不可用是三种不同结果。 */
import { interactionPoint } from '../../engine/index.ts'
import type { NPC, ObjectLife, Point, World } from '../../engine/index.ts'
import { sfx } from '../../player/index.ts'
import { district, type Atlas, type District } from './atlas.ts'
import { gateName } from './ground-story.ts'
import { openFoot } from './ground.ts'
import type { Piece } from './pieces.ts'
import { send } from './signals.ts'
import { facings, type Route } from './route.ts'
import { flash } from './receipt.ts'
import { reveal } from './reveal.ts'

/** @brief 未连通或条件不足时只读锁门对白。允许通行时没有空白对话框。 */
export function lockedLines(p: Piece): NPC['lines'] {
  const r = p.route
  const text = '@' + p.id
  if (!r) return [{ text }]
  if (!r.require) return []
  const flag = gateName(r.require)
  return [r.unless ? { text, requires: flag } : { text, unless: flag }]
}
function unlocked(world: World, route: Route) {
  return !route.require || world.has(gateName(route.require)) !== !!route.unless
}

const vectors = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] } as const

/** @brief 优先从门前向外走，若被占用再检查两侧和背面。仍无处落脚才尝试出生点。 */
export function* destinations(page: District, route: Route): Generator<Point> {
  const anchor = page.pieces?.find((p) => p.id === route.anchor)
  if (anchor) {
    const start = facings.indexOf(route.facing)
    const point = interactionPoint(anchor)
    for (const turn of [0, 1, 3, 2]) {
      const [dx, dy] = vectors[facings[(start + turn) % 4]]
      // 避开接触半径，以便落地后再次靠近同一扇门。
      const gap = route.stride || 44
      const margin = anchor.sensor === 'touch' ? Math.max(anchor.reach + 12, gap) : gap
      for (const step of [
        margin,
        margin + 16,
        margin + 32,
        ...(gap !== 44 ? [44, 60, 76] : []),
        32,
        24,
      ]) {
        if (anchor.sensor === 'touch' && step <= anchor.reach) continue
        const at = { x: point.x + step * dx, y: point.y + step * dy }
        if (!page.map.ground || openFoot(page.map.ground, at)) yield at
      }
    }
  }
  yield page.map.spawn
}

/** @brief 所有出口都走 room:before。拦截、无落点和未解锁均不消耗道具，也不写入成功信号。 */
export function mountDoor(life: ObjectLife, d: Atlas, p: Piece) {
  const { world, scope, id } = life
  const r = p.route
  if (!r) return
  let allowed = false
  scope.on(
    'npc:interact',
    () => {
      allowed = unlocked(world, r)
    },
    { target: id },
  )
  scope.on(
    'dialogue:end',
    () => {
      if (!allowed) return
      allowed = false
      if (!unlocked(world, r)) return
      const page = district(d, r.to)
      if (!page) return
      const at = world.landing(r.to, destinations(page, r))
      if (!at || !world.travel(r.to, at, r.facing)) {
        flash(world, world.agent(p.id) ?? p, '×', '#ff8391')
        sfx('error')
        return
      }
      // travel 在这里已同步切换房间，原物件作用域已经结束。
      reveal(world, r.effect)
      if (p.write !== 'none') send(world, p.channel, p.write)
      sfx('door')
    },
    { target: id },
  )
}

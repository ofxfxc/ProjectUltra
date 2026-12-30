/** @file 临时离队时的导航。采用和角色相同的足底；所有离队成员共用同一份静态障碍快照。 */
import { objectBody } from './body.ts'
import { Navigation } from './navigation.ts'
import { distance, facing } from './terrain.ts'
import type { Actor, Point, Rect } from './model.ts'
import type { World } from '../world.ts'

/** @internal 仅当有成员请求导航时检查 NPC。无阻挡物时直接复用地图的导航。 */
export class EscortRoute {
  private map?: Navigation
  private signature = ''
  private local?: Navigation
  sample(w: World) {
    const map = w.navigation
    const walls: Rect[] = []
    for (const n of w.npcs) if (!n.passable && !n.zone) walls.push(objectBody(n))
    if (!walls.length) return map
    const signature = JSON.stringify(walls)
    if (this.local && this.map === map && this.signature === signature) return this.local
    this.map = map
    this.signature = signature
    return (this.local = new Navigation({ ...w.room, solids: [...(w.room.solids ?? []), ...walls] }))
  }
}

type Route = { nav: Navigation; x: number; y: number; goal: Point; path: Point[]; i: number }
const routes = new WeakMap<Actor, Route>()
/** @brief 同一条路只求解一次，受阻时也缓存空路。改图、换目标、瞬移或有实体进入时重新求路。 */
function waypoints(actor: Actor, nav: Navigation, goal: Point) {
  const last = routes.get(actor)
  if (
    last &&
    last.nav === nav &&
    last.x === actor.x &&
    last.y === actor.y &&
    last.goal.x === goal.x &&
    last.goal.y === goal.y
  )
    return last
  const record = {
    nav,
    x: actor.x,
    y: actor.y,
    goal: { x: goal.x, y: goal.y },
    path: nav.route(actor, goal),
    i: 0,
  }
  routes.set(actor, record)
  return record
}

/** @brief 依次走完转折点，不截弯。即使同一子步抵达终点也保留最后一段的朝向。 */
export function march(actor: Actor, nav: Navigation, goal: Point, speed: number, dt: number) {
  const route = waypoints(actor, nav, goal)
  let remaining = speed * dt
  let walked = 0
  for (; route.i < route.path.length; route.i++) {
    const at = route.path[route.i]
    const length = distance(actor, at)
    if (length === 0) continue
    if (remaining <= 0) break
    const dx = at.x - actor.x,
      dy = at.y - actor.y
    actor.dir = facing(dx, dy)
    if (remaining < length) {
      const f = remaining / length
      actor.x += f * dx
      actor.y += f * dy
      walked += remaining
      break
    }
    actor.x = at.x
    actor.y = at.y
    walked += length
    remaining -= length
  }
  route.x = actor.x
  route.y = actor.y
  const arrived = actor.x === goal.x && actor.y === goal.y
  actor.running = !!walked && !arrived && speed > 160
  actor.walk = walked && !arrived ? Math.max(0, actor.walk) + dt : -1
  return arrived ? 'arrived' : walked ? 'moving' : 'blocked'
}

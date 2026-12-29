import type { Actor, Direction, Footprint, NPC, Point, Room } from './model.ts'
import { distance, facing, walkable } from './terrain.ts'

export const stride = (run = false) => (run ? 210 : 128)
const flow: Record<Direction, Point> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
}

/** @brief 沿出生点背后寻找可行走的队列。逐像素检查整条路径，不会将跟随者放进墙里。 */
function formation(
  room: Room,
  npcs: readonly NPC[],
  start: Actor,
  length: number,
  gap: number,
): Footprint[] {
  const route: Footprint[] = [{ x: start.x, y: start.y }]
  if (room.follow?.formation !== 'line' || !length) return route
  const safe = (p: Point) =>
    walkable(room, p) &&
    !npcs.some((n) => !n.zone && !n.passable && Math.abs(n.x - p.x) < 16 && Math.abs(n.y - p.y) < 9)
  const back = flow[start.dir]
  const directions = [back, { x: -back.y, y: back.x }, { x: back.y, y: -back.x }]
  for (const d of directions) {
    if (
      route.length > 1 &&
      d === directions[2] &&
      route.at(-2)!.dir === facing(directions[1].x, directions[1].y)
    )
      break
    const prev = route.at(-1)!
    let travelled = 0
    for (let step = 1; step <= Math.ceil(length); step++) {
      const k = Math.min(step, length)
      const end = { x: prev.x - d.x * k, y: prev.y - d.y * k }
      if (!safe(end) || route.slice(0, -1).some((p) => distance(end, p) < 12)) break
      travelled = k
    }
    if (travelled < length && travelled >= gap) travelled = Math.floor(travelled / gap) * gap
    if (!travelled) continue
    prev.dir = facing(d.x, d.y)
    prev.running = false
    route.push({ x: prev.x - d.x * travelled, y: prev.y - d.y * travelled })
    length -= travelled
    if (length <= 0) break
    if (route.length >= 3) break
  }
  return route
}

function collinear(a: Point, b: Point, c: Point) {
  const u = b.x - a.x,
    v = b.y - a.y,
    x = c.x - b.x,
    y = c.y - b.y
  return u * x + v * y > 0 && Math.abs(u * y - v * x) < 1e-7
}

/** @brief 保留真实拐角、朝向与变速点，合并同方向的直线段。新点在数组头部。 */
export class Trail {
  readonly path: Footprint[]
  private readonly gap: number
  private readonly timed: boolean
  constructor(hero: Actor, count: number, room: Room, npcs: readonly NPC[], restore?: Footprint[]) {
    const { delay, spacing } = room.follow ?? {}
    this.timed = delay !== undefined
    this.gap = delay ?? spacing ?? 32
    if (!Number.isFinite(this.gap) || this.gap <= 0) throw new RangeError('跟随间隔必须为正数')
    const pixels = this.gap * (this.timed ? stride() : 1)
    this.path = restore ?? formation(room, npcs, hero, count * pixels, pixels)
    if (count && distance(this.path[0], hero) > 1e-8) this.record(hero)
  }

  record(hero: Actor) {
    const [recent, older] = this.path
    if (recent.x === hero.x && recent.y === hero.y) return
    const dir = hero.dir
    const running = !!hero.running
    const point = { x: hero.x, y: hero.y, dir, running }
    if (older && recent.dir === dir && recent.running === running && collinear(older, recent, point))
      this.path[0] = point
    else this.path.unshift(point)
  }

  /** @brief 同步队员。按行程时间模式下，冲刺的跟随间距会自然变长，停步后保留队形。 */
  sample(followers: Actor[], dt: number) {
    let index = 0,
      used = 0
    for (let j = 0; j < followers.length; j++) {
      const target = this.gap * (j + 1)
      let a = this.path[index],
        z = this.path[index + 1]
      let ratio = 0
      while (z) {
        const length = distance(a, z) / (this.timed ? stride(a.running) : 1)
        if (length > 0 && used + length >= target - 1e-10) {
          ratio = Math.min(1, Math.max(0, (target - used) / length))
          break
        }
        used += length
        a = z
        index++
        z = this.path[index + 1]
      }
      const x = z ? a.x + (z.x - a.x) * ratio : a.x
      const y = z ? a.y + (z.y - a.y) * ratio : a.y
      const f = followers[j]
      const moved = Math.hypot(f.x - x, f.y - y) > 1e-7
      if (z) f.dir = a.dir ?? facing(a.x - z.x, a.y - z.y)
      else if (index > 0) f.dir = this.path[index - 1].dir ?? f.dir
      f.running = moved && !!a.running
      f.walk = moved && dt > 0 ? Math.max(0, f.walk) + dt : -1
      f.x = x
      f.y = y
    }
    if (this.path.length > index + 2) this.path.length = index + 2
  }
}

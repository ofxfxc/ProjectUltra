import type { Progress } from './progress.ts'
import type { Actor, Direction, Exit, NPC, Point, Rect, Room } from './model.ts'

const screen: Rect = { x: 0, y: 0, w: 768, h: 432 }
const spacing = 32

function inside(p: Point, r: Rect) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h
}

function facing(dx: number, dy: number): Direction {
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right'
  return dy < 0 ? 'up' : 'down'
}

function distance(a: Point, b: Point) {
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
function blocked(a: Point, b: Point, r: Rect) {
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
    const d = distance(hero, npc)
    if (d > 68 || d >= best || room.solids?.some((r) => blocked(hero, npc, r))) continue
    target = npc
    best = d
  }
  return target
}

/** @brief 沿实际走过的折线按等距采样，队员走到拐角后才转弯。 */
export class Party {
  readonly hero: Actor
  readonly followers: Actor[]
  readonly trail: Point[]

  /** @brief 从出生点或最近的行进轨迹恢复队伍。 */
  constructor(count: number, spawn: Point, dir: Direction = 'down', trail?: Point[]) {
    const { x, y } = spawn
    this.hero = { x, y, dir, walk: -1 }
    this.followers = Array.from({ length: count }, () => ({ ...this.hero }))
    this.trail = trail ?? [{ x, y }]
    this.follow(0)
    this.stop()
  }

  /** @brief 使全队停止步行动画。 */
  stop() {
    this.hero.walk = -1
    for (const f of this.followers) f.walk = -1
  }

  private follow(dt: number) {
    let from: Point = this.hero
    let travelled = 0
    let i = 0
    for (let j = 0; j < this.followers.length; j++) {
      const target = (j + 1) * spacing
      while (i < this.trail.length && travelled + distance(from, this.trail[i]) < target) {
        travelled += distance(from, this.trail[i])
        from = this.trail[i++]
      }
      const to = this.trail[i] ?? from
      const k = to === from ? 0 : (target - travelled) / distance(from, to)
      const x = from.x + k * (to.x - from.x)
      const y = from.y + k * (to.y - from.y)
      const f = this.followers[j]
      if (f.x === x && f.y === y) f.walk = -1
      else {
        f.dir = facing(from.x - to.x, from.y - to.y)
        f.walk = Math.max(0, f.walk) + dt
        f.x = x
        f.y = y
      }
    }
    if (this.trail.length > i + 1) this.trail.length = i + 1
  }

  /** @brief 归一化斜向速度，分轴处理碰撞。每小步不超过一像素，以免越过狭窄的出口。 */
  move(
    dt: number,
    held: ReadonlySet<string>,
    room: Room,
    npcs: readonly NPC[],
    progress: Progress,
  ): Exit | NPC | undefined {
    const dx = Number(held.has('right')) - Number(held.has('left'))
    const dy = Number(held.has('down')) - Number(held.has('up'))
    const magnitude = Math.hypot(dx, dy)
    if (!magnitude || dt <= 0 || !Number.isFinite(dt)) {
      this.stop()
      return
    }
    const hero = this.hero
    hero.dir = facing(dx, dy)
    const length = dt * (held.has('back') ? 210 : 128)
    const steps = Math.ceil(length)
    const step = length / steps / magnitude
    const b = room.bounds ?? screen
    const overlaps = (p: Point, n: NPC) => Math.abs(p.x - n.x) < 16 && Math.abs(p.y - n.y) < 9
    const free = (p: Point) =>
      walkable(room, p) && !npcs.some((n) => !n.passable && overlaps(p, n) && !overlaps(hero, n))
    let touched: NPC | undefined
    let moved = false
    for (let i = 0; i < steps; i++) {
      const { x, y } = hero
      const nx = Math.max(b.x, Math.min(b.x + b.w, x + dx * step))
      const ny = Math.max(b.y, Math.min(b.y + b.h, y + dy * step))
      if (dx && free({ x: nx, y })) hero.x = nx
      if (dy && free({ x: hero.x, y: ny })) hero.y = ny
      if (x === hero.x && y === hero.y) break
      moved = true
      const exit = room.exits?.find((e) => progress.allows(e) && inside(hero, e) && !inside({ x, y }, e))
      if (exit) return exit
      if (this.followers.length && distance(hero, this.trail[0]) >= 2) {
        this.trail.unshift({ x: hero.x, y: hero.y })
      }
      touched = npcs.find(
        (n) =>
          n.touch !== undefined &&
          distance(hero, n) <= n.touch &&
          distance({ x, y }, n) > n.touch &&
          !room.solids?.some((r) => blocked(hero, n, r)),
      )
      if (touched) break
    }
    hero.walk = moved ? Math.max(0, hero.walk) + dt : -1
    this.follow(dt)
    return touched
  }
}

import { advanceGait, restGait } from './gait.ts'
import type { Progress } from './progress.ts'
import type { Actor, Direction, Exit, NPC, Point, Room, Footprint } from './model.ts'
import { occupied, interactionPoint } from './body.ts'
import { inside, facing, distance, screen, touchesAlong, walkable } from './terrain.ts'
import type { Velocity } from './drive.ts'
import { Escorts } from './escorts.ts'
import { Trail } from './trail.ts'
export { nearest, walkable } from './terrain.ts'

/** @brief 沿实际走过的折线按等距采样，队员走到拐角后才转弯。 */
export class Party {
  readonly hero: Actor
  readonly followers: Actor[]
  readonly escorts: Escorts
  private route: Trail
  get trail() {
    return this.route.path
  }

  /** @brief 从出生点或最近的行进轨迹恢复队伍。 */
  constructor(
    count: number,
    room: Room,
    npcs: readonly NPC[],
    spawn = room.spawn,
    dir: Direction = room.facing ?? 'down',
    trail?: Footprint[],
  ) {
    const { x, y } = spawn
    this.hero = { x, y, dir, walk: -1 }
    this.followers = Array.from({ length: count }, () => ({ ...this.hero }))
    this.escorts = new Escorts(this.followers)
    this.route = new Trail(this.hero, count, room, npcs, trail)
    this.route.sample(this.followers, 0)
    this.stop()
  }

  /** @brief 恢复房间的默认队形。不会移动队长或改变其朝向。 */
  regroup(room: Room, npcs: readonly NPC[], dir: Direction) {
    this.escorts.reset()
    this.route = new Trail({ ...this.hero, dir }, this.followers.length, room, npcs)
    this.route.sample(this.followers, 0)
  }

  /** @brief 使全队停止步行动画。 */
  stop(all = true) {
    if (all) this.escorts.stop()
    for (const unit of [this.hero, ...this.followers]) {
      restGait(unit)
    }
  }

  /** @brief 归一化斜向速度，分轴处理碰撞。每小步不超过一像素，以免越过狭窄的出口。 */
  move(
    dt: number,
    motion: Velocity,
    room: Room,
    npcs: readonly NPC[],
    progress: Progress,
    crossed?: (from: Point) => boolean,
    stopped?: (from: Point, attempt: Point) => void,
  ): Exit | NPC | undefined {
    const { vx: dx, vy: dy } = motion
    if (motion.facing) this.hero.dir = motion.facing
    const magnitude = Math.hypot(dx, dy)
    if (!magnitude || dt <= 0 || !Number.isFinite(dt)) {
      this.stop(false)
      return
    }
    const hero = this.hero
    hero.dir = motion.facing ?? facing(dx, dy)
    hero.running = motion.running ?? false
    const length = dt * magnitude
    const steps = Math.ceil(length)
    // 按各轴已成功通过的小步数从原点求值，末步准确抵达目标面。累加误差可能使贴地的最后一步误入地形。
    const ox = hero.x,
      oy = hero.y
    let ax = 0,
      ay = 0
    const b = room.bounds ?? screen
    const free = (p: Point) =>
      walkable(room, p) && !npcs.some((n) => occupied(p, n) && !occupied(hero, n))
    const previous = { x: 0, y: 0 }
    let touched: NPC | Exit | undefined
    let travel = 0
    for (let i = 0; i < steps; i++) {
      const { x, y } = hero
      const aimX = ox + dx * dt * ((ax + 1) / steps),
        aimY = oy + dy * dt * ((ay + 1) / steps)
      const nx = Math.max(b.x, Math.min(b.x + b.w, aimX))
      const ny = Math.max(b.y, Math.min(b.y + b.h, aimY))
      if (dx && free({ x: nx, y })) {
        hero.x = nx
        ax++
      }
      if (stopped && dx && hero.x !== aimX) stopped(hero, { x: hero.x !== nx ? nx : aimX, y })
      if (dy && free({ x: hero.x, y: ny })) {
        hero.y = ny
        ay++
      }
      if (stopped && dy && hero.y !== aimY) stopped(hero, { x: hero.x, y: hero.y !== ny ? ny : aimY })
      if (x === hero.x && y === hero.y) break
      travel += Math.hypot(hero.x - x, hero.y - y)
      const exit = room.exits?.find((e) => progress.allows(e) && inside(hero, e) && !inside({ x, y }, e))
      if (this.followers.length) this.route.record(hero)
      if (crossed) {
        previous.x = x
        previous.y = y
        if (crossed(previous)) break
      }
      if (exit) {
        touched = exit
        break
      }
      touched = npcs.find((n) => {
        if (n.zone) return inside(hero, n.zone) && !inside({ x, y }, n.zone)
        if (n.patrol || n.touch === undefined) return false
        const point = n.useOffset ? interactionPoint(n) : n
        return distance({ x, y }, point) > n.touch && touchesAlong(x, y, hero, point, n.touch, room)
      })
      if (touched) break
    }
    advanceGait(hero, dt, travel, hero.running)
    this.route.sample(this.followers, dt)
    return touched
  }
}

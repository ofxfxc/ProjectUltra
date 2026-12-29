import type { Actor, Direction, NPC, Patrol, Point, Room } from './model.ts'
import { blocked, distance, facing, walkable } from './terrain.ts'
import { Navigation } from './navigation.ts'

/** @brief 当前动作。search 是失去视线后的搜索，return 是脱离追击后回到巡逻路线。 */
export type Behaviour = 'patrol' | 'alert' | 'chase' | 'search' | 'return'
/** @brief 发给表现层的瞬时通知，重载存档不会重放。 */
export type FieldSignal = 'notice' | 'escape' | 'contact'
export type SignalSink = (signal: FieldSignal, npc: NPC) => void

/** @brief 可序列化的移动对象快照。路径缓存根据地形重建。 */
export interface AgentSave extends Actor {
  id: string
  state: Behaviour
  index: number
  wait: number
  grace: number
  speed: number
  lastSeen?: Point
  touching: boolean
}

const sight: Record<Direction, Point> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  down: { x: 0, y: 1 },
  up: { x: 0, y: -1 },
}
function position(p: Point) {
  return { x: p.x, y: p.y }
}
function valid(room: Room, p: Point) {
  return !!p && Number.isFinite(p.x) && Number.isFinite(p.y) && walkable(room, p)
}
function clone(a: AgentSave) {
  return { ...a, ...(a.lastSeen ? { lastSeen: position(a.lastSeen) } : {}) }
}
function validate(n: NPC, room: Room, s: Patrol) {
  const c = s.chase
  const positive = [s.speed, c?.radius, c?.fov, c?.acceleration, c?.speed, n.touch]
  const nonnegative = [s.pause, c?.memory, c?.alert, c?.grace]
  if (
    !valid(room, n) ||
    (s.facing !== undefined && !Object.hasOwn(sight, s.facing)) ||
    s.waypoints?.some((p) => !valid(room, p)) ||
    positive.some((x) => x !== undefined && (!Number.isFinite(x) || x <= 0)) ||
    nonnegative.some((x) => x !== undefined && (!Number.isFinite(x) || x < 0)) ||
    (c?.fov ?? 360) > 360
  )
    throw new RangeError('巡逻配置或落点无效 ' + n.id)
}

class Agent {
  readonly spec: Patrol
  readonly npc: NPC
  private readonly home: Point
  private readonly route: readonly Point[]
  private target?: Point
  private steps: Point[] = []
  a: AgentSave

  constructor(n: NPC, room: Room) {
    this.spec = n.patrol!
    validate(n, room, this.spec)
    this.npc = { ...n, passable: n.passable ?? !!this.spec.chase }
    this.home = position(n)
    this.route = [...(this.spec.waypoints ?? []), this.home]
    this.a = {
      id: n.id,
      x: n.x,
      y: n.y,
      dir: this.spec.facing ?? 'down',
      walk: -1,
      running: false,
      state: 'patrol',
      index: 0,
      wait: 0,
      grace: 0,
      speed: 0,
      touching: false,
    }
  }

  restore(s: AgentSave, room: Room) {
    const sees = ['alert', 'search', 'chase'].includes(s.state)
    if (
      !valid(room, s) ||
      !Object.hasOwn(sight, s.dir) ||
      typeof s.dir !== 'string' ||
      !['patrol', 'alert', 'chase', 'search', 'return'].includes(s.state) ||
      (s.state !== 'patrol' && !this.spec.chase) ||
      !Number.isInteger(s.index) ||
      s.index < 0 ||
      s.index >= this.route.length ||
      ![s.speed, s.wait, s.grace].every((v) => Number.isFinite(v) && v >= 0) ||
      !Number.isFinite(s.walk) ||
      s.walk < -1 ||
      typeof s.running !== 'boolean' ||
      typeof s.touching !== 'boolean' ||
      (sees && !s.lastSeen) ||
      (s.lastSeen !== undefined && !valid(room, s.lastSeen))
    )
      return false
    this.a = clone(s)
    Object.assign(this.npc, position(s))
    return true
  }

  reroute() {
    this.target = undefined
    this.steps = []
  }

  retreat(cooldown = 0) {
    const a = this.a
    a.state = 'return'
    a.wait = 0
    a.speed = 0
    a.grace = cooldown
    delete a.lastSeen
    this.stop()
  }

  private stop() {
    this.a.walk = -1
    this.a.running = false
  }

  private move(nav: Navigation, goal: Point, speed: number, dt: number, running = false) {
    const a = this.a
    if (distance(a, goal) < 1e-6) {
      this.stop()
      return true
    }
    if (!this.target || distance(this.target, goal) > 1e-6) {
      this.target = position(goal)
      this.steps = nav.route(a, this.target)
    }
    if (!this.steps.length) {
      this.stop()
      return false
    }
    let budget = dt * speed
    while (budget > 0 && this.steps.length) {
      const p = this.steps[0],
        d = distance(a, p)
      if (d > 0) a.dir = facing(p.x - a.x, p.y - a.y)
      if (d <= budget) {
        a.x = p.x
        a.y = p.y
        this.steps.shift()
      } else {
        a.x += ((p.x - a.x) * budget) / d
        a.y += ((p.y - a.y) * budget) / d
      }
      budget -= d
    }
    a.walk = Math.max(0, a.walk) + dt
    a.running = running
    Object.assign(this.npc, position(a))
    return distance(a, goal) < 1e-6
  }

  private advance(dt: number, hero: Point, nav: Navigation, visible: boolean, signal: SignalSink) {
    const { spec, a } = this
    const chase = spec.chase
    a.wait = Math.max(0, a.wait - dt)
    a.grace = Math.max(0, a.grace - dt)
    if (chase && a.grace === 0) {
      if (visible) {
        a.lastSeen = position(hero)
        if (a.state === 'patrol' || a.state === 'return') {
          a.dir = facing(hero.x - a.x, hero.y - a.y)
          a.state = 'alert'
          a.wait = chase.alert ?? 0.36
          a.speed = spec.speed ?? 54
          signal('notice', this.npc)
        }
      }
      if (a.state === 'alert') {
        this.stop()
        if (a.wait > 0) return
        a.state = 'chase'
      }
      if (a.state === 'chase' || a.state === 'search') {
        if (visible) a.state = 'chase'
        else if (a.state === 'chase') {
          a.state = 'search'
          a.wait = chase.memory ?? 1.15
        }
        if (a.state === 'search' && a.wait <= 0) {
          this.retreat()
          signal('escape', this.npc)
        } else {
          a.speed = Math.min(
            chase.speed ?? 160,
            chase.acceleration ? a.speed + dt * chase.acceleration : Infinity,
          )
          this.move(nav, a.lastSeen!, a.speed, dt, true)
          return
        }
      }
    }
    if (a.wait > 0) {
      this.stop()
      return
    }
    const destination = a.state === 'return' ? this.home : this.route[a.index]
    if (this.move(nav, destination, spec.speed ?? 54, dt)) {
      a.index = a.state === 'return' ? 0 : (a.index + 1) % this.route.length
      a.wait = spec.pause ?? 0
      a.state = 'patrol'
      if (this.route.length === 1 && spec.facing) a.dir = spec.facing
    }
  }

  step(dt: number, hero: Point, nav: Navigation, room: Room, signal: SignalSink) {
    const { a, spec, npc } = this
    const { chase } = spec
    const d = distance(a, hero)
    const lost = a.state === 'chase' || a.state === 'search' || a.state === 'alert'
    const front = sight[a.dir]
    const cone =
      lost ||
      !chase?.fov ||
      front.x * (hero.x - a.x) + front.y * (hero.y - a.y) >=
        Math.cos((chase.fov * Math.PI) / 360) * d - 1e-8
    const clear = () => !room.solids?.some((r) => blocked(hero, a, r))
    const canSee = !!chase && d <= chase.radius * (lost ? 1.35 : 1) && cone && clear()
    this.advance(dt, hero, nav, canSee, signal)
    const radius = npc.touch ?? (chase ? 22 : 0)
    const touch = radius > 0 && Math.min(d, distance(a, hero)) <= radius && clear()
    const hit = touch && !a.touching && !a.grace
    a.touching = touch && a.grace === 0
    if (hit) signal('contact', npc)
    return hit
  }
}

/** @brief 一个房间内各移动对象共享导航数据，各实例持有自己的状态与路径。 */
export class Patrols {
  private readonly agents = new Map<string, Agent>()
  private nav: Navigation
  private room: Room
  constructor(room: Room) {
    this.room = room
    this.nav = new Navigation(room)
    for (const npc of room.npcs ?? []) if (npc.patrol) this.agents.set(npc.id, new Agent(npc, room))
  }

  terrain(room: Room) {
    this.room = room
    this.nav = new Navigation(room)
    for (const unit of this.agents.values()) unit.reroute()
  }

  get active() {
    return this.agents.size > 0
  }
  read(id: string): Readonly<AgentSave> | undefined {
    return this.agents.get(id)?.a
  }
  resolve(n: NPC) {
    return this.agents.get(n.id)?.npc ?? n
  }
  step(dt: number, hero: Point, npcs: readonly NPC[], signal: SignalSink) {
    for (const n of npcs) {
      const unit = this.agents.get(n.id)
      if (unit?.step(dt, hero, this.nav, this.room, signal)) return n
    }
  }
  reset() {
    for (const unit of this.agents.values()) {
      if (unit.spec.chase) unit.retreat(unit.spec.chase.grace ?? 1.5)
    }
  }
  save() {
    return [...this.agents.values()].map((unit) => clone(unit.a))
  }
  restore(agents: AgentSave[]) {
    if (!Array.isArray(agents) || agents.length !== this.agents.size) return false
    const seen = new Set<string>()
    for (const a of agents) {
      if (!a || seen.has(a.id) || !this.agents.get(a.id)?.restore(a, this.room)) return false
      seen.add(a.id)
    }
    return true
  }
}

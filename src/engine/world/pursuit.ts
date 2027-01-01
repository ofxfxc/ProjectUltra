import { readJourney, type NpcCommand, type NpcJourney } from './itinerary.ts'
import { orderAgent, segment, settle } from './journey.ts'
import type { World } from '../world.ts'
import { advanceGait, restGait, validGait } from './gait.ts'
import type { NpcOrder, NpcOutcome, steering } from './steering.ts'
import { sight, canSee } from './sight.ts'
import type { Actor, NPC, Patrol, Point, Room } from './model.ts'
import { touchesAlong, distance, facing, walkable } from './terrain.ts'
import { npcContactRadius } from './body.ts'
import { Navigation } from './navigation.ts'

/** @brief 当前动作。search 是失去视线后的搜索，return 是脱离追击后回到巡逻路线。 */
export type Behaviour = 'patrol' | 'alert' | 'chase' | 'search' | 'return'
/** @brief 发给表现层的瞬时通知，重载存档不会重放。 */
export type FieldSignal = 'notice' | 'escape' | 'contact'
/** @brief 接收警戒、脱离及接触通知，第二个参数是对应的地图 NPC 定义。 */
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
  /** @brief 仅在安排了临时路线时存在。切回原巡逻后清除。 */
  journey?: NpcJourney
}

function position(p: Point) {
  return { x: p.x, y: p.y }
}
function valid(room: Room, p: Point) {
  return !!p && Number.isFinite(p.x) && Number.isFinite(p.y) && walkable(room, p)
}
function clone(a: AgentSave) {
  return {
    ...a,
    ...(a.journey ? { journey: structuredClone(a.journey) } : {}),
    ...(a.lastSeen ? { lastSeen: position(a.lastSeen) } : {}),
  }
}
function validate(n: NPC, room: Room, s: Patrol) {
  const c = s.chase
  const positive = [s.speed, c?.radius, c?.fov, c?.acceleration, c?.speed, n.touch]
  const nonnegative = [s.pause, c?.memory, c?.alert, c?.grace]
  if (
    !valid(room, n) ||
    (c?.contact !== undefined && typeof c.contact !== 'boolean') ||
    (s.facing !== undefined && (typeof s.facing !== 'string' || !Object.hasOwn(sight, s.facing))) ||
    (s.talk !== undefined &&
      s.talk !== 'hero' &&
      s.talk !== 'keep' &&
      (typeof s.talk !== 'string' || !Object.hasOwn(sight, s.talk))) ||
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
  private sample?: (x: number, y: number, p: Point) => void
  a: AgentSave
  outcome: NpcOutcome = 'default'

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
      !validGait(s) ||
      typeof s.running !== 'boolean' ||
      typeof s.touching !== 'boolean' ||
      (sees && !s.lastSeen) ||
      (s.lastSeen !== undefined && !valid(room, s.lastSeen))
    )
      return false
    const { journey, ...base } = s
    this.a = clone(base)
    if (journey !== undefined) this.a.journey = readJourney(journey, room, s.id)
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
    restGait(this.a)
  }

  private move(nav: Navigation, goal: Point, speed: number, dt: number, running = false) {
    const a = this.a
    if (distance(a, goal) < 1e-6) {
      this.locate(goal)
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
    let budget = dt * speed,
      travel = 0
    while (budget > 0 && this.steps.length) {
      const { x, y } = a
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
      this.sample?.(x, y, a)
      travel += Math.min(d, budget)
      budget -= d
    }
    advanceGait(a, dt, travel, running)
    const arrived = distance(a, goal) < 1e-6
    if (arrived) this.locate(goal)
    else Object.assign(this.npc, position(a))
    return arrived
  }

  /** @brief 判为到达后恢复目标本身的坐标。避免落点正好在格边时被浮点累积推到相邻格。 */
  private locate(goal: Point) {
    this.npc.x = this.a.x = goal.x
    this.npc.y = this.a.y = goal.y
    if (this.steps.length) this.reroute()
  }

  /** @brief 只允许主动开启警戒的计划暂借追击。等待、暂停与单步接管不会跳过路点。 */
  intercept(hero: Point, room: Room) {
    const { chase } = this.spec,
      { state, journey, grace } = this.a
    if (!chase || grace || !journey?.plan.watch || journey.paused) return false
    return (
      state === 'alert' || state === 'chase' || state === 'search' || canSee(this.a, chase, hero, room)
    )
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
          const resume = !!a.journey
          if (resume) a.state = 'patrol'
          signal('escape', this.npc)
          if (resume) return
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

  private direct(order: NpcOrder, dt: number, nav: Navigation, room: Room): NpcOutcome {
    const goal = order.goal
    this.a.grace = Math.max(0, this.a.grace - dt)
    if (!goal) {
      this.stop()
      return 'holding'
    }
    if (!walkable(room, goal)) {
      this.stop()
      return 'blocked'
    }
    if (this.move(nav, goal, order.speed ?? this.spec.speed ?? 54, dt, order.running)) return 'arrived'
    return this.steps.length ? 'moving' : 'blocked'
  }

  step(
    dt: number,
    hero: Point,
    nav: Navigation,
    room: Room,
    signal: SignalSink,
    order?: NpcOrder | false,
  ) {
    const { a, spec, npc } = this
    const { chase } = spec
    let touch = false
    if (order === false) {
      this.stop()
      this.outcome = 'paused'
      return false
    }
    const radius = npcContactRadius(npc, order === undefined ? a.journey?.plan.contact : order.contact)
    this.sample =
      radius > 0
        ? (x, y, p) => {
            const d = npc.useOffset
            touch ||= d
              ? touchesAlong(x + d.x, y + d.y, { x: p.x + d.x, y: p.y + d.y }, hero, radius, room)
              : touchesAlong(x, y, p, hero, radius, room)
          }
        : undefined
    if (order) {
      this.outcome = this.direct(order, dt, nav, room)
      if (order.facing) a.dir = order.facing
      if (order.contact === false) {
        a.touching = false
        return false
      }
    } else {
      this.outcome = 'default'
      this.advance(dt, hero, nav, !!chase && canSee(a, chase, hero, room), signal)
    }
    this.sample?.(a.x, a.y, a)
    this.sample = undefined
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

  /** @brief 修改其他对象时保留同一房间中所有未变巡逻者的状态与导航进度。 */
  inherit(previous: Patrols, changed: string) {
    for (const [id, unit] of previous.agents)
      if (id !== changed && this.agents.has(id)) this.agents.set(id, unit)
  }

  terrain(room: Room) {
    this.room = room
    this.nav = new Navigation(room)
    for (const unit of this.agents.values()) unit.reroute()
  }

  get navigation() {
    return this.nav
  }
  get active() {
    return this.agents.size > 0
  }
  read(id: string): Readonly<AgentSave> | undefined {
    return this.agents.get(id)?.a
  }
  order(w: World, id: string, command: NpcCommand) {
    const a = this.agents.get(id)?.a
    return a ? orderAgent(w, a, command) : false
  }
  resolve(n: NPC) {
    return this.agents.get(n.id)?.npc ?? n
  }
  step(
    dt: number,
    hero: Point,
    npcs: readonly NPC[],
    signal: SignalSink,
    pilot: ReturnType<typeof steering>,
  ) {
    for (const n of npcs) {
      const unit = this.agents.get(n.id)
      if (!unit) continue
      if (!pilot.active && !unit.a.journey) {
        if (unit.step(dt, hero, this.nav, this.room, signal)) return n
        continue
      }
      const from = position(unit.a)
      const temporary = pilot.drive(n, unit.a, dt)
      if (pilot.interrupted()) return
      const owned =
        temporary === undefined && unit.a.journey && !unit.intercept(hero, this.room)
          ? segment(pilot.world, unit.a, npcs, unit.a.journey)
          : undefined
      const order = owned?.order ?? temporary
      const hit = unit.step(dt, hero, this.nav, this.room, signal, order)
      if (pilot.interrupted()) return
      if (owned) {
        settle(pilot.world, unit.a, owned, unit.outcome, dt)
        if (pilot.interrupted()) return
      }
      pilot.done(n, unit.a, dt, order, from, unit.outcome, hit)
      if (pilot.interrupted()) return
      if (hit) return n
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

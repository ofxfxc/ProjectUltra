/** @file 横版队伍。按时间差重放跳跃高度，落地时在同一段支撑面上调整间距。 */
import { advanceGait, validGait } from '../world/gait.ts'
import type { GameScope } from '../events/game-events.ts'
import type { Actor, Direction } from '../world/model.ts'
import { screen } from '../world/terrain.ts'
import type { Pull } from '../arena/model.ts'
import type { PlatformMotion } from './platform.ts'
import { platformSpan } from './terrain.ts'

/** @brief delay 为队员之间的跳跃延迟秒数，spacing 为期望站距，speed 为横向跟进速度。 */
export interface CompanionOptions {
  delay?: number
  spacing?: number
  speed?: number
  snapshot?: string | false
}

type Sample = {
  time: number
  pull: Pull
  side: number
  axis: number
  lo: number
  hi: number
  offset: number
  grounded: boolean
  dir: Direction
  running: boolean
  surface: string | null
  u: number
  v: number
}

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(x, b))
const valid = (d: Direction) => ['up', 'down', 'left', 'right'].includes(d)

/** @brief 用沿重力的碰撞范围限制同伴落脚。避开队长身后紧邻的墙壁和平台空隙。 */
function feet(m: PlatformMotion) {
  const { world: w, gravity: g } = m,
    room = w.room,
    area = room.bounds ?? screen
  const axis = g.horizontal ? 'x' : 'y',
    side = g.horizontal ? 'y' : 'x'
  const length = g.horizontal ? 'w' : 'h',
    width = g.horizontal ? 'h' : 'w'
  const leader = w.hero,
    p = leader[side],
    q = leader[axis]
  const surface = g.surfaces.find((f) => f.active && f.id === g.support)
  let lo = area[side],
    hi = lo + area[width]
  if (surface) {
    lo = Math.max(lo, surface[side] - surface.length / 2)
    hi = Math.min(hi, surface[side] + surface.length / 2)
  } else if (m.grounded && !near(q, area[axis]) && !near(q, area[axis] + area[length])) {
    const forward = g.pull === 'down' || g.pull === 'right'
    const edge = q + (forward ? 1 : -1) * (g.horizontal ? 7 : 3)
    const reach = g.horizontal ? 3 : 7
    let start = p,
      end = p
    const covers: [number, number][] = []
    for (const s of room.solids ?? []) {
      if (!near(edge, s[axis] + (forward ? 0 : s[length]))) continue
      const a = s[side],
        b = a + s[width]
      if (a <= p + reach && b >= p - reach) {
        start = Math.min(start, a)
        end = Math.max(end, b)
      } else covers.push([a, b])
    }
    covers.sort((a, b) => a[0] - b[0])
    for (const [a, b] of covers) if (a <= end && b >= end) end = b
    for (let i = covers.length - 1; i >= 0; i--) {
      const [a, b] = covers[i]
      if (b >= start && a <= start) start = a
    }
    lo = Math.max(lo, start)
    hi = Math.min(hi, end)
  }
  const limit = (value: number) =>
    platformSpan(room, leader, { ...leader, [side]: value }, g.pull, m.height).side
  return { surface, side, axis, p, q, lo: limit(Math.min(lo, p)), hi: limit(Math.max(hi, p)) } as const
}

/** @brief 可选的同伴跟随器。沿重力方向按秒重放，而非停在空中的最后一段脚印。 */
export class PlatformParty {
  readonly scope: GameScope
  readonly motor: PlatformMotion
  private readonly delay: number
  private readonly spacing: number
  private readonly speed: number
  private readonly members: Actor[]
  private readonly samples: Sample[] = []
  private direction = 0

  constructor(motor: PlatformMotion, options: CompanionOptions = {}) {
    const { delay = 0.11, spacing = 34, speed = 326 } = options
    const w = motor.world
    const members = w.followers
    if (
      ![delay, spacing, speed].every(Number.isFinite) ||
      delay < 0 ||
      spacing < 0 ||
      speed <= 0 ||
      delay * members.length > 4 ||
      motor.scope.disposed
    )
      throw RangeError('无效的队形参数，最大跟随延迟为四秒')
    this.motor = motor
    this.members = members.map((f) => ({ ...f }))
    this.delay = delay
    this.spacing = spacing
    this.speed = speed
    this.scope = motor.scope.fork()
    if (!this.members.length) return
    try {
      if (options.snapshot !== false)
        w.snapshots.bind(
          options.snapshot ?? 'companions/' + motor.id,
          {
            save: () => this.save(),
            restore: (s) => this.restore(s),
          },
          this.scope,
        )
      w.formation.patch(() => this.members, this.scope, -100)
      this.scope.on(
        'world:motion',
        ({ data }) => {
          if (data.world === w && data.dt > 0) this.update(data.dt)
        },
        { priority: 25 },
      )
    } catch (e) {
      this.scope.dispose()
      throw e
    }
  }

  /** @brief 主动恢复普通行走队列。释放 PlatformMotion 时自动调用同一清理逻辑。 */
  dispose() {
    this.scope.dispose()
  }

  private sample(): Sample {
    const { motor: m, spacing, members } = this
    const { surface, side, axis, p, q, lo, hi } = feet(m)
    const leader = m.world.hero
    const min = p - lo,
      max = hi - p,
      count = members.length
    const toward = Math.sign(m.tangent)
    if (!this.direction) this.direction = Math.sign(members[0][side] - p) || -toward || -1
    if (m.grounded) {
      const left = toward > 0
      if (toward && Math.abs(m.tangent) > 6 && (left ? min : max) >= spacing * count)
        this.direction = -toward
      const room = this.direction < 0 ? min : max,
        other = this.direction < 0 ? max : min
      if (room < spacing * count * 0.62 && other > room + spacing * 0.5) this.direction *= -1
    }
    const distance = this.direction < 0 ? min : max
    return {
      time: m.time,
      pull: m.gravity.pull,
      side: p,
      axis: q,
      lo,
      hi,
      offset: this.direction * Math.min(spacing, distance / count),
      grounded: m.grounded,
      dir: leader.dir,
      running: !!leader.running,
      surface: surface?.id ?? null,
      u: surface?.[side] ?? 0,
      v: surface?.[axis] ?? 0,
    }
  }

  private update(dt: number) {
    const { motor: m, members, samples } = this
    const old = samples.at(-1)
    if (old && old.pull !== m.gravity.pull) {
      samples.length = 0
      this.direction = 0
    }
    const sample = this.sample()
    // 极小逻辑步也只需要亚像素精度的历史，不按渲染帧数无限增长。
    if (samples.length > 1 && sample.time - samples.at(-2)!.time < 1 / 480) samples.pop()
    samples.push(sample)
    const side = m.gravity.horizontal ? 'y' : 'x',
      axis = m.gravity.horizontal ? 'x' : 'y'
    let cursor = samples.length - 1
    for (let i = 0; i < members.length; i++) {
      const goal = m.time - this.delay * (i + 1)
      while (cursor > 0 && samples[cursor].time > goal + 1e-8) cursor--
      const a = samples[cursor],
        b = samples[cursor + 1] ?? a
      if (goal < a.time - 1e-8) continue
      const t = b.time > a.time ? clamp((goal - a.time) / (b.time - a.time), 0, 1) : 0
      const actor = members[i],
        x = actor[side],
        y = actor[axis]
      const riding = a.surface && m.gravity.surfaces.find((f) => f.active && f.id === a.surface)
      const shift = riding ? riding[side] - a.u : 0
      const target = a.side + shift + a.offset * (i + 1)
      const next = x + clamp(target - x, -dt * this.speed, dt * this.speed)
      actor[side] = clamp(next, a.lo + shift, a.hi + shift)
      actor[axis] = a.axis + (riding ? riding[axis] - a.v : (b.axis - a.axis) * t)
      const moving = !near(x, actor[side]) || !near(y, actor[axis])
      actor.dir = a.dir
      advanceGait(actor, dt, moving ? Math.hypot(actor[side] - x, actor[axis] - y) : 0, a.running)
    }
    if (cursor > 0) samples.splice(0, cursor)
  }

  private save() {
    return {
      version: 1,
      direction: this.direction,
      members: this.members.map((a) => ({ ...a })),
      samples: this.samples.map((s) => ({ ...s })),
    }
  }

  private restore(data: unknown) {
    if (!data || typeof data !== 'object') return false
    const d = data as ReturnType<PlatformParty['save']>
    if (
      d.version !== 1 ||
      ![0, 1, -1].includes(d.direction) ||
      !Array.isArray(d.members) ||
      d.members.length !== this.members.length ||
      !Array.isArray(d.samples) ||
      d.samples.length > 4000
    )
      return false
    for (const a of d.members)
      if (
        !a ||
        ![a.x, a.y, a.walk].every(Number.isFinite) ||
        !validGait(a) ||
        !valid(a.dir) ||
        (a.running !== undefined && typeof a.running !== 'boolean')
      )
        return false
    let time = -1
    for (const s of d.samples) {
      if (
        !s ||
        ![s.time, s.side, s.axis, s.lo, s.hi, s.offset, s.u, s.v].every(Number.isFinite) ||
        !valid(s.dir) ||
        !valid(s.pull) ||
        s.time < 0 ||
        s.time < time ||
        s.time > this.motor.time + 1e-6 ||
        s.lo > s.hi ||
        typeof s.grounded !== 'boolean' ||
        typeof s.running !== 'boolean' ||
        (s.surface !== null && typeof s.surface !== 'string')
      )
        return false
      time = s.time
    }
    this.direction = d.direction
    this.members.splice(0, this.members.length, ...d.members.map((a) => ({ ...a })))
    this.samples.push(...d.samples.map((s) => ({ ...s })))
    return true
  }
}

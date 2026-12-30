/** @file 弹幕和地图共用的四向重力与移动平台连续判定。 */
import { synchronous } from '../events/diagnostics.ts'
import type { ArenaOptions, Box, Platform, Point, Pull } from '../arena/model.ts'

/** @brief 弹幕与地图共享的物理参数，坐标为逻辑像素。 */
export type GravityOptions = Pick<
  ArenaOptions,
  'box' | 'platforms' | 'pull' | 'jumpWindow' | 'gravity' | 'jumpSpeed' | 'shortHop'
>

/** @brief 将单向平台与宿主的实体地形合并。side 是沿平台方向的坐标，lo 和 hi 是沿重力轴的合法中心范围。 */
export interface GravityContact {
  /** @brief 本步从实体边界起跑时沿斜面行走。独立移动平台仍由轨迹接管。 */
  followBoundary?: boolean
  reach?: number
  limits?: (next: Readonly<Point>) => { side: number; lo: number; hi: number }
  jump?: (speed: number) => number | false
}

type Surface = Platform & { previous: Point; active: boolean }
const direction = { down: 'up', up: 'down', left: 'right', right: 'left' } as const
const eps = 1e-7

/** @brief 单向平台和四向跳跃的连续判定。坐标相对于提供的运动区域。 */
export class Gravity {
  private readonly platforms: readonly Platform[]
  private readonly frames: Surface[]
  private readonly accel: number
  private readonly speed: number
  private readonly grace: number
  private readonly shortHop: boolean
  private velocity = 0
  private queue = -1
  private edge = -1
  private held = false
  private rising = false
  private floor?: Surface
  private facing: Pull
  private touching = false
  jumps = 0

  constructor(options: ArenaOptions | GravityOptions) {
    this.accel = options.gravity ?? 810
    this.speed = options.jumpSpeed ?? 342
    this.grace = options.jumpWindow ?? 0
    this.shortHop = options.shortHop ?? false
    this.facing = options.pull ?? 'down'
    if (
      !Object.hasOwn(direction, this.facing) ||
      ![this.accel, this.speed, this.grace].every((n) => Number.isFinite(n) && n >= 0)
    )
      throw RangeError('无效的重力配置')
    this.platforms = (options.platforms ?? []).map((p) => ({ ...p }))
    const ids = new Set<string>()
    this.frames = this.platforms.map((p) => {
      const pull = p.pull ?? 'down'
      if (
        !p.id ||
        ids.has(p.id) ||
        !Object.hasOwn(direction, pull) ||
        ![p.x, p.y, p.length].every(Number.isFinite) ||
        p.length <= 0
      )
        throw RangeError('平台配置错误 ' + p.id)
      ids.add(p.id)
      return { ...p, pull, previous: { x: p.x, y: p.y }, active: false }
    })
    this.sample(0, options.box)
  }

  /** @brief 平台中心和本帧可见性，供渲染和调试共用。 */
  get surfaces(): readonly Readonly<Surface>[] {
    return this.frames
  }
  get pull() {
    return this.facing
  }
  /** @brief 当前落脚的平台 ID。边界或空中为 undefined。 */
  get support() {
    return this.floor?.id
  }
  /** @brief 上一物理步结束时是否踩在落脚边界或平台上。 */
  get grounded() {
    return this.touching
  }
  get horizontal() {
    return this.facing === 'left' || this.facing === 'right'
  }

  /** @brief 只记录物理状态和支撑物 ID。轨迹函数、角色位置、时钟与场地由宿主保管。 */
  save() {
    return {
      pull: this.pull,
      velocity: this.velocity,
      queue: this.queue,
      edge: this.edge,
      held: this.held,
      rising: this.rising,
      grounded: this.grounded,
      support: this.support ?? null,
      jumps: this.jumps,
    }
  }

  /** @brief 按保存时刻重新采样平台。无效数据或缺失的支撑面不会更改现有状态。 */
  restore(data: unknown, time: number, box: Box) {
    if (!data || typeof data !== 'object' || !Number.isFinite(time) || time < 0) return false
    const s = data as ReturnType<Gravity['save']>
    if (
      typeof s.pull !== 'string' ||
      !Object.hasOwn(direction, s.pull) ||
      ![s.velocity, s.queue, s.edge].every(Number.isFinite) ||
      s.queue > this.grace ||
      s.edge > this.grace ||
      ![s.held, s.rising, s.grounded].every((v) => typeof v === 'boolean') ||
      !Number.isSafeInteger(s.jumps) ||
      s.jumps < 0 ||
      Math.abs(s.velocity) > 4e5
    )
      return false
    const support = this.frames.find((p) => p.id === s.support)
    if (s.support !== null && (!support || !s.grounded || support.pull !== s.pull)) return false
    const before = this.frames.map((f) => ({
      x: f.x,
      y: f.y,
      active: f.active,
      previous: { ...f.previous },
    }))
    try {
      this.sample(time, box)
      if (support && !support.active) throw new RangeError('落脚平台未激活')
    } catch {
      this.frames.forEach((f, i) => Object.assign(f, before[i]))
      return false
    }
    this.facing = s.pull
    this.touching = s.grounded
    this.floor = support
    this.velocity = s.velocity
    this.queue = s.queue
    this.edge = s.edge
    this.held = s.held
    this.rising = s.rising
    this.jumps = s.jumps
    return true
  }

  /** @brief 离开重力形态时丢弃上一次轨迹，重新出现时不会扫过整幅画面。 */
  release() {
    for (const f of this.frames) f.active = false
    this.redirect(this.facing, 0)
  }

  /** @brief 切换受力方向时，中断旧的起跳与落脚关系。 */
  redirect(pull: Pull, impulse: number) {
    if (!Number.isFinite(impulse) || !Object.hasOwn(direction, pull))
      throw RangeError('重力方向或冲量无效')
    this.facing = pull
    this.velocity = impulse
    this.queue = this.edge = -1
    this.floor = undefined
    this.rising = this.touching = false
  }

  /** @brief 输入可以在不足一个物理步时到达，按下沿保留到下一物理步。 */
  input(held: ReadonlySet<string>, active: boolean) {
    const pressed = held.has('ok') || held.has(direction[this.facing])
    this.command(pressed, active && pressed && !this.held)
  }

  /** @brief 外部控制器可独立提供持续与新按下的跳跃键，支持短按、触控与回放。 */
  command(held: boolean, pressed: boolean) {
    if (pressed) this.queue = this.grace
    this.held = held
  }

  /** @brief 当前沿重力正向的速度。起跳时为负数。 */
  get speedAlongPull() {
    return this.velocity
  }

  private sample(time: number, box: Box) {
    for (let i = 0; i < this.frames.length; i++) {
      const p = this.platforms[i],
        f = this.frames[i]
      const delta = p.offset?.(time, box)
      if (p.offset) synchronous(delta)
      if (p.offset && !delta) {
        f.active = false
        continue
      }
      const x = p.x + (delta?.x ?? 0),
        y = p.y + (delta?.y ?? 0)
      if (!Number.isFinite(x) || !Number.isFinite(y)) throw RangeError('无效的平台轨迹 ' + p.id)
      f.previous.x = f.active ? f.x : x
      f.previous.y = f.active ? f.y : y
      f.x = x
      f.y = y
      f.active = true
    }
  }

  /** @brief 横移由宿主提供。先继承平台位移，再按相对运动找最早的落点。 */
  move(
    p: Point,
    previousSide: number,
    box: Box,
    r: number,
    dt: number,
    time: number,
    drop: boolean,
    contact?: GravityContact,
  ) {
    this.sample(time, box)
    const axis = this.horizontal ? 'x' : 'y'
    const side = this.horizontal ? 'y' : 'x'
    const sign = this.pull === 'left' || this.pull === 'up' ? -1 : 1
    const reach = contact?.reach ?? r * 0.6
    const base =
      this.floor ??
      (this.velocity >= 0
        ? this.frames.find(
            (f) =>
              f.active &&
              f.pull === this.pull &&
              Math.abs(f.previous[axis] - sign * r - p[axis]) < eps &&
              Math.abs(f.previous[side] - previousSide) <= f.length / 2 + reach,
          )
        : undefined)
    const riding =
      base?.active && base.pull === this.pull && Math.abs(base.previous[axis] - sign * r - p[axis]) < eps
    if (riding) p[side] += base[side] - base.previous[side]
    const span = contact?.limits?.(p)
    const lo = span?.lo ?? (this.horizontal ? box.left : box.top) + r
    const hi = span?.hi ?? (this.horizontal ? box.right : box.bottom) - r
    if (span) {
      if (![span.side, lo, hi].every(Number.isFinite) || lo > hi)
        throw new RangeError('重力碰撞范围无效')
      p[side] = span.side
      if (contact?.followBoundary && this.touching && !this.floor && this.velocity === 0)
        p[axis] = sign === 1 ? hi : lo
    }
    const atEdge = Math.abs(p[axis] - (sign === 1 ? hi : lo)) <= eps
    if (riding && drop && base.drop !== false) this.edge = -1
    else if (atEdge || riding) this.edge = this.grace
    const start = p[axis]
    const requested = this.edge >= -eps && this.queue >= -eps
    const power = requested ? (contact?.jump?.(this.speed) ?? this.speed) : false
    const jump = power !== false
    if (requested) this.queue = -1
    if (jump) {
      if (!Number.isFinite(power) || power < 0) throw new RangeError('起跳速度无效')
      this.velocity = -power
      this.rising = true
      this.jumps++
      this.queue = this.edge = -1
    } else {
      this.queue -= dt
      this.edge -= dt
    }
    if (this.shortHop && this.rising && !this.held)
      this.velocity = Math.max(this.velocity, -this.speed * 0.42)
    const carry = riding && !jump ? base[axis] - base.previous[axis] : 0
    p[axis] += carry + sign * dt * (this.velocity + (this.accel * dt) / 2)
    this.velocity += this.accel * dt
    if (this.velocity >= 0) this.rising = false
    this.floor = undefined
    let earliest = Infinity
    for (const f of this.frames) {
      if (!f.active || f.pull !== this.pull || (drop && f.drop !== false)) continue
      const gap = sign * (f.previous[axis] - start) - r
      const over = sign * (p[axis] - f[axis]) + r
      if (gap < -eps || over < -eps) continue
      const ratio = gap + over > eps ? Math.max(0, gap) / (gap + over) : 0
      if (ratio >= earliest) continue
      const lateral = (previousSide - f.previous[side]) * (1 - ratio) + (p[side] - f[side]) * ratio
      if (Math.abs(lateral) > f.length / 2 + reach || Math.abs(p[side] - f[side]) > f.length / 2 + reach)
        continue
      const surface = f[axis] - sign * r
      if (surface < lo || surface > hi) continue
      earliest = ratio
      this.floor = f
    }
    if (this.floor) p[axis] = this.floor[axis] - sign * r
    this.touching = !!this.floor || (sign === 1 ? p[axis] >= hi : p[axis] <= lo)
    if (this.floor || p[axis] >= hi || p[axis] <= lo) this.velocity = 0
    if (span) p[axis] = Math.min(hi, Math.max(lo, p[axis]))
  }
}

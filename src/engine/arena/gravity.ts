import type { ArenaOptions, Box, Platform, Point, Pull } from './model.ts'

type Surface = Platform & { previous: Point; active: boolean }
const direction = { down: 'up', up: 'down', left: 'right', right: 'left' } as const
const eps = 1e-7

/** @brief 单向平台和四向跳跃的连续判定。所有计算在战斗框局部坐标中完成。 */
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

  constructor(options: ArenaOptions) {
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
    if (active && pressed && !this.held) this.queue = this.grace
    this.held = pressed
  }

  private sample(time: number, box: Box) {
    for (let i = 0; i < this.frames.length; i++) {
      const p = this.platforms[i],
        f = this.frames[i]
      const delta = p.offset?.(time, box)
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

  /** @brief 横移已经由 Soul 完成。先继承平台位移，再按相对运动找最早的落点。 */
  move(p: Point, previousSide: number, box: Box, r: number, dt: number, time: number, drop: boolean) {
    this.sample(time, box)
    const axis = this.horizontal ? 'x' : 'y'
    const side = this.horizontal ? 'y' : 'x'
    const sign = this.pull === 'left' || this.pull === 'up' ? -1 : 1
    const lo = (this.horizontal ? box.left : box.top) + r
    const hi = (this.horizontal ? box.right : box.bottom) - r
    const atEdge = Math.abs(p[axis] - (sign === 1 ? hi : lo)) <= eps
    const base =
      this.floor ??
      (this.velocity >= 0
        ? this.frames.find(
            (f) =>
              f.active &&
              f.pull === this.pull &&
              Math.abs(f.previous[axis] - sign * r - p[axis]) < eps &&
              Math.abs(f.previous[side] - previousSide) <= f.length / 2 + r * 0.6,
          )
        : undefined)
    const riding =
      base?.active && base.pull === this.pull && Math.abs(base.previous[axis] - sign * r - p[axis]) < eps
    if (riding && drop && base.drop !== false) this.edge = -1
    else if (atEdge || riding) this.edge = this.grace
    if (riding) p[side] += base[side] - base.previous[side]
    const start = p[axis]
    const jump = this.edge >= -eps && this.queue >= -eps
    if (jump) {
      this.velocity = -this.speed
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
      if (
        Math.abs(lateral) > f.length / 2 + r * 0.6 ||
        Math.abs(p[side] - f[side]) > f.length / 2 + r * 0.6
      )
        continue
      const surface = f[axis] - sign * r
      if (surface < lo || surface > hi) continue
      earliest = ratio
      this.floor = f
    }
    if (this.floor) p[axis] = this.floor[axis] - sign * r
    this.touching = !!this.floor || (sign === 1 ? p[axis] >= hi : p[axis] <= lo)
    if (this.floor || p[axis] >= hi || p[axis] <= lo) this.velocity = 0
  }
}

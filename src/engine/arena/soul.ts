import type { ArenaOptions, Box, Point, Pull, SoulMode } from './model.ts'
import { clamp } from './geometry.ts'
import { Powers } from './powers.ts'
import { Gravity, type GravityContact } from '../physics/gravity.ts'
import { Rails } from './rail.ts'

/** @brief 灵魂运动控制器。输入边沿在短于一个物理步的帧之间仍会保留。 */
export class Soul {
  x: number
  y: number
  readonly radius: number
  readonly speed: number
  readonly powers: Powers
  readonly rails: Rails
  private active: SoulMode = 'free'
  readonly gravity: Gravity
  private elapsed = 0

  /** @brief 本轮实际起跳次数，改变重力方向不计入。 */
  get jumps() {
    return this.gravity.jumps
  }

  /** @brief 默认从战斗框中心出发，重力模式从对应的落脚边出发。 */
  constructor(options: ArenaOptions, radius: number) {
    this.radius = radius
    this.speed = options.speed ?? 159
    this.gravity = new Gravity(options)
    this.rails = new Rails(options.rails, options.lanes)
    this.powers = new Powers(options.guardSides, options.dashControl, options.bounce)
    const { left, right, top, bottom } = options.box
    this.x = (left + right) * 0.5
    this.y = (top + bottom) * 0.5
    if (!Number.isFinite(this.speed) || this.speed < 0) throw RangeError('灵魂运动参数无效')
    this.change(options.mode ?? 'free', options.box)
    if (this.active === 'gravity') {
      if (this.pull === 'down') this.y = bottom - radius
      if (this.pull === 'up') this.y = top + radius
      if (this.pull === 'left') this.x = left + radius
      if (this.pull === 'right') this.x = right - radius
    }
    if (options.start) {
      if (!Number.isFinite(options.start.x) || !Number.isFinite(options.start.y))
        throw RangeError('起点无效')
      if (this.active !== 'guard' && this.active !== 'rail')
        Object.assign(this, { x: options.start.x, y: options.start.y })
    }
    this.confine(options.box)
  }

  get mode() {
    return this.active
  }
  get pull() {
    return this.gravity.pull
  }

  /** @brief 切换模式并清空旧技能状态。新模式保留坐标，固定形态会对齐各自的轨道。 */
  change(mode: SoulMode, box: Box) {
    if (!['free', 'gravity', 'guard', 'dash', 'shot', 'rail', 'light'].includes(mode))
      throw RangeError('未知灵魂形态')
    this.active = mode
    this.powers.reset()
    if (mode === 'gravity') this.gravity.redirect(this.pull, 0)
    else this.gravity.release()
    if (mode === 'guard') {
      this.x = (box.left + box.right) / 2
      this.y = (box.top + box.bottom) / 2
    }
    if (mode === 'dash') this.x = box.left + (box.right - box.left) * 0.22
    if (mode === 'rail') this.rails.enter(this, box, this.radius)
    this.confine(box)
  }

  /** @brief 重定向重力并赋予冲量，正值朝向新的落脚边。 */
  redirect(pull: Pull, impulse = 0) {
    this.gravity.redirect(pull, impulse)
  }

  /** @brief 接收宿主当前的物理按键。 */
  sample(held: ReadonlySet<string>) {
    this.gravity.input(held, this.active === 'gravity')
    this.powers.sample(held.has('ok'))
  }

  /** @brief 将灵魂中心限制在当前战斗框中，保留半径和局部坐标系。 */
  confine({ left, right, top, bottom }: Box) {
    this.x = clamp(this.x, left + this.radius, right - this.radius)
    this.y = clamp(this.y, top + this.radius, bottom - this.radius)
  }

  /** @brief 按屏幕方向移动。重力、轨道、冲刺模式的方向锁定至局部坐标轴。 */
  move(
    box: Box & { rotation: number },
    dt: number,
    held: ReadonlySet<string>,
    target?: Point,
    contact?: GravityContact,
  ) {
    this.elapsed += dt
    this.confine(box)
    const speed = this.speed * dt * (held.has('back') ? 0.5 : 1)
    let dx = target ? target.x - this.x : Number(held.has('right')) - Number(held.has('left'))
    let dy = target ? target.y - this.y : Number(held.has('down')) - Number(held.has('up'))
    const mode = this.mode
    if (!target && box.rotation && mode !== 'gravity' && mode !== 'rail' && mode !== 'dash') {
      const c = Math.cos(box.rotation),
        s = Math.sin(box.rotation),
        v = dx
      dx = dx * c + dy * s
      dy = dy * c - v * s
    }
    this.powers.step(mode, this, box, dt, dx, dy)
    const previousSide = this.gravity.horizontal ? this.y : this.x
    if (mode === 'gravity') {
      if (this.gravity.horizontal) dx = 0
      else dy = 0
    }
    if (mode === 'dash') dx = 0
    if (mode === 'rail') this.rails.step(this, box, this.radius, dx, dy, speed, target)
    else if (mode !== 'guard') {
      const length = Math.hypot(dx, dy)
      const factor = length ? Math.min(speed / length, target ? 1 : Infinity) : 0
      this.x += dx * factor
      this.y += dy * factor
    }
    if (mode === 'gravity')
      this.gravity.move(
        this,
        previousSide,
        box,
        this.radius,
        dt,
        this.elapsed,
        held.has(this.pull),
        contact,
      )
    this.confine(box)
  }
}

import type { ArenaOptions, Box, Point } from './model.ts'
import { clamp } from './geometry.ts'

/** @brief 灵魂运动控制器。输入边沿在短于一个物理步的帧之间仍会保留。 */
export class Soul {
  x: number
  y: number
  readonly radius: number
  readonly speed: number
  readonly mode: 'free' | 'gravity'
  jumps = 0
  private velocity = 0
  private jumpHeld = false
  private jumpQueued = false
  private readonly gravity: number
  private readonly jumpSpeed: number

  /** @brief 默认从战斗框中心出发，重力模式从底边出发。 */
  constructor(options: ArenaOptions, radius: number) {
    this.radius = radius
    this.mode = options.mode ?? 'free'
    this.speed = options.speed ?? 159
    this.gravity = options.gravity ?? 810
    this.jumpSpeed = options.jumpSpeed ?? 342
    const { left, right, top, bottom } = options.box
    this.x = options.start?.x ?? (left + right) / 2
    this.y = options.start?.y ?? (this.mode === 'gravity' ? bottom - radius : (top + bottom) / 2)
    if (
      !Number.isFinite(this.x) ||
      !Number.isFinite(this.y) ||
      ![this.speed, this.gravity, this.jumpSpeed].every((n) => Number.isFinite(n) && n >= 0)
    )
      throw RangeError('灵魂运动参数无效')
    this.confine(options.box)
  }

  /** @brief 接收宿主当前的物理按键。 */
  sample(held: ReadonlySet<string>) {
    const jump = held.has('ok') || held.has('up')
    if (jump && !this.jumpHeld) this.jumpQueued = true
    this.jumpHeld = jump
  }

  private confine({ left, right, top, bottom }: Box) {
    this.x = clamp(this.x, left + this.radius, right - this.radius)
    this.y = clamp(this.y, top + this.radius, bottom - this.radius)
  }

  /** @brief 按屏幕方向移动，跳跃方向与局部坐标轴一致。 */
  move(box: Box & { rotation: number }, dt: number, held: ReadonlySet<string>, target?: Point) {
    this.confine(box)
    const step = this.speed * dt * (held.has('back') ? 0.5 : 1)
    let dx = target ? target.x - this.x : Number(held.has('right')) - Number(held.has('left'))
    let dy = target ? target.y - this.y : Number(held.has('down')) - Number(held.has('up'))
    if (!target && box.rotation && this.mode === 'free') {
      const c = Math.cos(box.rotation),
        s = Math.sin(box.rotation),
        v = dx
      dx = dx * c + dy * s
      dy = dy * c - v * s
    }
    if (this.mode === 'gravity') {
      dy = 0
      const floor = box.bottom - this.radius
      if (this.y === floor && this.jumpQueued) {
        this.velocity = -this.jumpSpeed
        this.jumps++
      }
      this.y += dt * (this.velocity + (this.gravity * dt) / 2)
      this.velocity =
        this.y >= floor || this.y <= box.top + this.radius ? 0 : this.velocity + this.gravity * dt
    }
    this.jumpQueued = false
    const length = Math.hypot(dx, dy)
    const factor = length ? Math.min(step / length, target ? 1 : Infinity) : 0
    this.x += dx * factor
    this.y += dy * factor
    this.confine(box)
  }
}

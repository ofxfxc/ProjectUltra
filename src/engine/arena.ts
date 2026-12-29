/** @file 独立的弹幕模拟。坐标向右、向下递增，距离单位为逻辑像素，时间单位为秒。 */

/** @brief 灵魂中心、弹心或指针目标的绝对坐标。 */
export type Point = { x: number; y: number }

/** @brief 战斗框的四条内边界。 */
export type Box = Readonly<{ left: number; right: number; top: number; bottom: number }>

/** @brief 发射参数。dx、dy 是初速度，ax、ay 是加速度。kind 由宿主解释。 */
export type Shot = Point & {
  dx: number
  dy: number
  ax?: number
  ay?: number
  radius?: number
  damage?: number
  kind?: string
}

/** @brief 活动弹体。age 为飞行秒数，grazed 标记是否已触发过擦弹奖励。 */
export type Bullet = Required<Shot> & { age: number; grazed: boolean }

/**
 * @brief 每个物理步开始时执行，可调用 arena.emit 或改变已有弹体的速度。
 * @param arena 本轮战斗框，首步的 time 为 0。每轮用独立闭包保存发射计数。
 * @param dt 此步时长，通常为 1/120 秒，末步可能更短。
 */
export type Pattern = (arena: Arena, dt: number) => void

/** @brief 单轮配置。速度以像素每秒计，重力以像素每二次方秒计。 */
export interface ArenaOptions {
  box: Box
  duration: number
  pattern?: Pattern
  /** @brief 自由移动或沿地面移动并跳跃。 */
  mode?: 'free' | 'gravity'
  /** @brief 默认从框中心出发，重力模式默认从底边出发。 */
  start?: Point
  speed?: number
  /** @brief 灵魂碰撞圆半径，默认 4。 */
  radius?: number
  /** @brief 受击后无敌的秒数，默认 1。 */
  invincibility?: number
  /** @brief 两碰撞圆边缘之间可触发擦弹的最大间距，默认 10。 */
  grazeRadius?: number
  /** @brief 每颗子弹至多提供一次的 TP 数量，默认 2。 */
  grazeTP?: number
  gravity?: number
  jumpSpeed?: number
}

const hz = 120
const eps = 1e-10
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

/** @brief 求相对运动线段到原点的最近距离平方，避免高速弹穿过灵魂。 */
function closestSquared(x: number, y: number, endX: number, endY: number) {
  const u = endX - x,
    v = endY - y
  const length2 = u * u + v * v
  const t = length2 ? clamp(-(x * u + y * v) / length2, 0, 1) : 0
  return (x + u * t) ** 2 + (y + v * t) ** 2
}

/** @brief 在固定时间步内模拟单轮弹幕。宿主管理生命值、资源上限和视听反馈。 */
export class Arena {
  readonly box: Box
  readonly duration: number
  readonly radius: number
  readonly mode: 'free' | 'gravity'
  /** @brief 当前仍在飞行的弹体。通过 emit 创建新弹体。 */
  readonly bullets: Bullet[] = []
  /** @brief 灵魂中心的横坐标。 */
  x: number
  /** @brief 灵魂中心的纵坐标。 */
  y: number
  /** @brief 本轮累计获得的擦弹 TP，不设上限。 */
  tp = 0
  /** @brief 发射与起跳次数。宿主可对比前后值来触发一次声音。 */
  emitted = 0
  jumps = 0

  private readonly config: Readonly<
    Required<Omit<ArenaOptions, 'box' | 'duration' | 'radius' | 'start' | 'mode' | 'pattern'>>
  >
  private readonly pattern?: Pattern
  private ticks = 0
  private pending = 0
  private immuneUntil = 0
  private velocityY = 0
  private jumpHeld = false
  private jumpQueued = false

  /**
   * @brief 创建一轮弹幕，随后可直接发射或在首个物理步由脚本发射。
   * @param options 战斗框、时限、运动参数与弹幕脚本。
   * @throws RangeError 输入非有限、时限非正、参数为负数或边界无法容纳灵魂。
   */
  constructor(options: ArenaOptions) {
    const {
      box,
      duration,
      mode = 'free',
      radius = 4,
      start,
      pattern,
      speed = 159,
      gravity = 810,
      jumpSpeed = 342,
      invincibility = 1,
      grazeRadius = 10,
      grazeTP = 2,
    } = options
    this.box = { ...box }
    this.duration = duration
    this.mode = mode
    this.radius = radius
    this.pattern = pattern
    this.config = { speed, gravity, jumpSpeed, invincibility, grazeRadius, grazeTP }
    const { left, right, top, bottom } = box
    if (
      ![left, right, top, bottom, start?.x ?? 0, start?.y ?? 0, duration].every(Number.isFinite) ||
      !Number.isSafeInteger(grazeTP) ||
      duration <= 0 ||
      ![radius, ...Object.values(this.config)].every((n) => Number.isFinite(n) && n >= 0) ||
      right - left < 2 * radius ||
      bottom - top < 2 * radius
    ) {
      throw new RangeError('弹幕参数或战斗框范围无效')
    }
    this.x = clamp(start?.x ?? (left + right) / 2, left + radius, right - radius)
    this.y = clamp(
      start?.y ?? (mode === 'gravity' ? bottom : (top + bottom) / 2),
      top + radius,
      bottom - radius,
    )
  }

  /** @brief 已完成的模拟秒数。 */
  get time() {
    return Math.min(this.duration, this.ticks / hz)
  }

  /** @brief 本轮剩余时间的比例，降到 0 表示结束。 */
  get remaining() {
    return 1 - this.time / this.duration
  }

  /** @brief 剩余无敌秒数。 */
  get shield() {
    return Math.max(0, this.immuneUntil - this.time)
  }

  /**
   * @brief 按给定初始状态创建弹体，默认半径 5、伤害 1、加速度 0。
   * @param shot 弹体参数。位置使用与战斗框相同的绝对坐标。
   * @return 可由脚本继续操作的活动弹体。
   */
  emit(shot: Shot): Bullet {
    const { x, y, dx, dy, ax = 0, ay = 0, radius = 5, damage = 1, kind = 'normal' } = shot
    if (
      ![x, y, dx, dy, ax, ay, radius, damage].every(Number.isFinite) ||
      radius < 0 ||
      !Number.isSafeInteger(damage) ||
      damage < 0
    ) {
      throw new RangeError('弹体参数无效')
    }
    const bullet = { x, y, dx, dy, ax, ay, radius, damage, kind, age: 0, grazed: false }
    this.emitted++
    this.bullets.push(bullet)
    return bullet
  }

  private move(dt: number, held: ReadonlySet<string>, target?: Point) {
    const { left, top, right, bottom } = this.box
    const { speed, jumpSpeed, gravity } = this.config
    const floor = bottom - this.radius
    const ceiling = top + this.radius
    const step = speed * dt * (held.has('back') ? 0.5 : 1)
    const dx = target ? target.x - this.x : Number(held.has('right')) - Number(held.has('left'))
    const dy =
      this.mode === 'gravity'
        ? 0
        : target
          ? target.y - this.y
          : Number(held.has('down')) - Number(held.has('up'))
    const length = Math.hypot(dx, dy)
    const factor = length ? Math.min(step / length, target ? 1 : Infinity) : 0
    this.x = clamp(this.x + dx * factor, left + this.radius, right - this.radius)
    if (this.mode === 'gravity') {
      if (this.y === floor && this.jumpQueued) {
        this.velocityY = -jumpSpeed
        this.jumps++
      }
      this.jumpQueued = false
      this.y = clamp(this.y + dt * (this.velocityY + (gravity * dt) / 2), ceiling, floor)
      this.velocityY = this.y === floor || this.y === ceiling ? 0 : this.velocityY + gravity * dt
    } else {
      this.y = clamp(this.y + dy * factor, ceiling, floor)
    }
  }

  private advance(dt: number, oldX: number, oldY: number) {
    const { left, top, right, bottom } = this.box
    const { invincibility, grazeRadius, grazeTP } = this.config
    let count = 0,
      damage = 0
    for (const b of this.bullets) {
      const x = b.x - oldX,
        y = b.y - oldY
      b.x += dt * (b.dx + (b.ax * dt) / 2)
      b.y += dt * (b.dy + (b.ay * dt) / 2)
      b.dx += b.ax * dt
      b.dy += b.ay * dt
      b.age += dt
      const d2 = closestSquared(x, y, b.x - this.x, b.y - this.y)
      const contact = this.radius + b.radius
      if (d2 <= contact ** 2) {
        if (this.shield <= eps) {
          damage += b.damage
          this.immuneUntil = this.time + invincibility
        }
        continue
      }
      if (!b.grazed && d2 <= (contact + grazeRadius) ** 2) {
        this.tp += grazeTP
        b.grazed = true
      }
      // 允许从框外向内发射，完全离开且继续向外运动时才回收。
      if (
        (b.x + b.radius < left && b.dx <= 0 && b.ax <= 0) ||
        (b.x - b.radius > right && b.dx >= 0 && b.ax >= 0) ||
        (b.y + b.radius < top && b.dy <= 0 && b.ay <= 0) ||
        (b.y - b.radius > bottom && b.dy >= 0 && b.ay >= 0)
      )
        continue
      this.bullets[count++] = b
    }
    this.bullets.length = count
    return damage
  }

  /**
   * @brief 推进模拟。自由模式按方向移动，重力模式按 up 或 ok 起跳，按住 back 减速。
   * @param dt 宿主本帧经过的秒数。小于物理步的余量保留至下次更新。
   * @param held 当前按住的动作集合。
   * @param target 可选指针目标，优先于方向键，重力模式仅控制水平位置。
   * @return 本次更新新增的伤害和 TP。本轮结束后继续调用不会改变状态。
   */
  update(dt: number, held: ReadonlySet<string>, target?: Point): { damage: number; tp: number } {
    if (!Number.isFinite(dt) || dt < 0 || (target && ![target.x, target.y].every(Number.isFinite))) {
      throw new RangeError('时间增量或指针目标无效')
    }
    if (!this.remaining) return { damage: 0, tp: 0 }
    const jump = held.has('ok') || held.has('up')
    if (jump && !this.jumpHeld) this.jumpQueued = true
    this.jumpHeld = jump
    const before = this.tp
    let damage = 0
    this.pending += dt
    while (this.time < this.duration) {
      const step = Math.min(1 / hz, this.duration - this.time)
      if (this.pending + eps < step) break
      this.pending -= step
      this.pattern?.(this, step)
      const { x, y } = this
      this.move(step, held, target)
      damage += this.advance(step, x, y)
      this.ticks++
    }
    return { damage, tp: this.tp - before }
  }
}

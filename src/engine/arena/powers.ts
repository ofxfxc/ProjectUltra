import { Bounce, type BounceRules } from './bounce.ts'
import type { Box, Point, SoulMode } from './model.ts'
import { clamp } from './geometry.ts'

/** @brief 射击模式发出的友方弹。记录上一步的位置以进行连续碰撞。 */
export interface Round extends Point {
  previousX: number
  power: number
  radius: number
  spent: boolean
}

/** @brief 管理主动技能的充能、按键时机和冷却。切换形态时丢弃旧形态的积蓄。 */
export class Powers {
  /** @brief 踏板连跳的高度、惯性和落地窗口。 */
  readonly bounce: Bounce
  readonly hasPads: boolean
  readonly rounds: Round[] = []
  readonly sides: 4 | 8
  /** @brief 盾牌指向的弧度。 */
  guard = 0
  /** @brief 本次换向后经过的秒数。 */
  heldFor = Infinity
  /** @brief 冲刺、射击和发光的次数。 */
  activations = 0
  cooldown = 0
  charge = 0
  light = 0
  readonly dashControl: 'repeat' | 'release'
  private dashSpan = 0.185
  private range = 0.31
  private burstSpeed = 2.6
  private timer = 0
  private held = false
  private pressed = false
  private released = false
  private aimed = false
  private winding = false
  private coasting = false

  /** @brief 盾牌可选四向或八向。 */
  constructor(sides: 4 | 8 = 4, control: 'repeat' | 'release' = 'repeat', spring?: BounceRules) {
    this.hasPads = !!spring
    this.bounce = new Bounce(spring)
    if (control !== 'repeat' && control !== 'release') throw RangeError('无效的冲刺控制方式')
    this.dashControl = control
    if (sides !== 4 && sides !== 8) throw RangeError('格挡方向数无效')
    this.sides = sides
  }

  /** @brief 当前是否处于突进的有效时间窗内。 */
  get dashing() {
    return this.timer > 0
  }

  /** @brief 冲刺还剩多少动量。蓄力模式在刚出手时弹反得到更多 TP。 */
  get momentum() {
    return this.timer / this.dashSpan
  }

  /** @brief 本次技能的冷却进度。 */
  get recovery() {
    return 1 - this.cooldown / (this.dashControl === 'release' ? this.dashSpan + 0.16 : 0.48)
  }

  /** @brief 清空瞬态，避免上一形态的子弹或输入误触发下一形态。 */
  reset() {
    this.timer = this.cooldown = this.charge = this.light = 0
    this.winding = false
    this.guard = 0
    this.heldFor = Infinity
    this.rounds.length = 0
    this.bounce.reset()
    this.coasting = false
    this.aimed = this.pressed = this.released = false
  }

  /** @brief 宿主采样，即使更新耗时小于物理步也保留短按。 */
  sample(confirm: boolean) {
    if (confirm && !this.held) this.pressed = true
    if (!confirm && this.held) this.released = true
    this.held = confirm
  }

  private fire(actor: Point, power: number) {
    this.rounds.push({
      x: actor.x + 9,
      y: actor.y,
      previousX: actor.x + 9,
      power,
      radius: power > 1 ? 9 : 3,
      spent: false,
    })
    this.activations++
  }

  private aim(dx: number, dy: number, dt: number) {
    const sector = (Math.PI * 2) / this.sides
    const angle = Math.round(Math.atan2(dy, dx) / sector) * sector
    this.heldFor += dt
    if (dx || dy) {
      if (!this.aimed || Math.cos(this.guard - angle) < 0.99999) this.heldFor = 0
      this.guard = angle
    }
    this.aimed = !!(dx || dy)
  }

  /** @brief 冲刺或连跳落地时触发踏板，清空本次冲刺的冷却和蓄力。 */
  launch(center?: number) {
    if (!(this.dashing || this.bounce.landing) || !this.bounce.launch(center)) return false
    this.winding = false
    this.coasting = true
    this.timer = this.cooldown = this.charge = 0
    return true
  }

  private dash(actor: Point, box: Box, dt: number) {
    if (this.bounce.step(actor, box, dt)) return
    this.timer = Math.max(0, this.timer - dt)
    const release = this.dashControl === 'release'
    if (release && this.pressed) this.winding = true
    if (this.winding && this.held) this.charge = Math.min(1, this.charge + dt / 0.52)
    const launch = release ? this.released && this.winding : this.pressed || this.held
    if (launch && this.cooldown <= 1e-9) {
      this.coasting = false
      const amount = Math.max(0, (this.charge - 0.18) / 0.82)
      this.timer = this.dashSpan = release ? 0.147 + 0.196 * amount : 0.185
      this.range = release ? 0.245 + 0.245 * amount : 0.31
      this.burstSpeed = release ? 2.6 + 1.35 * amount : 2.6
      this.cooldown = release ? this.dashSpan + 0.16 : 0.48
      this.activations++
    }
    if (this.released) {
      this.charge = 0
      this.winding = false
    }
    const width = box.right - box.left
    const anchor = box.left + width * 0.22
    if (this.dashing)
      actor.x = Math.min(anchor + width * this.range, actor.x + dt * width * this.burstSpeed)
    else {
      const rest = anchor - this.charge * width * 0.105
      // 连跳落地后缓慢恢复基准，防止自动回位追上已经跃过的低障碍。
      const step = dt * width * (this.coasting ? 0.42 : 1.6)
      actor.x += clamp(rest - actor.x, -step, step)
      if (actor.x === rest) this.coasting = false
    }
  }

  /** @brief 推进射击、照明、格挡与冲刺。橙色形态的横向基准随框宽动态调整。 */
  step(mode: SoulMode, actor: Point, box: Box, dt: number, dx: number, dy: number) {
    this.cooldown = Math.max(0, this.cooldown - dt)
    if (mode === 'shot') {
      if (this.pressed && this.cooldown <= 1e-9) {
        this.fire(actor, 1)
        this.cooldown = 0.12
      }
      if (this.held) this.charge = Math.min(1, this.charge + dt / 0.65)
      if (this.released) {
        if (this.charge >= 0.9999) this.fire(actor, 4)
        this.charge = 0
      }
      let n = 0
      for (const round of this.rounds) {
        if (round.spent || round.x - round.radius > box.right) continue
        round.previousX = round.x
        round.x += dt * (round.power > 1 ? 430 : 340)
        this.rounds[n++] = round
      }
      this.rounds.length = n
    } else if (mode === 'guard') {
      this.aim(dx, dy, dt)
      actor.x = (box.left + box.right) / 2
      actor.y = (box.top + box.bottom) / 2
    } else if (mode === 'dash') {
      this.dash(actor, box, dt)
    } else if (mode === 'light') {
      if (this.pressed) this.activations++
      this.light = clamp(this.light + dt * (this.held ? 250 : -360), 0, 56)
    }
    this.pressed = this.released = false
  }
}

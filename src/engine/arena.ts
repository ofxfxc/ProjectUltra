/** @file 弹幕场调度器。世界、战斗状态、图像和音频均由宿主处理。 */
import { Exclusive } from './events/exclusive.ts'
import { advanceTime, EventBus, EventScope, type GameScope, type GameBus } from './events/index.ts'
import { controllers } from './arena/motion.ts'
export type { ArenaInput, SoulMotion } from './arena/motion.ts'
import { synchronous } from './events/diagnostics.ts'
import type { Volley } from './arena/events.ts'
export type { Volley, ProjectileEvent, Removal, ArenaEvents } from './arena/events.ts'
import type {
  Emitter,
  Contact,
  ArenaOptions,
  Box,
  Pattern,
  Point,
  Shot,
  SoulMode,
} from './arena/model.ts'
import type { Outline } from './arena/outline.ts'
export { regularOutline, type Outline } from './arena/outline.ts'
import { Soul } from './arena/soul.ts'
import { Board, type BoardPose } from './arena/board.ts'
import { Field } from './arena/projectile.ts'
import { Graze } from './arena/graze.ts'

export * from './arena/model.ts'
export { Board, type BoardPose } from './arena/board.ts'
export { Bounce, type BounceRules } from './arena/bounce.ts'
export { Gravity, type GravityOptions, type GravityContact } from './physics/gravity.ts'
export { Soul } from './arena/soul.ts'
export { Powers, type Round } from './arena/powers.ts'
export { Rails } from './arena/rail.ts'
export { combineGraze, type GrazeBonus } from './arena/bonuses.ts'
export { Graze } from './arena/graze.ts'

const hz = 120
const eps = 1e-10

/** @brief 固定时间步的单轮模拟。重复运行同一脚本可使用同一个 seed。 */
export class Arena {
  private readonly stepping = new Exclusive()
  /** @brief 变换按键和屏幕指针，先于内置技能的按键边沿检测。 */
  readonly controls: ReturnType<typeof controllers>['controls']
  /** @brief 在内置运动后、连续碰撞前，按物理步变换局部位置。可支持传送带、风场与自定义控制器。 */
  readonly motion: ReturnType<typeof controllers>['motion']
  readonly board: Board
  readonly soul: Soul
  readonly graze: Graze
  readonly duration: number
  readonly radius: number
  private readonly field: Field
  private readonly volleys = new Map<number, Volley>()
  /** @brief 指定攻击者最近一次发射动作。以模拟时间计时，不受绘制帧率影响。 */
  volley(source: number): Readonly<Volley> | undefined {
    return this.volleys.get(source)
  }
  private pattern?: Pattern
  readonly scope: GameScope
  readonly events: GameBus
  private readonly local: boolean
  private readonly strict: boolean
  private state: number
  private ticks = 0
  private pending = 0
  private finished = false
  private elapsed = 0
  private patternTime?: number

  /** @brief 创建一轮弹幕，可直接发射或在首个物理步由脚本发射。 */
  constructor(options: ArenaOptions, parent?: GameScope) {
    this.local = !parent
    this.strict = options.faults ? options.faults === 'strict' : !parent
    this.events = parent?.events ?? new EventBus()
    this.duration = options.duration
    this.radius = options.radius ?? 4
    this.pattern = options.pattern
    this.state = options.seed ?? 1
    if (
      !Number.isFinite(this.duration) ||
      this.duration <= 0 ||
      !Number.isFinite(this.radius) ||
      this.radius < 0 ||
      !Number.isSafeInteger(this.state)
    )
      throw RangeError('弹幕参数无效')
    for (const rule of [options.controls, options.motion])
      if (rule !== undefined && typeof rule !== 'function') throw TypeError('控制规则必须是函数')
    this.board = new Board(options.box, this.radius, options.rotation, options.outline)
    this.soul = new Soul(options, this.radius)
    if (this.board.outline) this.board.confine(this.soul)
    this.field = new Field(options.capacity ?? 16384, options.invincibility ?? 1)
    this.graze = new Graze(options)
    this.scope = parent ? parent.fork() : new EventScope(this.events, 'arena')
    const rules = controllers(this.scope)
    this.controls = rules.controls
    this.motion = rules.motion
    if (options.controls) this.controls.patch(options.controls)
    if (options.motion) this.motion.patch(options.motion)
    if (parent && !this.scope.disposed) {
      this.scope.own(() => {
        this.events.emit('arena:dispose', { arena: this }, this)
      })
      this.events.emit('arena:create', { arena: this }, this)
    }
  }

  /** @brief 未旋转的局部边界。 */
  get box(): Box {
    return this.board.current
  }
  /** @brief 当前灵魂模式。 */
  get mode() {
    return this.soul.mode
  }
  /** @brief 仍在活动的弹体，按发射顺序排列。 */
  get bullets() {
    return this.field.bullets
  }
  /** @brief 最近一次 update 产生的事件，下次更新前有效。 */
  get contacts() {
    return this.field.contacts
  }
  /** @brief 最近 24 次接触，供多步追帧后绘制余辉。声音只消费 contacts。 */
  get recent(): readonly Readonly<Contact>[] {
    return this.field.recent
  }
  /** @brief 主角中心相对战场的逻辑位置。 */
  get x() {
    return this.soul.x
  }
  set x(value: number) {
    this.soul.x = value
  }
  get y() {
    return this.soul.y
  }
  set y(value: number) {
    this.soul.y = value
  }
  get jumps() {
    return this.soul.jumps
  }
  get tp() {
    return this.graze.tp
  }
  get emitted() {
    return this.field.emitted
  }
  /** @brief 已实际经过的秒数，不含擦弹缩短的时间。 */
  get time() {
    return this.patternTime ?? this.elapsed
  }
  /** @brief 多敌人错开发射时，返回未扣除该层延迟的物理场总时间。 */
  get globalTime() {
    return this.elapsed
  }
  /** @brief 剩余时间比例。擦弹会提前结束波次，不会跳过中间的物理步骤。 */
  get remaining() {
    return this.finished ? 0 : Math.max(0, 1 - (this.elapsed + this.graze.saved) / this.duration)
  }
  /** @brief 剩余无敌秒数。 */
  get shield() {
    return this.field.shield(this.elapsed)
  }

  /** @brief 获取本轮独立的伪随机数，范围为 [0, 1)。 */
  random() {
    return (this.state = (Math.imul(this.state, 1664525) + 1013904223) >>> 0) / 4294967296
  }

  /** @brief 波次中途改变灵魂能力。请求被拦截时返回 false。切换到重力后可用 soul.redirect 重新指定落脚边。 */
  setMode(mode: SoulMode) {
    if (this.scope.disposed) return false
    if (this.events.wants('arena:mode')) {
      const e = this.events.emit('arena:mode', { arena: this, previous: this.mode, mode }, this)
      if (e.cancelled || this.scope.disposed) return false
      mode = e.data.mode
    }
    this.soul.change(mode, this.box)
    if (this.board.outline) this.board.confine(this.soul)
    return true
  }

  /** @brief 改变框的绝对位置、形状或旋转角，返回是否已接受。 */
  reshape(pose: Partial<BoardPose>, seconds = 0) {
    if (this.scope.disposed) return false
    if (this.events.wants('arena:reshape')) {
      const e = this.events.emit('arena:reshape', { arena: this, pose: { ...pose }, seconds }, this)
      if (e.cancelled || this.scope.disposed) return false
      pose = e.data.pose
      seconds = e.data.seconds
    }
    this.board.reshape(pose, seconds)
    if (!seconds && this.board.outline) this.board.confine(this.soul)
    return true
  }

  /** @brief 发起可拦截的轮廓渐变。顶点在单位矩形内，清空轮廓时恢复默认战斗框。返回是否已接受。 */
  morph(outline?: Outline, seconds = 0) {
    if (this.scope.disposed) return false
    if (this.events.wants('arena:morph')) {
      const e = this.events.emit('arena:morph', { arena: this, outline, seconds }, this)
      if (e.cancelled || this.scope.disposed) return false
      outline = e.data.outline
      seconds = e.data.seconds
    }
    this.board.morph(outline, seconds)
    if (!this.board.morphing) {
      this.board.confine(this.soul)
      this.morphed()
    }
    return true
  }

  private morphed() {
    if (this.events.wants('arena:morphed'))
      this.events.emit('arena:morphed', { arena: this, outline: this.board.outline }, this)
  }

  /** @brief 按给定初始状态创建弹体，默认半径 5、伤害 1。 */
  emit(shot: Shot) {
    if (this.events.wants('bullet:before')) {
      const e = this.events.emit(
        'bullet:before',
        { arena: this, shot: { ...shot } },
        shot.source ?? this.source,
      )
      if (e.cancelled) return this.field.emit(shot, true)
      shot = e.data.shot
    }
    const bullet = this.field.emit(shot)
    if (bullet.source !== undefined && bullet.rule !== 'decoration') {
      const source = bullet.source
      const previous = this.volleys.get(source)
      if (previous && this.elapsed - previous.start < 0.15 - 1e-9) previous.count++
      else {
        const volley = {
          source,
          start: this.elapsed,
          index: previous ? previous.index + 1 : 0,
          count: 1,
          first: bullet.kind,
        }
        this.volleys.set(source, volley)
        if (this.events.wants('arena:volley'))
          this.field.within(bullet, () =>
            this.events.emit('arena:volley', { arena: this, bullet, volley: { ...volley } }, source),
          )
      }
    }
    if (this.events.wants('bullet:spawn'))
      this.field.within(bullet, () => this.events.emit('bullet:spawn', { arena: this, bullet }, bullet))
    return bullet
  }

  /** @internal 严格校验时抛出，运行中按弹体或攻击来源隔离。 */
  fault(site: string, error: unknown, source?: number) {
    if (this.strict) throw error
    this.events.diagnostics.fault(
      'arena',
      site,
      error,
      source === undefined ? this.scope.owner : 'enemy/' + source,
      this.events.current,
    )
  }

  /** @brief 当前发射作用域的敌人索引，脚本独立运行时可以为空。 */
  get source() {
    return this.field.source
  }

  /** @brief 在本次同步发射内指定来源与默认目标，支持嵌套并在异常时还原。 */
  within(emitter: Emitter, run: () => void, localTime = this.patternTime) {
    const previous = this.patternTime
    this.patternTime = localTime
    try {
      this.field.within(emitter, run)
    } finally {
      this.patternTime = previous
    }
  }

  /** @brief 当前物理步结束后立即退出波次。可由剧情或全部目标被破坏等事件触发。 */
  finish() {
    this.finished = true
  }

  /**
   * @brief 推进模拟，保留不足一个物理步的余量，按事件顺序处理命中。
   * @param dt 宿主本帧经过的秒数。
   * @param held 当前按住的动作集合。
   * @param target 可选的屏幕指针目标。
   * @return 本次更新新增的总伤害和 TP。逐次命中、回血和擦弹请读取 contacts。
   */
  update(dt: number, held: ReadonlySet<string>, target?: Point): { damage: number; tp: number } {
    if (this.scope.disposed) return { damage: 0, tp: 0 }
    return this.stepping.run(this.events, 'Arena.update', { damage: 0, tp: 0 }, () =>
      this.tick(dt, held, target),
    )
  }

  private tick(dt: number, held: ReadonlySet<string>, target?: Point): { damage: number; tp: number } {
    if (!Number.isFinite(dt) || dt < 0 || (target && ![target.x, target.y].every(Number.isFinite)))
      throw RangeError('时间增量或指针目标无效')
    this.contacts.length = 0
    if (!this.remaining) return { damage: 0, tp: 0 }
    if (this.controls.size) {
      const input = this.controls.sample({ held, target }, this)
      held = input.held
      target = input.target
    }
    this.soul.sample(held)
    const before = this.tp
    let damage = 0
    this.pending += dt
    while (!this.finished) {
      const left = this.duration - this.elapsed - this.graze.saved
      const step = Math.min(1 / hz, left)
      if (step <= eps) {
        this.finished = true
        break
      }
      if (this.pending + eps < step) break
      this.pending -= step
      if (this.local) advanceTime(this.events, step, 'arena')
      if (this.events.wants('arena:step'))
        this.events.emit('arena:step', { arena: this, dt: step, held }, this)
      if (this.pattern) {
        try {
          synchronous(this.pattern(this, step))
        } catch (error) {
          this.fault('pattern', error, this.source)
          this.pattern = undefined
        }
      }
      const morphing = this.board.morphing
      this.board.update(step)
      const { x, y } = this.soul
      const local = target && this.board.local(target)
      this.soul.move(
        this.board.current,
        step,
        held,
        local,
        this.board.contact(this.soul.gravity.horizontal),
      )
      if (this.motion.size) {
        const destination = this.motion.sample(
          { x: this.x, y: this.y },
          { arena: this, dt: step, box: this.board.current, from: { x, y }, held, target: local },
        )
        this.soul.x = destination.x
        this.soul.y = destination.y
        this.soul.confine(this.board.current)
      }
      if (this.board.outline) this.board.confine(this.soul)
      if (morphing && !this.board.morphing) this.morphed()
      damage += this.field.advance(this, step, x, y)
      this.ticks++
      this.elapsed = Math.min(this.duration - this.graze.saved, this.ticks / hz)
      if (this.duration - this.graze.saved - this.elapsed <= eps) this.finished = true
    }
    return { damage, tp: this.tp - before }
  }
}

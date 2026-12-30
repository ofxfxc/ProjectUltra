/** @file 在任意房间内接管队伍的横版运动。渲染器、相机、背包与剧情无需更换。 */
import type { World } from '../world.ts'
import type { Drive } from '../world/drive.ts'
import type { GameScope } from '../events/game-events.ts'
import type { Lifetime } from '../events/lifetime.ts'
import { Pipeline } from '../events/pipeline.ts'
import type { Box, Pull } from '../arena/model.ts'
import { screen } from '../world/terrain.ts'
import { Gravity, type GravityOptions } from './gravity.ts'
import { platformSpan } from './terrain.ts'

/** @brief 坐标和高度为像素，速度与加速度以秒计。默认按重力反方向或 jump 起跳，按重力方向下穿。 */
export interface PlatformOptions extends Omit<GravityOptions, 'box'> {
  id?: string
  /** @brief 默认随房间保存。可指定跨版本稳定的组件名，false 禁止保存此控制器。 */
  snapshot?: string | false
  height?: number
  speed?: number
  runSpeed?: number
  acceleration?: number
  brake?: number
}

/** @brief tangent 为沿地面的目标速度。jump 是按下沿，held 决定是否保持长跳。 */
export interface PlatformControl {
  tangent: number
  jump: boolean
  held: boolean
  drop: boolean
}

/** @brief 起跳前可改变正向的力度或取消本次跳跃。 */
export interface PlatformJump {
  controller: PlatformMotion
  speed: number
}

/** @brief 脚底接触的边沿。surface 省略代表实体地形或房间边界。 */
export interface PlatformContact {
  controller: PlatformMotion
  kind: 'land' | 'leave'
  surface?: string
}

const opposite = { up: 'down', down: 'up', left: 'right', right: 'left' } as const
const check = (c: PlatformControl) => {
  if (!c || !Number.isFinite(c.tangent) || [c.jump, c.held, c.drop].some((x) => typeof x !== 'boolean'))
    throw new TypeError('无效的横版控制')
}

function bounds(world: World): Box {
  const r = world.room.bounds ?? screen
  return { left: r.x, top: r.y, right: r.x + r.w, bottom: r.y + r.h }
}

/** @brief 可在事件内动态安装，释放或离开房间时自动恢复原先的行走逻辑。 */
export class PlatformMotion {
  readonly world: World
  readonly scope: GameScope
  readonly id: string
  readonly controls: Pipeline<PlatformControl, Drive>
  readonly gravity: Gravity
  private readonly config: Required<
    Pick<PlatformOptions, 'height' | 'speed' | 'runSpeed' | 'acceleration' | 'brake'>
  >
  private clock = 0
  private lateral = 0
  private facing: Pull
  private onFloor = false
  private floor?: string
  private expected?: number

  constructor(world: World, options: PlatformOptions = {}, owner?: Lifetime) {
    this.id = options.id ?? world.room.id
    this.world = world
    const { height = 34, speed = 158, runSpeed = 238, acceleration = 1300, brake = 1900 } = options
    this.config = { height, speed, runSpeed, acceleration, brake }
    if (
      !this.id ||
      height <= 0 ||
      !Object.values(this.config).every((n) => Number.isFinite(n) && n >= 0)
    )
      throw new RangeError('无效的横版移动配置')
    this.gravity = new Gravity({ jumpWindow: 0.09, shortHop: true, ...options, box: bounds(world) })
    this.facing = world.hero.dir
    this.scope = world.scene.fork(...(owner ? [owner] : []))
    this.controls = new Pipeline(this.scope, 'platform.controls', check)
    if (options.snapshot !== false) {
      try {
        world.snapshots.bind(
          options.snapshot ?? 'platform/' + this.id,
          { save: () => this.save(), restore: (s) => this.restore(s) },
          this.scope,
        )
      } catch (error) {
        this.scope.dispose()
        throw error
      }
    }
    this.scope.on('world:drive', (event) => {
      if (!event.cancelled && event.data.world === world) this.step(event.data)
    })
    this.scope.on(
      'world:motion',
      ({ data }) => {
        if (data.world !== world || this.expected === undefined) return
        const actual = this.gravity.horizontal ? data.dy : data.dx
        if (Math.abs(actual - this.expected) > 1e-5) this.lateral = 0
        this.expected = undefined
        this.contacts()
      },
      { priority: 50 },
    )
  }

  private save() {
    return {
      version: 1,
      time: this.time,
      tangent: this.tangent,
      facing: this.facing,
      gravity: this.gravity.save(),
    }
  }

  private restore(raw: unknown) {
    if (!raw || typeof raw !== 'object') return false
    const d = raw as ReturnType<PlatformMotion['save']>
    if (
      d.version !== 1 ||
      !Number.isFinite(d.tangent) ||
      Math.abs(d.tangent) > 4e5 ||
      !['up', 'down', 'left', 'right'].includes(d.facing) ||
      !this.gravity.restore(d.gravity, d.time, bounds(this.world))
    )
      return false
    this.clock = d.time
    this.lateral = d.tangent
    this.facing = d.facing
    this.floor = this.support
    this.onFloor = this.grounded
    return true
  }

  /** @brief 地图移动模拟秒。暂停、对话和离开地图后的战斗不推进这个时钟。 */
  get time() {
    return this.clock
  }
  /** @brief 角色沿重力轴的身体高度。 */
  get height() {
    return this.config.height
  }
  get tangent() {
    return this.lateral
  }
  get grounded() {
    return this.gravity.grounded
  }
  get support() {
    return this.gravity.support
  }

  /** @brief 改变重力或施加弹射。impulse 为沿新重力方向的有符号速度。 */
  redirect(pull: Pull, impulse = 0) {
    this.gravity.redirect(pull, impulse)
    this.lateral = 0
  }

  /** @brief 立即交还输入。重复释放无效。 */
  dispose() {
    this.scope.dispose()
  }

  private step(input: Drive) {
    const { dt, held, pressed } = input
    const { gravity: g, config: cfg, world: w } = this
    const horizontal = g.horizontal
    const side = horizontal ? 'y' : 'x'
    const minus = horizontal ? 'up' : 'left',
      plus = horizontal ? 'down' : 'right'
    const up = opposite[g.pull]
    const running = held.has('back')
    const c = this.controls.sample(
      {
        tangent:
          (Number(held.has(plus)) - Number(held.has(minus))) * (running ? cfg.runSpeed : cfg.speed),
        jump: pressed.has(up) || pressed.has('jump'),
        held: held.has(up) || held.has('jump'),
        drop: held.has(g.pull),
      },
      input,
    )
    g.command(c.held, c.jump)
    input.motion = { vx: 0, vy: 0 }
    if (dt <= 0 || this.scope.disposed) return
    this.clock += dt
    // 达到目标速度的那一步拆成匀加速和匀速两段，避免不同刷新率改变走过的距离。
    const start = this.lateral
    const rate = c.tangent ? cfg.acceleration : cfg.brake
    const change = rate * dt
    const ramp = rate ? Math.min(dt, Math.abs(c.tangent - start) / rate) : 0
    this.lateral += Math.max(-change, Math.min(change, c.tangent - start))
    if (c.tangent) this.facing = c.tangent < 0 ? minus : plus
    const origin = w.hero
    const p = { x: origin.x, y: origin.y }
    p[side] += this.lateral * dt + ((start - this.lateral) * ramp) / 2
    const radius = horizontal ? 7 : 3
    g.move(p, origin[side], bounds(w), radius, dt, this.clock, c.drop, {
      reach: horizontal ? 3 : 7,
      limits: (end) => {
        const span = platformSpan(w.room, origin, end, g.pull, cfg.height, w.npcs)
        if (Math.abs(end[side] - span.side) > 1e-7) this.lateral = 0
        return span
      },
      jump: (speed) =>
        this.scope.request('platform:jump', { controller: this, speed }, (v) => v.speed, this.id) ??
        false,
    })
    if (this.scope.disposed) return
    this.expected = p[side] - origin[side]
    input.motion = { vx: (p.x - origin.x) / dt, vy: (p.y - origin.y) / dt, facing: this.facing, running }
  }

  private contacts() {
    const { grounded, support } = this
    const leaving = this.onFloor && (!grounded || this.floor !== support)
    const landing = grounded && (!this.onFloor || this.floor !== support)
    const previous = this.floor
    this.onFloor = grounded
    this.floor = support
    if (leaving)
      this.scope.emit(
        'platform:contact',
        { controller: this, kind: 'leave', surface: previous },
        previous ?? this.id,
      )
    if (landing && !this.scope.disposed)
      this.scope.emit(
        'platform:contact',
        { controller: this, kind: 'land', surface: support },
        support ?? this.id,
      )
  }
}

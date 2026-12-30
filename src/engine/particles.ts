/** @file 无渲染依赖的粒子场。与游戏判定共享时钟，使用独立的确定性随机流。 */
import type { Point } from './arena.ts'
import type { GameScope, SimulationPhase } from './events/game-events.ts'
import { Dice } from './events/dice.ts'
import { synchronous } from './events/diagnostics.ts'

/** @brief 位置、初始速度和恒定加速度均为逻辑像素制。data 可以是任意临时对象，不写入存档。 */
export interface ParticleSeed<T = unknown> extends Point {
  lifetime: number
  kind?: string
  dx?: number
  dy?: number
  ax?: number
  ay?: number
  angle?: number
  spin?: number
  size?: number
  color?: string
  alpha?: number
  data?: T
}

/** @brief 粒子实例，id 单调增长。回调可置 alive 为 false 以提前销毁。 */
export interface Particle<T = unknown> extends Required<Omit<ParticleSeed<T>, 'data'>> {
  readonly id: number
  readonly group: string
  age: number
  alive: boolean
  data?: T
}

/** @brief 粒子作用域内的可选逻辑。active 按场景选择暂停，update 在本步积分前运行。 */
export interface ParticleOptions<T = unknown> {
  name?: string
  capacity?: number
  seed?: number
  active?: (phase: SimulationPhase) => boolean
  update?: (particle: Particle<T>, dt: number, system: Particles<T>) => void
}

/** @brief before 可取消，tick 在有直接监听时才采样。整场卸载不会逐个发送结束事件。 */
export interface ParticleEvents {
  /** @brief 生成粒子之前。可改种子参数或取消发射。 */
  'particle:before': { group: string; seed: ParticleSeed }
  /** @brief 粒子已进入对象池。 */
  'particle:born': { particle: Particle }
  /** @brief 当前粒子执行自定义更新和运动之前。 */
  'particle:tick': { particle: Particle; dt: number }
  /** @brief 粒子寿命结束、被移除或发生异常。 */
  'particle:end': { particle: Particle; reason: 'expired' | 'removed' | 'fault' }
}

function valid(p: Particle) {
  return (
    p.lifetime > 0 &&
    p.age >= 0 &&
    p.size >= 0 &&
    [p.x, p.y, p.dx, p.dy, p.ax, p.ay, p.angle, p.spin, p.age, p.size, p.lifetime, p.alpha].every(
      Number.isFinite,
    )
  )
}

/** @brief 绑定地图、战斗或插件寿命的粒子场。子粒子从下一步开始模拟，超出预算时丢弃新粒子。 */
export class Particles<T = unknown> {
  readonly name: string
  readonly scope: GameScope
  readonly capacity: number
  readonly dice: Dice
  private readonly options: ParticleOptions<T>
  private readonly pool: Particle<T>[] = []
  private next = 0
  private stepping = false
  private retiring = false
  private busy = 0
  dropped = 0

  constructor(scope: GameScope, options: ParticleOptions<T> = {}) {
    this.capacity = options.capacity ?? 1024
    if (!Number.isSafeInteger(this.capacity) || this.capacity < 1) throw new RangeError('粒子预算无效')
    this.name = options.name ?? scope.owner
    this.dice = new Dice(options.seed)
    this.scope = scope.fork()
    this.options = options
    this.scope.own(() => {
      this.pool.length = 0
    })
    this.scope.on('game:restore', () => {
      this.pool.length = 0
      this.dice.state = options.seed ?? 1
      this.dropped = 0
      if (this.retiring) this.dispose()
    })
    this.scope.on('simulation:step', ({ data }) => {
      if (!this.pool.length) return
      if (!options.active || options.active(data.phase)) this.step(data.dt)
    })
  }

  /** @brief 按创建顺序稳定遍历。列表在模拟期间原地压缩，请勿储存数组下标。 */
  get items(): readonly Particle<T>[] {
    return this.pool
  }

  private full() {
    return this.pool.length >= this.capacity || this.busy >= 32
  }

  /** @brief 被拦截、预算已满或粒子场停止时返回 undefined。 */
  emit(seed: ParticleSeed<T>): Particle<T> | undefined {
    if (this.scope.disposed || this.retiring) return
    if (this.full()) {
      this.dropped++
      return
    }
    this.busy++
    try {
      const events = this.scope.events
      if (events.wants('particle:before')) {
        const e = events.emit('particle:before', { group: this.name, seed: { ...seed } }, this.name)
        if (e.cancelled || this.scope.disposed || this.retiring) return
        seed = e.data.seed as ParticleSeed<T>
        if (this.pool.length >= this.capacity) {
          this.dropped++
          return
        }
      }
      const {
        x,
        y,
        dx = 0,
        dy = 0,
        ax = 0,
        ay = 0,
        angle = 0,
        spin = 0,
        size = 2,
        color = '#fff',
        alpha = 1,
        lifetime,
        kind = 'point',
        data,
      } = seed
      const p = {
        x,
        y,
        dx,
        dy,
        ax,
        ay,
        angle,
        spin,
        size,
        color,
        alpha,
        lifetime,
        kind,
        data,
        id: ++this.next,
        group: this.name,
        age: 0,
        alive: true,
      }
      if (!valid(p)) throw new RangeError('粒子参数无效 ' + this.name)
      this.pool.push(p)
      if (events.wants('particle:born')) events.emit('particle:born', { particle: p }, p)
      return p
    } finally {
      this.busy--
    }
  }

  /** @brief 按数量发射，使用该系统独享的随机源。返回实际生成数。 */
  burst(count: number, make: (index: number, dice: Dice) => ParticleSeed<T>) {
    if (!Number.isSafeInteger(count) || count < 0) throw new RangeError('粒子数无效')
    let n = 0
    for (let i = 0; i < count && !this.scope.disposed && !this.retiring; i++) {
      if (this.full()) {
        this.dropped += count - i
        break
      }
      if (this.emit(make(i, this.dice))) n++
    }
    return n
  }

  /** @brief 停止接收新粒子，等已有粒子播放完毕后自动释放。 */
  drain() {
    this.retiring = true
    if (!this.pool.length) this.dispose()
  }

  /** @brief 立即停止并释放与场景的关联。 */
  dispose() {
    this.scope.dispose()
  }

  private step(dt: number) {
    if (this.stepping || !dt) return
    this.stepping = true
    const { events } = this.scope
    const tick = events.listening('particle:tick')
    const n = this.pool.length
    let next = 0
    try {
      for (let i = 0; i < n && !this.scope.disposed; i++) {
        const p = this.pool[i]
        let failed = false
        if (p.alive)
          try {
            const step = Math.max(0, Math.min(dt, p.lifetime - p.age))
            if (tick) events.emit('particle:tick', { particle: p, dt: step }, p)
            if (p.alive && this.options.update) synchronous(this.options.update(p, step, this))
            if (!valid(p)) throw new RangeError('更新产生无效的粒子参数')
            if (p.alive) {
              p.x += step * (p.dx + 0.5 * p.ax * step)
              p.y += step * (p.dy + 0.5 * p.ay * step)
              p.dx += p.ax * step
              p.dy += p.ay * step
              p.angle += p.spin * step
              p.age += step
            }
          } catch (error) {
            failed = true
            events.diagnostics.fault('particle', this.name, error, this.scope.owner, events.current)
          }
        if (this.scope.disposed) return
        if (!failed && p.alive && p.age + 1e-9 < p.lifetime) this.pool[next++] = p
        else {
          const reason = failed ? 'fault' : p.alive ? 'expired' : 'removed'
          p.alive = false
          if (events.wants('particle:end')) events.emit('particle:end', { particle: p, reason }, p)
        }
      }
      if (this.scope.disposed) return
      for (let i = n; i < this.pool.length; i++) this.pool[next++] = this.pool[i]
      this.pool.length = next
      if (!next && this.retiring) this.dispose()
    } finally {
      this.stepping = false
    }
  }
}

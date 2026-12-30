/** @file 房间、战斗或活动可各自挂接一套环境粒子。无需引用剧本、编辑器和播放器实例。 */
import { Particles, type GameScope } from '../../engine/index.ts'
import { drawParticles } from '../../player/effects/particles.ts'
import type { Ink } from '../../player/paint.ts'
import {
  weatherState,
  clearWeather,
  type Weather,
  type WeatherOptions,
  type WeatherChange,
} from './model.ts'
import { drift, seedFor, population, rate, type Drift } from './seeds.ts'
import { paintMote } from './paint.ts'

export {
  weatherState,
  clearWeather,
  phenomena,
  weatherRanges,
  type Weather,
  type WeatherChange,
  type WeatherOptions,
  type Phenomenon,
} from './model.ts'
export type { Drift } from './seeds.ts'

type Transition = { start: Readonly<Weather>; age: number; duration: number }
const mix = (a: number, b: number, t: number) => a + (b - a) * t
function color(a: string, b: string, t: number) {
  let out = '#'
  for (let i = 1; i < 7; i += 2)
    out += Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t))
      .toString(16)
      .padStart(2, '0')
  return out
}
function size(v: number) {
  if (!Number.isInteger(v) || v < 1 || v > 16384) throw new RangeError('weather.viewport')
  return v
}

/** @brief 隔离的天气实例。使用独立的粒子池、时钟与随机流，离场自动结束所有监听。 */
export class WeatherField {
  readonly scope: GameScope
  readonly id: string
  readonly width: number
  readonly height: number
  private readonly options: WeatherOptions
  private field: Particles<Drift>
  private rest = 0
  private phase?: Transition
  private current = clearWeather
  private destination = clearWeather
  private busy = false
  constructor(parent: GameScope, options: WeatherOptions = {}) {
    this.width = size(options.width ?? 768)
    this.height = size(options.height ?? 432)
    this.options = { ...options }
    this.id = options.id ?? 'weather'
    this.scope = parent.fork()
    try {
      this.field = this.pool()
      this.scope.on('game:restore', () => this.reset(), { priority: -500 })
      this.scope.on(
        'simulation:step',
        ({ data }) => {
          if (!this.options.active || this.options.active(data.phase)) this.step(data.dt)
        },
        { priority: -100 },
      )
    } catch (error) {
      this.scope.dispose()
      throw error
    }
  }
  /** @brief 当前环境和正在过渡到的目标。读取不会触发粒子。 */
  get state() {
    return this.current
  }
  get target() {
    return this.destination
  }
  get particles() {
    return this.field
  }
  private pool() {
    return new Particles<Drift>(this.scope, {
      name: this.id,
      capacity: this.options.capacity ?? 256,
      seed: this.options.seed ?? 7,
      active: this.options.active,
      update: (p, dt, particles) => drift(p, dt, particles, this.current.wind, this.width),
    })
  }

  /** @brief 通过 user:weather:before 修改或取消。通过后才发出 user:weather:change。 */
  change(next: Partial<Weather>, seconds = 0.6) {
    if (this.busy || this.scope.disposed) return false
    this.busy = true
    try {
      const data: WeatherChange = {
        previous: this.current,
        next: { ...weatherState(next, seconds) },
        seconds,
      }
      const request = this.scope.emit('user:weather:before', data, this.id)
      if (request.cancelled || this.scope.disposed) return false
      const target = weatherState(data.next, data.seconds)
      this.destination = target
      if (data.seconds > 0) this.phase = { start: this.current, age: 0, duration: data.seconds }
      else this.reset()
      if (this.scope.disposed) return false
      this.scope.emit(
        'user:weather:change',
        { previous: data.previous, next: target, seconds: data.seconds },
        this.id,
      )
      return true
    } finally {
      this.busy = false
    }
  }
  private reset() {
    this.phase = undefined
    this.rest = 0
    this.current = this.destination
    this.field.dispose()
    this.field = this.pool()
    this.emit(Math.round(population(this.current.kind, this.current.density)), true)
  }
  private emit(n: number, prime = false) {
    const field = this.field
    const { kind, wind } = this.current
    for (let i = 0; i < n && !field.scope.disposed; i++) {
      const { seed, age } = seedFor(kind, wind, this.width, this.height, field.dice, prime)
      const p = field.emit(seed)
      if (prime && p && p.age === 0) p.age = Math.min(age, p.lifetime)
    }
  }
  private step(dt: number) {
    const motion = this.phase
    if (motion) {
      motion.age += dt
      const a = motion.start,
        b = this.destination
      const t = Math.min(1, motion.age / motion.duration)
      if (t >= 1 - 1e-9) {
        this.phase = undefined
        this.current = b
      } else {
        this.current = Object.freeze({
          kind: b.kind,
          density: mix(a.kind === b.kind ? a.density : 0, b.density, t),
          wind: mix(a.wind, b.wind, t),
          tint: color(a.tint, b.tint, t),
          wash: mix(a.wash, b.wash, t),
        })
      }
    }
    const v = this.current
    this.rest += dt * rate(v.kind, v.density, this.height)
    const count = Math.floor(this.rest)
    this.rest -= count
    if (count > 0) this.emit(Math.min(count, this.field.capacity))
  }
  /** @brief 在场景后、提示和对白前调用。旧粒子自然退场，独立插件还可覆盖 layers.particle。 */
  draw(c: Ink) {
    if (this.scope.disposed) return
    const { wash, tint } = this.current
    if (wash > 0) {
      c.save()
      c.fillStyle = tint
      c.globalAlpha *= wash / 100
      c.fillRect(0, 0, this.width, this.height)
      c.restore()
    }
    if (this.field.items.length) drawParticles(c, this.field, paintMote)
  }
  /** @brief 也可以手动停止。对同一实例重复调用安全。 */
  dispose() {
    this.scope.dispose()
  }
}

/** @file 每种天气有独立的粒子速度和景深。密度变化不会改变剧情与敌人使用的随机序列。 */
import type { Dice, ParticleSeed, Particle, Particles } from '../../engine/index.ts'
import type { Phenomenon } from './model.ts'

/** @brief 瞬时运动的参数只存在于粒子场。远处的粒子更窄、更慢。 */
export interface Drift {
  distance: number
  origin: number
  swing: number
  splash?: boolean
}
const profile: Record<
  Phenomenon,
  [count: number, speed: number, size: number, color: string, sway: number]
> = {
  clear: [0, 0, 0, '#ffffff', 0],
  rain: [147, 505, 11, '#b6eafa', 0],
  snow: [96, 52, 3, '#e6faff', 27],
  bubbles: [46, -52, 5, '#85e8ff', 17],
  petals: [58, 78, 5, '#ff9cbc', 45],
  embers: [82, -86, 3, '#ffaf4c', 24],
  fireflies: [40, -19, 4, '#fff687', 20],
}
export const population = (kind: Phenomenon, density: number) => (profile[kind][0] * density) / 100

/** @brief 正常发射从视口边缘开始。预置时直接分布在场景里，避免进门后等一整屏才下雨。 */
export function seedFor(
  kind: Phenomenon,
  wind: number,
  width: number,
  height: number,
  rng: Dice,
  prime: boolean,
) {
  const [, speed, radius, color, sway] = profile[kind]
  const depth = 0.5 + 0.68 * rng.roll()
  const dy = speed * depth
  const rain = kind === 'rain',
    glow = kind === 'fireflies'
  const splash = rain && rng.chance(0.52)
  const ground = splash ? height * (0.63 + 0.36 * rng.roll()) : height + 16
  const life = glow ? 4 + rng.roll() * 2 : (ground + 16) / Math.abs(dy || 1)
  let x = rng.roll() * width
  const y = glow ? rng.roll() * height : dy < 0 ? height + 16 : -16
  const age = prime ? rng.roll() * life : 0
  const dx = wind * depth
  if (!prime && dx !== 0 && rng.chance(Math.min(0.45, (Math.abs(dx) * life) / (2 * width))))
    x = dx < 0 ? width + 4 : -4
  const seed: ParticleSeed<Drift> = {
    x,
    y: y + age * dy,
    dy,
    dx,
    kind,
    size: Math.max(1, Math.round(radius * depth)),
    color,
    alpha: (rain ? 0.65 : 0.85) * Math.min(depth, 1),
    lifetime: life,
    data: { distance: depth, origin: rng.roll() * 6.283, swing: sway, splash },
  }
  return { seed, age }
}

/** @brief 风在颗粒生命周期中持续生效。落到近景的雨滴只在最后一个逻辑步产生一次水花。 */
export function drift(
  p: Particle<Drift>,
  dt: number,
  field: Particles<Drift>,
  wind: number,
  width: number,
) {
  const d = p.data
  if (!d) return
  const target = wind * d.distance + d.swing * Math.sin(d.origin + p.age * 2.35)
  p.dx += (target - p.dx) * Math.min(1, dt * 5)
  if (p.x < -12) p.x += width + 24
  if (p.x > width + 12) p.x -= width + 24
  if (d.splash && p.age + dt + 1e-9 >= p.lifetime)
    field.emit({
      x: p.x + p.dx * dt,
      y: p.y + p.dy * dt,
      kind: 'splash',
      size: Math.max(3, p.size * 0.55),
      color: p.color,
      lifetime: 0.21,
      alpha: p.alpha,
    })
}

export function rate(kind: Phenomenon, density: number, height: number) {
  const count = population(kind, density)
  if (kind === 'fireflies') return count / 5
  return (count * Math.abs(profile[kind][1]) * 0.775) / (height + 32)
}

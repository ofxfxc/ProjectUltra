/** @file 从一枚上升的纸火种，到分层展开的两瓣烟火。每粒火星保有自己的迟延、亮色、阻力和重力。 */
import {
  type Pixel,
  random,
  disc,
  sheet,
  peach,
  red,
  gold,
  butter,
  light,
  white,
  pink,
  lilac,
  sky,
  mint,
  jade,
  ice,
  rose,
} from './ink.ts'

const warm = [red, pink, peach, gold, butter, light, white]
const cool = [lilac, jade, sky, mint, ice, rose, white]

function bloom(p: Pixel, time: number, color: string[], count: number, expanse: number, jitter: number) {
  const rnd = random(7315 + count)
  const head = (t: number, x: number, y: number, delay: number) => {
    const f = 1 - Math.exp(-0.22 * (t - delay))
    return [Math.round(65 + x * f), Math.round(56 + y * f + 0.09 * t * t)]
  }
  for (let i = 0; i < count; i++) {
    const angle = ((i + jitter * rnd()) * Math.PI * 2) / count
    const speed = expanse * (0.85 + rnd() * 0.15)
    const delay = rnd() * 1.3
    const cx = Math.cos(angle) * speed
    const cy = Math.sin(angle) * speed
    const t = time - delay
    const ttl = 10 + Math.floor(rnd() * 6)
    const flicker = (i + time) % 4
    if (t <= 0 || t > ttl) continue
    const [u, v] = head(time, cx, cy, delay)
    const k = t < 5 ? 5 : Math.max(0, Math.round((ttl - t) * 0.6))
    if (t < 10) {
      const [l, h] = head(time - 0.9, cx, cy, delay)
      p.line(l, h, u, v, color[Math.max(0, k - 3)])
      if (t > 2 && t < 8) {
        const [x, y] = head(time - 1.7, cx, cy, delay)
        p.rect(x, y, 1, 1, color[Math.max(0, k - 4)])
      }
    }
    if (t < ttl - 2 && flicker === 0) p.star(u, v, t < 6 ? 2 : 1, color[k])
    else if (t < ttl - 1 || flicker < 2) p.rect(u, v, 1, 1, color[k])
  }
}

function burst(p: Pixel, k: number, a: string[], b: string[]) {
  if (k < 5) {
    const l = 58 + Math.round((4 - k) ** 1.58 * 6)
    for (let i = 0; i < 13 && l + i < 130; i++) {
      p.rect(65, l + i, 1, 1, a[5 - Math.floor(i * 0.4)])
      if (i % 3 === 0) p.rect(65 + ((i + k) % 5) - 2, l + i, 1, 1, b[2])
    }
    p.star(65, l, 2, a[4])
  } else {
    const t = k - 4
    if (t < 4) disc(p, 65, 56, 7 - 2 * t, a[0], a[4], a[6])
    bloom(p, t, a, 34, 55, 0.31)
    bloom(p, t - 1, b, 23, 39, 0.53)
    bloom(p, t - 2, a, 16, 25, 0.72)
    if (t < 8) p.star(65, 56, 8 - t, b[4])
  }
}

/** @brief 两种烟火共用开头五帧，留空帧可用于按不同间隔循环。 */
export function fireworks() {
  const series = Array.from({ length: 20 }, (_, i) => i),
    echo = series.map((i) => (i < 5 ? i : i + 15))
  const gap = (n: number) => Array<number>(n).fill(35)
  return sheet(
    {
      w: 130,
      h: 130,
      count: 36,
      columns: 6,
      paint(p, n) {
        if (n < 35) burst(p, n < 20 ? n : n - 15, n < 20 ? warm : cool, n < 20 ? cool : warm)
      },
    },
    {
      idle: [[35], 1],
      gold: [series, 12, false, { 5: 'burst' }],
      tide: [echo, 12, false, { 5: 'burst' }],
      west: [[...series, ...gap(21), ...echo, ...gap(10)], 13],
      east: [[...gap(14), ...echo, ...gap(12), ...series, ...gap(6)], 12],
    },
  )
}

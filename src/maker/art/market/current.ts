/** @file 远处的薄云与近处的倒影分速滑动。波光保持八帧同一组相位，避免星点随机闪烁。 */
import { moonX } from './sky.ts'
import {
  type Pixel,
  sheet,
  random,
  wrap,
  octave,
  swing,
  ice,
  white,
  gold,
  mint,
  light,
  peach,
  sky,
  azure,
  mist,
  lilac,
  rose,
} from './ink.ts'

export function veils() {
  return sheet(
    {
      w: 384,
      h: 83,
      count: 1,
      paint(p) {
        const rnd = random(95)
        for (const [x, y, w] of [
          [16, 33, 45],
          [62, 16, 29],
          [104, 39, 16],
          [155, 54, 65],
          [277, 56, 37],
          [332, 26, 64],
          [82, 59, 50],
          [218, 67, 64],
          [23, 70, 52],
        ]) {
          const warm = y > 42
          const base = warm ? '#784595' : '#3d307a',
            shade = warm ? '#87509a' : '#352363'
          const rim = warm ? '#ff979b' : '#7858ad'
          let high = 0
          for (let i = -w; i <= w; i++) {
            const wave = Math.max(0, 1 - Math.abs(i / w))
            const n = Math.round(
              wave * (w / 7) * (1 + 0.34 * Math.sin(i / 7) + 0.29 * Math.cos(i / 3) + 0.12 * rnd()),
            )
            high = Math.max(high, n)
            if (n > 0) wrap(p, x + i, y - n, 1, n, n > 3 ? shade : base)
            if (n > 1) wrap(p, x + i, y - (n > 5 ? 2 : 1), 1, n > 5 ? 2 : 1, base)
          }
          wrap(p, x - w * 0.8, y, Math.floor(w * 1.68), 1, rim)
          wrap(p, x + Math.round(w * 0.21), y + 2, Math.round(w * 0.9), 1, warm ? rose : lilac)
          wrap(p, x - w, y - 2, w >> 1, 1, base)
          wrap(p, x + (w >> 2), y - Math.round(high * 0.32), Math.round(w * 0.96), 1, shade)
        }
      },
    },
    { idle: [[0], 1] },
  )
}

function shine(p: Pixel, i: number) {
  const rnd = random(1659)
  for (let n = 0; n < 154; n++) {
    const mid = n < 54
    const v = (i + n * 3) % 8
    const y = Math.floor(rnd() ** 1.9 * (mid ? 52 : 101))
    const phase = swing[v]
    const x = mid ? moonX + (rnd() - 0.5) * (26 + y * 1.32) : rnd() * 384
    const w = Math.round((3 + phase) * (0.5 + rnd() * 1.9))
    const color = mid
      ? [gold, peach, rose, light][n % 4]
      : ['#235499', '#253679', '#484183', azure, mist][n % 5]
    wrap(p, x + phase * 1.5, y, w, 1, color)
    if (v >= 1 && v <= 3 && y > 3 && x > 4 && x < 379 && n % 6 === 1) {
      p.star(Math.floor(x), y, v === 2 ? 2 : 1, mid ? white : ice)
    }
  }
  for (const j of [13, 24, 51, 84, 92, 96, 123, 178, 181, 205, 313, 326, 346, 365]) {
    const v = (i + j) % 8
    for (let k = 0; k < 6; k++)
      wrap(p, j + swing[(v + k) % 8], 2 + k * 2, 1 + ((j + k) % 4), 1, j % 2 ? sky : mint)
  }
}
export function ripples() {
  return sheet({ w: 384, h: 112, count: 8, columns: 4, paint: shine }, { idle: [octave, 7] })
}

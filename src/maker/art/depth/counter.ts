/** @file 路上的小道具。茶桶和杯子有各自的图集，喝过的茶桶不会继续冒热气。 */
import {
  at,
  orb,
  ink,
  trench,
  gulf,
  blue,
  peach,
  gold,
  milk,
  mist,
  foam,
  rose,
  copper,
  rust,
  sheet,
  swing,
  type Pixel,
} from './paint.ts'
import { gauge } from './instruments.ts'

function steam(p: Pixel, x: number, y: number, n: number) {
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 5; j++) {
      const a = x + i * 5 + Math.round(Math.sin((n + j + i) * 1.25)),
        b = y - j * 2 - n + (i % 2)
      p.line(a, b, a + 1, b - 1, j > 2 ? mist : foam)
    }
}
function pot(p: Pixel, n: number) {
  p.oval(24, 44, 19, 3, ink)
  at(p, 24, 26, false, () => {
    p.oval(0, 14, 14, 5, ink)
    p.rect(-14, -8, 29, 22, ink)
    p.rect(-12, -5, 25, 19, rust)
    p.oval(0, 13, 12, 3, copper)
    p.rect(-12, -5, 21, 18, copper)
    p.rect(-10, -5, 3, 17, peach)
    p.rect(-7, -5, 1, 14, gold)
    p.rect(-5, -5, 2, 13, rose)
    p.rect(-11, 9, 23, 2, rust)
    p.rect(-10, 9, 3, 1, copper)
    p.oval(0, -7, 14, 5, ink)
    p.oval(0, -8, 13, 3, gold)
    p.oval(0, -9, 11, 3, trench)
    p.oval(0, -9, 10, 2, n < 5 ? copper : blue)
    if (n < 5) {
      p.rect(-7, -9, 9, 1, gold)
      steam(p, -5, -12, n)
    }
    p.rect(-2, 2, 4, 12, ink)
    p.rect(-1, 5, 2, 8, gulf)
    orb(p, 0, 2, 4, ink, blue, n < 5 ? mist : gulf, milk)
    p.rect(0, 2, 5, 2, ink)
    p.rect(1, 2, 4, 1, peach)
    if (n < 5) p.oval(0, 14, 1, 2, mist)
    for (const i of [-16, 16]) {
      p.rect(i - 2, -6, 5, 8, ink)
      p.rect(i - 1, -4, 3, 3, copper)
      p.rect(i - 1, -5, 3, 1, peach)
    }
  })
}

export function tea() {
  return sheet(
    { w: 48, h: 48, count: 6, paint: pot },
    { idle: [swing, 8], off: [swing, 8], on: [[5], 1] },
  )
}
export function cup() {
  return sheet(
    {
      w: 34,
      h: 34,
      count: 5,
      paint(p, i) {
        p.oval(16, 30, 13, 2, ink)
        orb(p, 25, 22, 5, ink, milk, peach, ink)
        p.oval(15, 21, 10, 9, ink)
        p.oval(15, 21, 8, 8, gold)
        p.oval(13, 20, 6, 7, milk)
        p.oval(15, 17, 10, 5, ink)
        p.oval(15, 17, 8, 4, foam)
        p.oval(15, 18, 7, 2, copper)
        p.rect(10, 18, 5, 1, gold)
        steam(p, 10, 13, i)
      },
    },
    { idle: [swing, 7] },
  )
}
export function ocean() {
  return sheet(
    {
      w: 48,
      h: 48,
      count: 5,
      paint(p, n) {
        p.oval(24, 44, 15, 3, ink)
        p.rect(18, 25, 12, 20, ink)
        p.rect(21, 25, 5, 17, gulf)
        p.rect(21, 28, 1, 15, peach)
        p.rect(14, 40, 20, 5, ink)
        p.rect(15, 41, 18, 1, copper)
        gauge(p, 24, 21, 17, -1.27 + n * 0.08)
      },
    },
    { idle: [swing, 5] },
  )
}

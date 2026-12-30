/** @file 值班室。中央的干燥舱窗两侧是水压表、示波器和整齐的电话接线口。 */
import {
  at,
  background,
  pipe,
  facet,
  sill,
  ink,
  trench,
  blue,
  rim,
  gulf,
  copper,
  peach,
  rust,
  cyan,
  mist,
  foam,
  milk,
  gold,
  orb,
  type Pixel,
} from './paint.ts'
import { ocean, skyline, shoal } from './ocean.ts'
import { panel, gauge, scope } from './instruments.ts'

function consoleWall(p: Pixel, n: number, reverse: boolean) {
  at(p, reverse ? 383 : 0, 0, reverse, () => {
    p.rect(0, 0, 78, 103, ink)
    for (let i = 0; i < 3; i++) {
      panel(p, 4, 34 * i, 70, 34)
      pipe(p, 6, 34 * i, 33, 7)
    }
    pipe(p, 19, 0, 101)
    pipe(p, 60, 0, 101, 10)
    p.rect(30, 5, 27, 64, ink)
    for (let i = 0; i < 4; i++) {
      p.rect(31, 7 + 6 * i, 25, 4, blue)
      p.rect(32, 7 + 6 * i, 23, 1, gulf)
    }
    for (const h of [32, 64, 92]) {
      p.rect(0, h, 78, 6, ink)
      p.rect(0, h, 78, 1, copper)
      p.rect(0, h + 2, 78, 2, rust)
      p.rect(19, h - 1, 9, 6, ink)
      p.rect(21, h - 1, 5, 3, peach)
      p.rect(22, h, 3, 1, milk)
    }
    pipe(p, 72, 0, 102, 8)
    gauge(p, 43, 36, 20, (reverse ? -0.65 : -2.15) + 0.04 * n, true)
    scope(p, 25, 55, n)
    for (let i = 0; i < 6; i++) {
      p.rect(30 + i * 6, 81, 5, 12, ink)
      p.rect(31 + i * 6, 82, 2, 6, gulf)
      p.rect(31 + i * 6, 89 - (n % 2), 2, 1, (i + n) % 3 ? cyan : gold)
      p.rect(31 + i * 6, 83 + (i % 4), 3, 2, copper)
    }
    facet(p, ink, [77, 0], [125, 0], [104, 11], [87, 31], [82, 48], [77, 48])
    facet(p, trench, [78, 0], [114, 0], [100, 9], [79, 34])
    facet(p, ink, [76, 64], [86, 75], [101, 90], [134, 101], [78, 101])
    p.line(85, 35, 105, 11, gulf)
    p.line(104, 13, 127, 1, gulf)
    p.line(87, 79, 102, 92, copper)
    p.line(102, 92, 134, 101, copper)
    p.line(85, 38, 85, 77, rim)
    p.rect(78, 30, 7, 54, ink)
    p.rect(80, 42, 3, 29, gold)
    p.rect(81, 43, 1, 26, milk)
    for (const [x, y] of [
      [85, 12],
      [94, 8],
      [81, 27],
      [82, 83],
      [90, 94],
    ])
      orb(p, x, y, 2, blue, copper, peach)
  })
}

function beacon(p: Pixel, x: number, y: number, n: number) {
  at(p, x, y, false, () => {
    p.rect(-10, 25, 21, 29, trench)
    p.rect(-7, 11, 15, 42, blue)
    p.rect(-4, 5, 9, 22, blue)
    p.rect(-3, -9, 7, 18, trench)
    p.rect(0, -21, 1, 18, trench)
    p.rect(-1, -22, 3, 3, mist)
    p.rect(-6, -8, 13, 6, blue)
    p.rect(-6, -6, 13, 4, '#23558a')
    p.rect(-5, -6, 11, 2, cyan)
    p.rect(-5 + n * 2, -6, 3, 2, foam)
    p.line(-10, 25, 0, -1, trench)
    p.line(10, 25, 0, -1, trench)
    for (let i = 0; i < 6; i++) p.rect(-5, 11 + i * 4, 11, 1, gulf)
  })
}

export function station() {
  return background((p, n) => {
    ocean(p, n)
    skyline(p, false, 7)
    beacon(p, 218, 44, n)
    shoal(p, 112, 23, n)
    shoal(p, 283, 55, n, true)
    for (const reverse of [false, true]) consoleWall(p, n, reverse)
    p.rect(112, 0, 160, 4, ink)
    p.rect(116, 4, 152, 1, copper)
    p.rect(120, 5, 144, 1, rust)
    for (let x = 135; x < 280; x += 38) {
      p.rect(x, 3, 2, 5, ink)
      p.rect(x, 5, 2, 2, gold)
    }
    for (const right of [false, true])
      at(p, right ? 383 : 0, 0, right, () => {
        p.rect(145, 7, 2, 81, trench)
        p.rect(147, 8, 1, 80, cyan)
        p.rect(143, 5, 6, 7, ink)
        p.rect(142, 84, 8, 6, ink)
        p.line(123, 12, 114, 24, mist)
        p.line(128, 10, 113, 30, mist)
        p.line(131, 9, 124, 19, cyan)
        p.rect(90, 87, 102, 14, ink)
        p.rect(91, 87, 101, 1, peach)
        p.rect(93, 88, 99, 2, copper)
        p.rect(112, 93, 80, 1, blue)
        for (let x = 115; x < 190; x += 9) p.rect(x, 94, 5, 1, rim)
        p.rect(122, 79, 12, 8, ink)
        p.rect(123, 79, 9, 1, rim)
        p.rect(125, 75, 8, 4, blue)
        p.rect(125, 72, 3, 5, blue)
      })
    sill(p)
  })
}

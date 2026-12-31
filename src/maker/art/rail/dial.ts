/** @file 整点先生。指针兼作眉毛，发条、表盘、帽徽和胡须对口型分别响应。 */
import {
  type Pixel,
  at,
  disc,
  box,
  tile,
  facet,
  ink,
  tar,
  navy,
  steel,
  indigo,
  lilac,
  wine,
  red,
  brick,
  flare,
  gold,
  glow,
  cream,
  white,
  rust,
  amber,
  sky,
  sw,
} from './ink.ts'
import type { Cue } from './inspectors.ts'

/** @brief 双层帽檐与车号。孤身留场时往下压一格。 */
function kepi(p: Pixel) {
  tile(
    p,
    navy,
    ink,
    [-15, -14],
    [-14, -20],
    [-4, -22],
    [9, -21],
    [14, -19],
    [15, -15],
    [12, -11],
    [-12, -11],
  )
  facet(p, indigo, [-14, -17], [-12, -20], [-4, -21], [8, -20], [10, -19], [2, -18], [0, -16])
  p.line(-10, -20, -2, -21, lilac)
  p.rect(-12, -15, 25, 4, ink)
  p.rect(-11, -14, 23, 2, red)
  p.rect(-11, -14, 23, 1, flare)
  tile(p, steel, ink, [-11, -12], [8, -12], [5, -9], [-15, -9], [-18, -10])
  p.rect(-15, -10, 19, 1, gold)
  disc(p, -3, -15, 5, ink, rust, gold, cream)
  disc(p, -3, -15, 2, brick, red)
  p.star(-3, -15, 1, white)
  p.rect(9, -15, 2, 3, cream)
  p.rect(-12, -16, 1, 2, amber)
}
function whiskers(p: Pixel, c: Cue) {
  const v = (c.cry ? 2 : c.alone ? -2 : 0) + Math.round(sw[c.i] / 2)
  const d = c.hit ? 2 : 0
  for (const j of [-1, 1])
    at(
      p,
      -3,
      6,
      () => {
        const end = -3 - v + d
        tile(
          p,
          navy,
          ink,
          [0, -1],
          [3, -2],
          [11, 1],
          [15, -1],
          [16, end - 1],
          [17, end + 2],
          [15, 4],
          [10, 5],
          [4, 4],
          [0, 2],
        )
        p.line(2, 0, 10, 2, steel)
        p.line(10, 2, 14, 1, indigo)
        p.line(14, 1, 15, end + 2, lilac)
      },
      j < 0,
    )
  disc(p, -3, 5, 3, wine, rust, amber, glow)
  p.rect(-4, 4, 2, 1, white)
}
function pupil(p: Pixel, c: Cue, x: number) {
  if (c.hit || c.sleep || c.blink || c.grin) {
    const s = c.grin ? 1 : -1
    p.line(x - 2, 1 + s, x - 1, 1, tar)
    p.line(x - 1, 1, x + 1, 1, tar)
    p.line(x + 1, 1, x + 2, 1 + s, tar)
  } else {
    p.oval(x, 0, 2, 3, navy)
    p.oval(x - 1, 1, 1, 2, ink)
    p.rect(x - 1, -2, 2, 2, white)
    if (c.alone) p.rect(x - 1, 3, 2, 2, sky)
  }
}
/** @brief 表壳中心是原点。射击时两根指针猛然向内扣拢。 */
export function dial(p: Pixel, c: Cue) {
  disc(p, 1, 0, 17, ink, rust, amber, gold, wine, tar)
  disc(p, -2, 0, 16, ink, gold, glow, rust, cream, white)
  for (let i = 0; i < 12; i++) {
    const r = (i * Math.PI) / 6
    p.line(
      -2 + Math.sin(r) * 11,
      Math.cos(r) * 11,
      -2 + Math.sin(r) * 12,
      Math.cos(r) * 12,
      i % 3 === 0 ? wine : amber,
    )
  }
  p.line(9, 10, 14, 5, glow)
  disc(p, 15, 0, 4, ink, rust, gold, glow)
  box(p, 17, -2, 5, 5, ink, rust)
  p.rect(18, -1, 3, 1, glow)
  for (const side of [-1, 1]) disc(p, 23, side * 3, 3, ink, amber, glow, ink)
  p.line(19, -1, 25, -1, amber)
  pupil(p, c, -7)
  pupil(p, c, 2)
  const lift = c.alone || c.sleep ? -7 : c.shoot ? 1 : -3 + sw[c.i]
  const tip = c.alone || c.sleep ? -2 : c.cast ? -8 : -6
  for (const j of [-1, 1]) {
    const u = -3 + j * 8
    p.line(-3, lift, u, tip, ink)
    p.line(-3, lift + 1, u, tip + 1, wine)
    p.rect(u - 1, tip - 1, 3, 2, red)
  }
  disc(p, -3, lift, 2, wine, amber, glow)
  if (c.cry) p.oval(-3, 9, 4, 3, wine)
  if (c.grin || c.cry) p.rect(-5, c.cry ? 10 : 9, 5, 1, c.cry ? red : cream)
  whiskers(p, c)
  at(p, 1 + c.dx, c.alone ? 2 : c.shoot ? -3 : c.hit ? -5 : 0, () => kepi(p))
  if (c.shoot || c.grin) p.star(10, -10, 3, white)
}

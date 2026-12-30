/** @file 一长一短两束灯绳。灯笼按绳子切线摆动，外圈的暖光保持一像素宽。 */
import {
  type Pixel,
  sheet,
  at,
  box,
  swing,
  octave,
  ink,
  iris,
  night,
  navy,
  wine,
  maroon,
  scarlet,
  red,
  apricot,
  peach,
  bronze,
  ochre,
  gold,
  butter,
  light,
  pool,
  bay,
  jade,
  mint,
  ice,
} from './ink.ts'

/** @brief 以灯笼中心为锚点。保留顶部扣件与底部流苏，允许只画亮灯前的轮廓。 */
export function lamp(p: Pixel, x: number, y: number, i: number, cool = false) {
  const motion = swing[i % 8]
  const gloss = cool ? mint : butter,
    shade = cool ? pool : maroon
  at(p, x, y, () => {
    p.line(0, 6, motion, 13, shade)
    for (let j = 0; j < 3; j++)
      p.line(j - 1, 10, motion + j - 1, 13 + (j % 2), j % 2 ? gold : cool ? jade : red)
    p.rect(-1, 9, 3, 1, gloss)
    p.oval(0, 0, 7, 8, ink)
    p.oval(0, -1, 6, 7, shade)
    p.oval(0, 0, 6, 6, cool ? bay : red)
    p.oval(0, 0, 5, 6, cool ? jade : apricot)
    p.oval(0, 0, 4, 6, cool ? mint : gold)
    p.oval(-1, -1, 3, 5, gloss)
    for (const j of [-4, 0, 4]) p.rect(-5, j, 11, 1, cool ? jade : apricot)
    p.rect(-4, -3, 1, 6, gloss)
    p.rect(-1, -4, 2, 8, cool ? ice : light)
    for (const yy of [-8, 6]) {
      box(p, -4, yy, 9, 3, ink, shade)
      p.rect(-2, yy + 1, 5, 1, ochre)
      p.rect(-3, yy + 1, 2, 1, gloss)
    }
    p.rect(-2, -7, 1, 1, gold)
    if (motion > 0) p.star(3, -2, 1, light)
  })
}
export function garlands() {
  return sheet(
    {
      w: 384,
      h: 48,
      count: 8,
      columns: 4,
      paint(p, i) {
        const cord = (u: number, w: number) => {
          const a = (u + 16) / (w + 16)
          return Math.round(23 - 96 * (a - 0.5) ** 2)
        }
        const strand = (x: number, w: number, flip = false) => {
          at(
            p,
            x,
            0,
            () => {
              for (let u = 0; u <= w; u++) {
                const y = cord(u, w)
                p.rect(u, y - 2, 1, 2, ink)
                if (u % 3 !== 1) p.rect(u, y - 2, 1, 1, iris)
                if (u % 11 === 2) {
                  p.rect(u, y, 1, 2, wine)
                  p.rect(u - 1, y + 1, 3, 3, u % 3 ? red : jade)
                  p.rect(u, y + 1, 1, 2, u % 3 ? peach : ice)
                }
              }
              for (let n = 0; n < 5; n++) {
                const u = 17 + n * (flip ? 30 : 33)
                if (u > w - 5) break
                const f = (i + n + 2) % 8,
                  y = cord(u, w)
                p.line(u, y - 1, u + swing[f], y + 3, ink)
                lamp(p, u + swing[f], y + 10, f, n === 2)
              }
            },
            flip,
          )
        }
        strand(0, 180)
        strand(383, 99, true)
      },
    },
    { idle: [octave, 7] },
  )
}

function cap(p: Pixel, x: number, y: number) {
  box(p, x - 4, y - 14, 9, 18, ink, wine)
  p.rect(x - 2, y - 13, 3, 14, maroon)
  p.rect(x - 2, y - 12, 1, 11, red)
  p.rect(x - 4, y - 4, 9, 2, ink)
  p.rect(x - 3, y - 4, 7, 1, bronze)
  p.rect(x - 4, y, 9, 3, night)
  p.rect(x - 3, y, 7, 1, ochre)
  box(p, x - 5, y - 16, 11, 5, ink, maroon)
  p.rect(x - 4, y - 14, 9, 1, apricot)
  p.oval(x, y - 17, 3, 3, ink)
  p.oval(x, y - 17, 2, 2, gold)
  p.rect(x - 1, y - 18, 2, 2, light)
}
function fence(p: Pixel, x: number, w: number) {
  for (let i = x + 6; i < x + w; i += 8) {
    box(p, i, 14, 3, 10, ink, wine)
    p.rect(i + 1, 16, 1, 6, bronze)
  }
  for (const y of [11, 21]) {
    p.rect(x, y, w, 4, ink)
    p.rect(x, y + 1, w, 2, maroon)
    p.rect(x, y + 1, w, 1, y < 18 ? apricot : scarlet)
    p.rect(x, y + 4, w, 1, navy)
  }
  for (let u = x; u < x + w - 14; u += 32) cap(p, u, 26)
  cap(p, x + w - 1, 26)
}
export function posts() {
  return sheet(
    {
      w: 384,
      h: 30,
      count: 3,
      paint(p, i) {
        if (i === 0) fence(p, 16, 352)
        else if (i === 2) for (const x of [16, 284]) fence(p, x, 84)
        else for (const x of [16, 244]) fence(p, x, 124)
      },
    },
    { idle: [[0], 1], gap: [[1], 1], stage: [[2], 1] },
  )
}

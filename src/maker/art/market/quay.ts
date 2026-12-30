/** @file 对岸的灯楼和连廊。瓦檐、格窗、旗绳是三种景深下保持轮廓的参照物。 */
import {
  type Pixel,
  sheet,
  at,
  random,
  facet,
  tile,
  box,
  navy,
  iris,
  gold,
  light,
  peach,
  rose,
  sky,
  mint,
  pink,
} from './ink.ts'

const shade = '#26204f',
  roof = '#332966',
  glaze = '#534289',
  rim = '#9b68ab',
  bar = '#643464',
  post = '#a35170'

function lamp(p: Pixel, x: number, y: number, c = peach) {
  p.rect(x - 1, y - 2, 3, 5, pink)
  p.rect(x - 2, y - 1, 5, 3, c)
  p.rect(x, y - 1, 1, 3, light)
  p.rect(x, y + 3, 1, 2, c)
}
function eave(p: Pixel, x: number, y: number, r: number) {
  const a = Math.round(r * 0.6),
    b = Math.round(r * 0.3)
  tile(
    p,
    roof,
    shade,
    [x - r, y - 4],
    [x - a, y - 4],
    [x - b, y - 8],
    [x, y - 10],
    [x + b, y - 8],
    [x + a, y - 4],
    [x + r, y - 4],
    [x + r - 4, y],
    [x - r + 4, y],
  )
  facet(
    p,
    glaze,
    [x - r, y - 5],
    [x - a, y - 5],
    [x - b, y - 8],
    [x, y - 9],
    [x - b, y - 5],
    [x - r + 3, y - 2],
  )
  p.line(x - r, y - 6, x - a, y - 5, rim)
  p.line(x - a, y - 5, x - b, y - 9, rim)
  p.line(x + b, y - 9, x + a, y - 5, rim)
  p.line(x + a, y - 5, x + r, y - 6, rim)
  for (let k = -r + 4; k <= r - 4; k += 3) p.rect(x + k, y - 2, 1, 1, glaze)
  p.rect(x - r + 4, y - 1, r * 2 - 7, 1, rim)
  p.rect(x - r + 6, y + 1, r * 2 - 11, 1, post)
  for (const k of [-1, 1]) {
    p.line(x + r * k, y - 6, x + (r + 2) * k, y - 8, shade)
    p.rect(x + r * k, y - 7, 1, 1, gold)
  }
}
function tower(p: Pixel, x: number, base: number, count: number) {
  for (let i = 0; i < count; i++) {
    const top = base - 14 + i * -14,
      r = 13 - i * 2
    box(p, x - r, top, r * 2 + 1, 15, shade, bar)
    p.rect(x - r + 2, top + 2, r * 2 - 3, 10, roof)
    for (let j = -r + 3; j <= r - 3; j += 3) {
      p.rect(x + j, top + 4, 2, 6, j % 2 ? post : peach)
      p.rect(x + j, top + 5, 2, 2, j % 2 ? rose : light)
      p.rect(x + j, top + 9, 2, 1, post)
    }
    p.rect(x - r - 1, top + 12, r * 2 + 3, 1, rim)
    eave(p, x, top, r + 7)
    if (i > 0) for (const j of [-r - 1, r + 1]) lamp(p, x + j, top + 5, j < 0 ? gold : peach)
  }
  const edge = base - count * 14 - 10
  p.rect(x - 2, edge - 2, 5, 2, bar)
  p.rect(x, edge - 11, 1, 10, post)
  for (const h of [1, 4, 7]) p.rect(x - 1, edge - h, 3, 1, rim)
  p.star(x, edge - 11, 2, gold)
}
function pack(p: Pixel, flip: boolean) {
  const rng = random(flip ? 621 : 220)
  const span = flip ? 102 : 142
  const x = flip ? 39 : 63
  for (let i = 0; i < 17; i++) {
    const w = 8 + Math.floor(rng() * 16),
      x = Math.floor(rng() * (span - w)),
      y = 89 - Math.floor(rng() * 20)
    box(p, x, y, w, 94 - y, iris, roof)
    p.rect(x, y + 2, w, 1, bar)
    for (let k = 2; k < w - 2; k += 4) {
      if (rng() > 0.2) p.rect(x + k, y + 5, 2, 3, rng() < 0.25 ? rose : peach)
      if (y < 77) p.rect(x + k, y + 12, 2, 3, rng() < 0.4 ? post : mint)
    }
    facet(p, shade, [x - 1 < 0 ? 0 : x - 1, y], [x + w - 2, y - 3], [x + w + 2, y + 1], [x, y + 1])
    p.rect(x, y, w, 1, glaze)
  }
  tower(p, x, 90, flip ? 2 : 3)
  tower(p, x + 38, 92, flip ? 1 : 2)
  for (const u of [26, 71, 108]) {
    if (u > span) continue
    p.rect(u, 72, 1, 20, shade)
    facet(p, post, [u + 1, 72], [u + 12, 75], [u + 1, 77])
    p.rect(u, 71, 1, 1, gold)
  }
  for (let j = 0; j < span; j++) {
    const y = Math.round(79 + Math.sin(j * 0.09) * 3)
    p.rect(j, y, 1, 1, shade)
    if (j % 10 === 5) lamp(p, j, y + 3, j % 20 === 5 ? rose : gold)
  }
}
export function wharves() {
  return sheet(
    {
      w: 384,
      h: 108,
      count: 1,
      paint(p) {
        pack(p, false)
        at(p, 383, 0, () => pack(p, true), true)
        for (const [x, w] of [
          [0, 151],
          [276, 108],
        ]) {
          p.rect(x, 91, w, 4, navy)
          p.rect(x, 92, w, 1, rim)
          for (let k = x + 4; k < x + w - 2; k += 8) {
            p.rect(k, 94, 2, 5, shade)
            p.rect(k, 92, 1, 1, sky)
            p.rect(k, 90, 2, 1, k % 3 ? gold : peach)
          }
        }
      },
    },
    { idle: [[0], 1] },
  )
}

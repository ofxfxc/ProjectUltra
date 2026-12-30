/** @file 从灯塔搭到尾端的细绳、背上的舟形灯座和随风飘动的三角旗。 */
import {
  type Pixel,
  at,
  disc,
  facet,
  tile,
  swing,
  ink,
  navy,
  blue,
  maroon,
  red,
  scarlet,
  peach,
  gold,
  bronze,
  butter,
  light,
  white,
  pool,
  jade,
  sky,
  mint,
} from './ink.ts'

export function string(p: Pixel, h: number, k: number) {
  // 旗绳沿两段下垂曲线排布，末端扣在尾柄。
  const y = (x: number) => {
    const u = (x + 20) / 63
    return Math.round((1 - u) * -40 + (h + 3) * u + u * (1 - u) * 16)
  }
  let a = -20,
    v = -40
  for (const x of [-16, -9, -2, 5, 12, 19, 26, 33, 40, 43]) {
    const w = y(x)
    p.line(a, v, x, w, bronze)
    p.line(a, v - 1, x, w - 1, butter)
    a = x
    v = w
  }
  for (const [i, x] of [-10, -1, 8, 17, 26, 35].entries()) {
    const u = y(x),
      v = y(x + 6)
    const j = swing[(i + k) % 8]
    const h = Math.round((u + v) / 2) + 6
    tile(p, [red, jade, gold][i % 3], ink, [x, u], [x + 6, v], [x + 3 + j, h + 1])
    p.line(x + 2, u + 2, x + 4, v + 1, i % 3 ? light : peach)
  }
}

export function beacon(p: Pixel, k: number, lit: boolean) {
  tile(
    p,
    maroon,
    ink,
    [-33, -26],
    [-30, -23],
    [-10, -20],
    [-4, -24],
    [-2, -28],
    [-9, -26],
    [-24, -26],
    [-35, -29],
  )
  p.line(-33, -28, -25, -26, gold)
  p.line(-25, -26, -11, -25, gold)
  p.line(-11, -25, -4, -27, gold)
  for (const x of [-29, -24, -19, -14, -9]) p.rect(x, -25, 2, 2, x === -29 ? butter : peach)
  at(p, -20, -34, () => {
    p.oval(0, 0, 8, 9, ink)
    p.oval(0, 0, 7, 8, maroon)
    p.oval(0, 0, 6, 8, scarlet)
    p.oval(0, 0, 4, 8, red)
    p.oval(0, 0, 3, 8, lit ? light : gold)
    for (const y of [-4, 0, 4]) p.line(-6, y, 6, y, y === 0 ? butter : peach)
    p.rect(-6, -8, 13, 3, ink)
    p.rect(-6, 6, 13, 3, ink)
    p.rect(-5, -7, 11, 1, gold)
    p.rect(-5, 6, 11, 1, gold)
    p.rect(-3, 7, 7, 1, maroon)
    disc(p, 0, -9, 2, bronze, gold, butter)
    p.star(0, 0, lit ? 5 : 2 + Number(k === 4), white)
    if (lit) {
      p.star(-10, -6 + swing[k], 2, light)
      p.star(11, 1 + swing[k], 3, butter)
    }
  })
}

export function sash(p: Pixel, bright: boolean) {
  tile(
    p,
    maroon,
    ink,
    [-27, -22],
    [-19, -21],
    [-13, -18],
    [-6, -11],
    [0, 3],
    [0, 9],
    [-8, 11],
    [-14, 4],
    [-19, -8],
  )
  facet(
    p,
    scarlet,
    [-25, -20],
    [-18, -19],
    [-13, -15],
    [-6, -8],
    [-2, 6],
    [-7, 9],
    [-15, -1],
    [-20, -13],
  )
  p.line(-25, -20, -20, -10, butter)
  p.line(-20, -10, -14, 2, gold)
  p.line(-14, 2, -7, 9, butter)
  p.line(-19, -20, -9, -10, peach)
  p.line(-9, -10, -2, 6, butter)
  for (const [x, y] of [
    [-19, -16],
    [-15, -10],
    [-11, -4],
    [-7, 2],
  ]) {
    disc(p, x, y, 2, maroon, gold, light)
  }
  for (let i = 0; i < 3; i++) {
    const x = i * 7
    const y = 8 - Math.abs(i - 1)
    tile(
      p,
      [blue, pool, navy][i],
      ink,
      [x, y],
      [x + 8, y - 3],
      [x + 7, y + 3],
      [x + 6, y + 5],
      [x + 3, y + 5],
    )
    p.line(x + 1, y, x + 6, y - 2, bright ? light : mint)
    p.line(x + 2, y + 2, x + 4, y + 4, sky)
  }
}

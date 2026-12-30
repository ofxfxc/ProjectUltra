/** @file 主灯用纸骨带动尾鳍。抬升尾柄时两片纸鳍延后半拍折起。 */
import {
  type Pixel,
  at,
  disc,
  facet,
  tile,
  ink,
  pool,
  blue,
  azure,
  sky,
  ice,
  bay,
  jade,
  mint,
  butter,
  light,
  gold,
  bronze,
  maroon,
  scarlet,
  red,
  peach,
  white,
} from './ink.ts'

/** @brief 逆光下的纸穗。摆动幅度由线长决定。 */
export function tassel(p: Pixel, x: number, y: number, sway: number, bright = false) {
  p.line(x, y, x + sway, y + 5, gold)
  at(p, x + sway, y + 5, () => {
    if (bright) {
      disc(p, 0, 3, 5, ink, maroon, red)
      p.oval(0, 3, 2, 3, gold)
      p.line(-4, 3, 4, 3, scarlet)
      p.star(0, 3, 2, light)
      p.rect(-2, -1, 5, 1, butter)
      p.rect(-2, 7, 5, 1, peach)
    }
    at(p, 0, bright ? 8 : 0, () => {
      tile(p, scarlet, ink, [0, 0], [-3 + sway, 7], [3 + sway, 7])
      p.line(0, 2, sway, 7, gold)
      p.line(1, 2, sway + 2, 6, red)
      disc(p, 0, 0, 2, maroon, gold, light)
    })
  })
}

function leaves(p: Pixel, a: number, b: number) {
  tile(
    p,
    blue,
    ink,
    [-6, 1],
    [-11, -4 + a],
    [-14, -14 + a],
    [-20, -21 + a],
    [-11, -20 + a],
    [-4, -17 + a],
    [1, -11 + a],
    [2, -4],
    [9, -8 + b],
    [18, -7 + b],
    [24, -4 + b],
    [18, -2 + b],
    [11, 3 + b],
    [4, 7],
    [0, 6],
    [-5, 5],
  )
  tile(
    p,
    bay,
    pool,
    [-4, 0],
    [-9, -6 + a],
    [-13, -14 + a],
    [-18, -20 + a],
    [-11, -19 + a],
    [-5, -16 + a],
    [0, -10 + a],
    [0, -2],
  )
  facet(p, jade, [-4, -3], [-9, -7 + a], [-14, -17 + a], [-9, -18 + a], [-5, -14 + a], [-2, -7 + a])
  p.line(-17, -20 + a, -5, -16 + a, mint)
  p.line(-5, -16 + a, 0, -10 + a, sky)
  p.line(0, -10 + a, 1, -3, sky)
  p.line(-12, -17 + a, -5, -7 + a, ice)
  p.line(-5, -7 + a, -3, 0, mint)
  facet(p, azure, [1, 1], [7, -5 + b], [15, -6 + b], [21, -4 + b], [15, -2 + b], [8, 3 + b], [4, 3])
  facet(p, jade, [2, -1], [9, -6 + b], [17, -5 + b], [11, 0 + b], [6, 3])
  p.line(1, -1, 10, -7 + b, mint)
  p.line(10, -7 + b, 17, -6 + b, ice)
  p.line(17, -6 + b, 22, -4 + b, butter)
  p.line(7, 2 + b, 15, -4 + b, mint)
  p.line(2, 3, 8, -2 + b, sky)
  disc(p, -2, 2, 3, ink, bronze, gold, white)
  p.star(-8, -12 + a, 2, butter)
  p.star(11, -3 + b, 2, ice)
}

export function fluke(p: Pixel, y: number, lag: number, sway: number) {
  at(p, 45, y, () => leaves(p, lag, -lag))
  tile(
    p,
    pool,
    ink,
    [21, -7],
    [30, -9],
    [38, y + 1],
    [41, y - 3],
    [46, y + 1],
    [50, y + 5],
    [42, y + 14],
    [36, y + 17],
    [31, 3],
    [16, 10],
  )
  facet(
    p,
    blue,
    [22, -6],
    [31, -8],
    [39, y + 1],
    [45, y + 1],
    [48, y + 5],
    [41, y + 11],
    [31, 1],
    [16, 8],
  )
  facet(p, bay, [22, -6], [31, -8], [39, y + 1], [43, y + 1], [39, y + 7], [29, -3], [24, 0])
  p.line(25, -6, 31, -9, jade)
  p.line(31, -9, 40, y + 1, mint)
  p.line(49, y + 5, 41, y + 13, sky)
  p.line(41, y + 13, 32, 2, mint)
  for (let i = 0; i < 3; i++) {
    p.line(39 + i, y + 2 - i, 45 + i, y + 8 - i, [bronze, gold, butter][i])
  }
  p.line(37, y + 3, 43, y + 9, gold)
  disc(p, 42, y + 6, 3, ink, maroon, gold, light)
  tassel(p, 43, y + 8, sway, true)
}

/** @brief 胸鳍的前缘向下压，折线和后缘围绕肩部回转。 */
export function paddle(p: Pixel, flap: number) {
  const y = flap + 10
  tile(
    p,
    blue,
    ink,
    [-9, 1],
    [1, -1],
    [15, y - 5],
    [26, y],
    [34, y],
    [30, y + 5],
    [22, y + 9],
    [14, y + 9],
    [2, y + 5],
    [-7, 7],
  )
  facet(
    p,
    azure,
    [-7, 3],
    [2, 1],
    [14, y - 4],
    [24, y + 1],
    [31, y + 1],
    [26, y + 5],
    [16, y + 7],
    [6, y + 4],
  )
  facet(p, bay, [-5, 2], [1, 0], [15, y - 5], [26, y + 1], [21, y + 4], [11, y + 3])
  facet(p, jade, [-3, 2], [1, 1], [15, y - 4], [22, y], [16, y + 2], [9, y + 1])
  p.line(1, 0, 15, y - 5, mint)
  p.line(15, y - 5, 25, y, ice)
  p.line(25, y, 33, y, butter)
  p.line(1, 3, 11, y, mint)
  p.line(11, y, 21, y + 3, sky)
  p.line(11, y + 3, 20, y + 6, sky)
  p.line(21, y + 7, 29, y + 4, ice)
  p.line(6, y + 4, 15, y + 8, azure)
  p.star(14, y - 1, 2, light)
  p.star(22, y + 3, 1, white)
  disc(p, -1, 3, 4, ink, bronze, gold, butter)
  disc(p, -1, 3, 2, scarlet, red, white)
}

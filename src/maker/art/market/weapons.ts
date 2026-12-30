/** @file 芦用大笔蘸海水，栗甩出红绳系着的包裹。笔尖与绳结用同一对局部坐标定位。 */
import {
  type Pixel,
  at,
  tile,
  facet,
  disc,
  box,
  ink,
  wine,
  maroon,
  scarlet,
  red,
  peach,
  bronze,
  gold,
  butter,
  light,
  white,
  pool,
  blue,
  bay,
  jade,
  mint,
  sky,
} from './ink.ts'
import { type Joint, stroke } from './tailor.ts'

/** @brief 从笔尖沿笔杆向后量距离，法线给出笔锋的宽度。 */
export function brush(p: Pixel, hand: Joint, tip: Joint) {
  const d = Math.hypot(tip[0] - hand[0], tip[1] - hand[1]) || 1
  const u = (tip[0] - hand[0]) / d,
    v = (tip[1] - hand[1]) / d
  const xy = (s: number, w = 0): Joint => [
    Math.round(tip[0] - u * s - v * w),
    Math.round(tip[1] - v * s + u * w),
  ]
  const base = xy(d + 7)
  stroke(p, base, xy(6), 1, ink)
  p.line(...base, ...xy(5), bronze)
  p.line(...xy(d - 3), ...xy(8), gold)
  disc(p, ...base, 2, wine, gold)
  p.rect(...base, 1, 1, light)
  tile(p, peach, ink, tip, xy(3, -2), xy(5, -3), xy(8, -2), xy(8, 2), xy(5, 3), xy(2, 1))
  facet(p, white, tip, xy(3, -1), xy(5, -2), xy(7, -1), xy(7, 2), xy(4, 2))
  facet(p, jade, tip, xy(4, -2), xy(3, 0), xy(5, 1), xy(3, 1))
  p.line(...tip, ...xy(3, -1), pool)
  p.line(...xy(7, -2), ...xy(7, 2), ink)
  p.line(...xy(8, -1), ...xy(8, 1), red)
  p.line(...xy(9, -1), ...xy(9, 1), wine)
  p.rect(...xy(8, -1), 1, 1, butter)
}

export function delivery(p: Pixel, hand: Joint, point: Joint, dip: number) {
  const [x, y] = point
  const middle: Joint = [Math.round((hand[0] + x) / 2), Math.round((hand[1] + y) / 2) + dip]
  stroke(p, hand, middle, 1, ink)
  stroke(p, middle, point, 1, ink)
  p.line(...hand, ...middle, scarlet)
  p.line(...middle, ...point, peach)
  at(p, x, y, () => {
    box(p, -5, -5, 12, 11, ink, bronze)
    p.rect(-4, -4, 10, 7, gold)
    p.rect(-4, -4, 9, 2, butter)
    p.rect(-4, -1, 10, 2, scarlet)
    p.rect(-1, -4, 2, 9, wine)
    p.rect(0, -4, 1, 8, red)
    box(p, 1, -3, 4, 4, maroon, white)
    p.rect(2, -1, 1, 1, sky)
    tile(p, scarlet, ink, [0, -4], [-4, -6], [-3, -8], [0, -6], [3, -8], [4, -6])
    p.rect(-2, -6, 1, 1, peach)
    p.rect(2, -6, 1, 1, peach)
    disc(p, 0, -5, 1, butter)
  })
}

export function splash(p: Pixel, kit: boolean, frame: number) {
  const whiteEdge = kit ? light : white
  const back = kit ? wine : blue
  const mid = kit ? scarlet : bay
  const front = kit ? gold : mint
  if (frame === 0) {
    facet(p, back, [-20, -26], [4, -34], [22, -30], [36, -17], [39, -7], [30, -18], [18, -23], [5, -26])
    facet(p, mid, [-20, -26], [4, -33], [22, -29], [36, -16], [39, -7], [31, -17], [17, -25], [2, -28])
    facet(p, front, [-14, -28], [7, -32], [19, -29], [32, -21], [16, -27], [6, -28])
    p.line(-17, -27, 1, -32, whiteEdge)
    p.line(1, -32, 12, -30, whiteEdge)
    p.line(16, -29, 23, -26, whiteEdge)
    p.star(30, -22, 2, whiteEdge)
  } else if (frame === 1) {
    facet(
      p,
      back,
      [1, -29],
      [18, -28],
      [33, -20],
      [40, -9],
      [39, 8],
      [35, 14],
      [36, 1],
      [32, -12],
      [19, -23],
    )
    facet(
      p,
      mid,
      [2, -29],
      [17, -28],
      [32, -20],
      [39, -10],
      [39, 7],
      [35, 14],
      [37, 3],
      [34, -9],
      [30, -14],
      [18, -25],
    )
    facet(p, front, [19, -26], [32, -20], [38, -11], [39, 4], [37, 10], [37, 1], [35, -9], [30, -16])
    p.line(26, -22, 33, -17, whiteEdge)
    p.line(33, -17, 38, -6, whiteEdge)
    p.line(38, -6, 38, 4, whiteEdge)
    p.star(30, -16, 3, whiteEdge)
    p.star(39, 8, 2, front)
  } else {
    p.line(37, -5, 36, 4, mid)
    p.line(36, 4, 32, 9, front)
    p.star(34, 8, 3, whiteEdge)
    p.star(40, 0, 1, front)
    p.star(30, 12, 1, front)
    p.star(36, -12, 1, whiteEdge)
  }
}

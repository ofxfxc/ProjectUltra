/** @file 三件工作用具。以腕部和末端为两个锚点，扳手的钳口随杆身转动。 */
import {
  type Pixel,
  at,
  disc,
  tile,
  facet,
  ink,
  navy,
  bay,
  reef,
  mint,
  teal,
  ice,
  sky,
  blue,
  wine,
  red,
  flare,
  gold,
  cream,
  white,
  amber,
} from './ink.ts'
import { type Point, stitch } from './uniform.ts'
import type { Actor } from './cast.ts'

export type Rider = Exclude<Actor, 'mole'>

function wrench(p: Pixel, a: Point, b: Point) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    length = Math.hypot(dx, dy) || 1
  const point = (u: number, v: number): Point => [
    b[0] + Math.round((dx * u - dy * v) / length),
    b[1] + Math.round((dy * u + dx * v) / length),
  ]
  stitch(p, a, b, 2, ink)
  stitch(p, a, b, 1, blue)
  p.line(...a, ...point(-1, 0), ice)
  stitch(p, point(-8, 0), point(-7, 0), 1, amber)
  const jaw: Point[] = [
    [-5, -2],
    [-3, -5],
    [2, -6],
    [5, -4],
    [1, -3],
    [-1, -1],
    [0, 2],
    [5, 3],
    [3, 5],
    [-2, 5],
    [-5, 2],
  ]
  tile(p, sky, ink, ...jaw.map(([u, v]) => point(u, v)))
  p.line(...point(-3, -4), ...point(2, -5), white)
  p.line(...point(-1, 3), ...point(3, 4), blue)
  disc(p, ...point(-3, 0), 1, bay, white)
}
function paddle(p: Pixel, a: Point, b: Point, high: boolean) {
  stitch(p, a, b, 2, ink)
  stitch(p, a, b, 1, wine)
  p.line(...a, ...b, gold)
  disc(p, ...b, 6, ink, cream, high ? mint : red)
  const [x, y] = b
  p.rect(x - 3, y - 1, 7, 2, high ? teal : wine)
  p.rect(x - 2, y - 3, 4, 1, high ? ice : flare)
  p.rect(x - 3, y - 1, 7, 1, white)
  p.rect(x - 4, y - 3, 2, 1, white)
}
function prism(p: Pixel, x: number, y: number, f: number) {
  at(p, x, y, () => {
    const u = f % 4 === 0 ? 1 : 0
    tile(p, reef, navy, [-4, 0], [-1, -3], [0, -6 - u], [4, 0], [1, 3], [0, 6 + u])
    facet(p, mint, [-3, 0], [0, -4], [0, 4])
    p.star(0, 0, 2, ice)
    p.rect(0, -4, 1, 6, white)
    for (const sign of [-1, 1]) {
      p.rect(5 * sign, sign * ((f % 3) - 2), 1, 2, mint)
      p.rect(-2 * sign, sign * (6 + u), 1, 1, teal)
    }
  })
}
/** @brief 后挥时灯牌转绿，光棱离手。 */
export function gear(p: Pixel, who: Rider, a: Point, b: Point, n: number) {
  if (who === 'awl') wrench(p, a, b)
  if (who === 'pip') paddle(p, a, b, (n >= 12 && n <= 15) || n >= 23)
  if (who === 'lumen') prism(p, ...b, n)
}
const arc: Point[] = [
  [-22, -25],
  [-9, -30],
  [6, -30],
  [21, -25],
  [31, -19],
  [37, -11],
  [40, -3],
  [41, 5],
  [39, 11],
  [36, 15],
  [30, 17],
  [24, 17],
]
const colors = { pip: [red, flare, cream], awl: [blue, sky, ice], lumen: [reef, mint, white] }
/** @brief 挥动拖尾。高亮段随刃端前移，尾部逐段断开。 */
export function flash(p: Pixel, who: Rider, n: number) {
  const i = n - 11
  if (i < 0 || i > 5) return
  const palette = colors[who]
  const end = [1, 4, 7, 9, 10, 11][i]
  const begin = [0, 0, 2, 4, 7, 10][i]
  for (let j = begin; j < end; j++) {
    const [x, y] = arc[j],
      b = arc[j + 1]
    p.line(x, y, ...b, palette[0])
    if (j === begin) continue
    for (let q = 1; q <= Math.min(3, j - begin); q++) {
      const u = x > 28 ? -q : 0,
        v = x < 33 ? q : 0
      p.line(x + u, y + v, b[0] + u, b[1] + v, palette[q === 3 ? 2 : 1])
    }
  }
  if (i >= 2) {
    const [x, y] = arc[end - 2]
    p.star(x - 2, y, 2, white)
    p.star(x + 1, y - 6, 1, palette[1])
  }
}

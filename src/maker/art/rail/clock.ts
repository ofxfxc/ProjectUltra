/** @file 列车检票员整点先生。上半身跟随发条起伏，落脚和表链独立于头部。 */
import {
  type Pixel,
  at,
  disc,
  tile,
  box,
  facet,
  sw,
  ink,
  navy,
  steel,
  indigo,
  lilac,
  sky,
  ice,
  amber,
  rust,
  gold,
  cream,
  glow,
  white,
  wine,
  red,
  brick,
  flare,
} from './ink.ts'
import { type Cue, inspector } from './inspectors.ts'
import { type Point, stitch } from './uniform.ts'
import { dial } from './dial.ts'

function jacket(p: Pixel, c: Cue) {
  const tip = c.cast ? 4 : sw[c.i]
  tile(p, brick, ink, [6, 4], [12, 9], [20, 16], [26, 16 + tip], [22, 23], [28, 26], [13, 24], [5, 20])
  facet(p, wine, [6, 6], [12, 9], [18, 18], [23, 21], [9, 21])
  tile(p, navy, ink, [-9, -1], [10, 0], [15, 10], [13, 21], [10, 24], [-1, 20], [-9, 22], [-12, 10])
  facet(p, steel, [6, 6], [12, 8], [11, 21], [6, 18], [0, 19])
  tile(p, cream, ink, [-9, 3], [5, 3], [1, 13], [-4, 18], [-7, 11])
  tile(p, indigo, ink, [2, 4], [10, 4], [7, 9], [9, 11], [-5, 19], [0, 12])
  p.line(-1, 14, 6, 7, sky)
  for (let i = 0; i < 3; i++) disc(p, -8, 11 + 3 * i, 1, rust, cream)
  for (let i = 0; i <= 14; i++) {
    const u = Math.round(16 + 4 * Math.sin((i * Math.PI) / 14))
    p.rect(-3 + i, u, 2, 2, rust)
    p.rect(-3 + i, u - 1, 1, 2, i % 2 ? gold : glow)
  }
  box(p, 9, 14, 5, 3, navy, gold)
  p.rect(-5, 8, 3, 4, red)
  for (const sign of [-1, 1])
    at(
      p,
      -3,
      7,
      () => {
        tile(p, red, wine, [0, 0], [6, -3], [6, 3])
        p.rect(4, -1, 2, 1, flare)
      },
      sign < 0,
    )
  disc(p, -3, 7, 2, wine, gold, glow)
}
function mitt(p: Pixel, from: Point, to: Point, far: boolean) {
  const [x, y] = to
  stitch(p, from, to, 4, ink)
  stitch(p, from, to, 3, far ? navy : indigo)
  p.line(...from, ...to, far ? steel : lilac)
  const sign = far ? -1 : 1
  disc(p, x - sign * 4, y, 5, ink, rust, gold, amber)
  disc(p, x, y, 5, ink, sky, ice, white)
  for (let i = 0; i < 3; i++) p.rect(x - 2 + i * 2, y + 2, 1, 2, sky)
  disc(p, x - sign * 3, y - 3, 2, navy, ice, white)
}
function baton(p: Pixel, c: Cue, hand: Point) {
  const [x, y] = hand
  const u = c.cast ? [-7, -6, -4, -1, -15, -14, -10, -8][c.i] : c.alone ? -11 : -7
  const v = c.cast ? [-15, -16, -17, -18, -2, -4, -11, -13][c.i] : c.alone ? 9 : -14
  const a: Point = [x + u, y + v]
  stitch(p, hand, a, 2, ink)
  stitch(p, hand, a, 1, rust)
  p.line(...hand, ...a, gold)
  disc(p, ...a, 4, ink, amber, glow, wine, red)
  if (c.shoot) p.star(...a, 6, white)
  else p.rect(a[0] - 1, a[1] - 1, 2, 1, cream)
}
function feet(p: Pixel, dx: number, dy: number) {
  for (const sign of [1, -1]) {
    const x = sign * 7
    stitch(p, [dx + sign * 5, 18 + dy], [x, 31], 4, ink)
    stitch(p, [dx + sign * 5, 18 + dy], [x, 31], 3, steel)
    p.rect(x - 2, 28, 5, 2, rust)
    p.rect(x - 2, 28, 5, 1, gold)
    p.oval(x - 3, 33, 7, 4, ink)
    p.oval(x - 3, 33, 6, 3, navy)
    p.rect(x - 7, 31, 4, 1, indigo)
    p.rect(x - 7, 35, 9, 1, amber)
  }
}
export function keeper(p: Pixel, c: Cue) {
  const { i, dx, dy } = c
  p.oval(1, 36, 24, 2, ink)
  feet(p, dx, dy)
  const left: Point = c.cast
    ? [[-20, -18, -15, -14, -26, -24, -21, -20][i], [10, 9, 6, 4, -2, 0, 6, 10][i]]
    : c.hit
      ? [-20, 0]
      : [-20 + dx, c.alone ? 19 : 11 + dy]
  const right: Point = c.hit
    ? [28, 6]
    : c.grin
      ? [24, -5 + dy]
      : c.alone
        ? [19, 19 + sw[i]]
        : [20 + dx, 10 + dy]
  baton(p, c, left)
  mitt(p, [dx - 7, dy + 10], left, true)
  at(p, dx, dy, () => {
    jacket(p, c)
    at(p, 0, -8, () => dial(p, c))
  })
  mitt(p, [dx + 9, dy + 10], right, false)
  if (c.hit) p.star(-17, -16, 4, glow)
  if (c.sleep) {
    disc(p, -24, -1 - i, Math.max(1, i - 2), sky, navy)
    p.rect(-25, -3 - i, 2, 1, white)
  }
}
export const clock = () => inspector(keeper)

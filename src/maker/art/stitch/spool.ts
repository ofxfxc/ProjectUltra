/** @file 卷先生。开打前扶帽，发射时把别针向前刺出，同伴离场后垂手拖线。 */
import { type Pixel, type Dot, k, at, tile, disc, thread, seam, sway } from './ink.ts'
import { type Cue } from '../performance.ts'
import { spindle } from './spindle.ts'
import { joint, pinhead, signs, tailor } from './tailors.ts'
function suit(p: Pixel) {
  const { ink, port, slate, plum, grape, iris, honey, bone, paper, rose } = k
  for (const j of [-1, 1]) {
    tile(p, port, ink, [j * 7, 3], [j * 18, 20], [j * 21, 26], [j * 10, 22], [j * 4, 15])
    p.line(j * 14, 17, j * 19, 24, grape)
    p.line(j * 10, 20, j * 18, 24, plum)
  }
  tile(p, slate, ink, [-13, 8], [-11, 1], [8, 1], [13, 12], [10, 20], [2, 24], [-7, 21])
  tile(p, paper, ink, [-11, 4], [6, 4], [-2, 16])
  tile(p, port, ink, [7, 3], [13, 8], [9, 11], [12, 13], [-1, 19])
  p.line(6, 7, -1, 16, iris)
  seam(p, [9, 10], [3, 15], honey)
  tile(p, port, ink, [-11, 3], [-15, 10], [-11, 10], [-12, 13], [-3, 16])
  p.line(-10, 8, -4, 15, grape)
  p.line(-7, 19, 5, 21, ink)
  disc(p, 0, 18, 2, ink, honey, bone)
  for (const j of [-1, 1])
    at(
      p,
      -3,
      8,
      () => {
        tile(p, rose, ink, [1, 0], [7, -3], [8, 3], [1, 1])
        p.line(2, 0, 5, -1, k.peach)
      },
      j < 0,
    )
  disc(p, -3, 8, 2, k.bark, honey, bone)
}
function boot(p: Pixel, [x, y]: Dot, u: number) {
  const { ink, port, grape, iris, honey } = k
  joint(p, [x, y], [u, 31], 3, ink, port, grape)
  p.rect(u - 3, 29, 6, 2, k.rust)
  p.rect(u - 2, 29, 4, 1, honey)
  tile(p, k.night, ink, [u - 2, 29], [u + 3, 31], [u + 4, 36], [u - 10, 36], [u - 9, 33], [u - 4, 32])
  p.line(u - 9, 35, u + 2, 35, k.rust)
  p.line(u - 6, 33, u - 3, 32, iris)
}
function glove(p: Pixel, shoulder: Dot, hand: Dot, far: boolean) {
  const { ink, slate, port, iris, silver, paper, blue } = k
  const [x, y] = hand
  joint(p, shoulder, hand, 4, ink, port, far ? port : slate)
  p.line(...shoulder, ...hand, far ? slate : iris)
  disc(p, x + (far ? 4 : -4), y + 1, 5, ink, k.rust, k.honey)
  disc(p, x, y, 5, ink, blue, silver, far ? silver : paper)
  p.oval(x + (far ? -2 : 2), y - 2, 3, 2, silver)
  p.rect(x - 1, y - 3, 3, 2, paper)
  for (let j = 0; j < 2; j++) p.rect(x - 1 + 2 * j, y + 1, 1, 2, blue)
}
function mending(p: Pixel, c: Cue, left: Dot) {
  const { ink, rose, honey, zinc, ice } = k
  const [x, y] = left,
    i = c.i
  const a: Dot = c.cast
    ? [[-24, -25, -23, -22, -45, -44, -36, -32][i], [-9, -14, -19, -24, 1, 5, 8, 17][i]]
    : c.alone || c.sleep
      ? [x - 11, 30]
      : c.hit
        ? [-31, 2]
        : [x - 9, 8 + sway[i]]
  const tip: Dot = [x + Math.round((x - a[0]) * 0.49), y + Math.round((y - a[1]) * 0.49)]
  thread(p, a, [a[0] - 8, c.shoot ? 23 : c.alone || c.sleep ? 39 : y - 4], [x + 2, y + 9], rose)
  thread(p, [x + 2, y + 9], [-17, 35], [3, 13], k.peach)
  joint(p, tip, a, 2, ink, zinc, ice)
  pinhead(p, ...a, c.shoot)
  if (c.shoot) {
    for (let j = 0; j < 3; j++)
      p.line(a[0] + 4, a[1] + j * 4 - 6, a[0] + 13, a[1] + j * 4 - 7, j === 1 ? ice : honey)
  }
}
export function gentleman(p: Pixel, c: Cue) {
  const { i, dx: x, dy: y } = c
  p.oval(1, 36, 23, 2, k.black)
  for (const j of [-1, 1]) boot(p, [x + j * 4, 18 + y], j * 8)
  const left: Dot = c.cast
    ? [[-19, -18, -15, -15, -29, -26, -23, -21][i], [7, 5, 1, -3, 4, 8, 12, 12][i]]
    : c.hit
      ? [-18, 9]
      : [x - 20, c.alone || c.sleep ? 22 : 13 + y]
  const right: Dot = c.cast
    ? [x + (i < 4 ? 16 : 20), y + (i < 4 ? -16 : -6)]
    : c.grin
      ? [20, -8 + y]
      : c.hit
        ? [28, 1]
        : [19 + x, c.alone ? 20 + y : 10 + y]
  mending(p, c, left)
  glove(p, [x - 10, 8 + y], left, true)
  at(p, x, y, () => {
    suit(p)
    at(p, c.shoot ? -3 : c.alone ? -1 : 0, -10 + (c.alone ? 1 : 0), () => spindle(p, c))
  })
  glove(p, [x + 9, y + 9], right, false)
  signs(p, c)
}
export const spool = () => tailor(gentleman)
